<?php

namespace App\Support\Doc;

use App\Http\Middleware\KhachXemThu;
use App\Models\ContentSource;
use App\Models\ReadingQuestion;
use App\Models\User;
use App\Support\BanDichAnh;
use App\Support\De\DeThi;
use App\Support\GoiYBaiHoc;
use App\Support\NoiDung;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use stdClass;

/**
 * Bài đọc cho người học (G5 tuần 5, docs/viec-g5-tuan-5.md): thư viện chỉ có bài đã xuất bản; máy chủ chấm câu hỏi, GET không
 * bao giờ trả đáp án, câu chứng minh hay câu chưa duyệt. Thứ tự lựa chọn tính từ mã câu nên không cần lưu vị trí.
 */
final class BaiDoc
{
    public const TEN_TOI_DA = 160;

    public const DAN_TOI_DA = 300;

    public const THAN_TOI_THIEU = 200;

    public const THAN_TOI_DA = 20000;

    public const CAU_HOI_TOI_DA = 20;

    /** Đức–Anh đợt 4: số câu trả lời tối đa một lần nộp bài đọc (bài nhập có tới 32 câu đóng). */
    public const TRA_LOI_TOI_DA = 40;

    public const DANH_SACH_TOI_DA = 300;

    /** Độ dài đoạn mở đầu ở danh sách. */
    public const MO_DAU_TOI_DA = 220;

    public const KIEU = ['story' => 'Truyện', 'news' => 'Tin viết lại', 'article' => 'Bài báo'];

    public const QUYEN_DUOC = ['allowed', 'licensed'];

    /** Mẫu một từ (cùng mẫu với lệnh đo lời thoại): chữ, số, gạch nối, nháy trong từ. */
    private const MAU_TU = "/[\\p{L}\\p{N}]+(?:['’\\-][\\p{L}\\p{N}]+)*/u";

    public static function chuanThan(string $than): string
    {
        $than = str_replace(["\r\n", "\r"], "\n", $than);
        $than = (string) preg_replace('/[ \t]+$/m', '', $than);
        $than = (string) preg_replace("/\n{3,}/", "\n\n", $than);

        return trim($than);
    }

    public static function soTu(string $chu): int
    {
        return (int) preg_match_all(self::MAU_TU, $chu);
    }

    /** @return list<string> */
    public static function doan(string $than): array
    {
        return array_values(array_filter(array_map('trim', preg_split("/\n\s*\n/", self::chuanThan($than)) ?: []), fn (string $d) => $d !== ''));
    }

    /**
     * Đáp án đúng cùng các lựa chọn sai, xếp theo md5(mã câu|chữ): cùng một câu luôn ra cùng thứ tự.
     *
     * @return list<string>
     */
    public static function luaChon(object $q): array
    {
        $sai = is_array($q->distractors ?? null) ? $q->distractors : (json_decode((string) ($q->distractors ?? '[]'), true) ?: []);
        $cac = array_values(array_unique([(string) $q->answer, ...array_map('strval', $sai)]));
        // Danh sách dài (chọn quảng cáo A đến F, chọn việc trong tuần ở đề A2) thì xếp theo chữ cho dễ tìm
        usort($cac, count($cac) > 4 ? strnatcasecmp(...) : fn (string $a, string $b) => strcmp(md5($q->id.'|'.$a), md5($q->id.'|'.$b)));

        return $cac;
    }

    /** Loại của câu hỏi; câu không có cột type (câu nghe hiểu) là choice. */
    public static function dang(object $q): string
    {
        $loai = $q->type ?? null;

        return is_string($loai) && $loai !== '' ? $loai : 'choice';
    }

    /** @return list<string> danh sách lưu ở cột JSON items (câu theo đúng thứ tự, hoặc đáp án khác cũng nhận) */
    public static function muc(object $q): array
    {
        $ds = is_array($q->items ?? null) ? $q->items : (json_decode((string) ($q->items ?? 'null'), true) ?: []);

        return array_values(array_map('strval', is_array($ds) ? $ds : []));
    }

    /**
     * Lựa chọn đưa cho người học theo loại câu (việc từ, nghe, đọc B2): choice như luaChon; tfn là ba mã cố định; order là các câu
     * xáo theo md5(mã câu|câu), trùng thứ tự đúng thì đưa câu đầu xuống cuối; gap không có lựa chọn.
     *
     * @return list<string>
     */
    public static function luaChonDang(object $q): array
    {
        switch (self::dang($q)) {
            case 'tfn':
                return ReadingQuestion::TFN;
            case 'gap':
                return [];
            case 'open':
                return [];
            case 'match':
            case 'order':
                $dung = self::dang($q) === 'match' ? array_column(self::capGhep($q), 1) : self::muc($q);
                $cac = $dung;
                usort($cac, fn (string $a, string $b) => strcmp(md5($q->id.'|'.$a), md5($q->id.'|'.$b)));

                if ($cac === $dung && count($cac) > 1) {
                    $cac[] = array_shift($cac);
                }

                return $cac;
            default:
                return self::luaChon($q);
        }
    }

    /**
     * Chữ điền vào chỗ trống, chuẩn hoá để so: Unicode NFC, bỏ khoảng trắng hai đầu, bỏ ngoặc kép bao ngoài và dấu kết câu ở cuối
     * (Đức–Anh đợt 4), gộp khoảng trắng, chữ thường.
     */
    public static function chuanGap(string $chu): string
    {
        if (class_exists(\Normalizer::class)) {
            $chu = (string) (\Normalizer::normalize($chu, \Normalizer::FORM_C) ?: $chu);
        }

        // Hai lượt: dấu kết câu có thể nằm trong hay ngoài ngoặc kép ("Haus." và "Haus".)
        for ($i = 0; $i < 2; $i++) {
            $chu = (string) preg_replace('/[.,!?;:]+$/u', '', trim($chu));
            $chu = (string) preg_replace('/^["„“”‚‘’«»]+|["„“”‚‘’«»]+$/u', '', trim($chu));
        }

        return mb_strtolower((string) preg_replace('/\s+/u', ' ', trim($chu)));
    }

    /**
     * Dữ liệu riêng của câu (cột extra, Đức–Anh đợt 4); câu nghe hiểu không có cột này thì rỗng.
     *
     * @return array<string, mixed>
     */
    public static function extra(object $q): array
    {
        $e = $q->extra ?? null;
        $d = is_array($e) ? $e : (is_string($e) ? json_decode($e, true) : null);

        return is_array($d) ? $d : [];
    }

    /** @return list<array{0: string, 1: string}> các cặp đúng của câu ghép, theo thứ tự vế trái */
    public static function capGhep(object $q): array
    {
        $ra = [];

        foreach (is_array(self::extra($q)['pairs'] ?? null) ? self::extra($q)['pairs'] : [] as $c) {
            if (is_array($c) && is_string($c[0] ?? null) && is_string($c[1] ?? null)) {
                $ra[] = [$c[0], $c[1]];
            }
        }

        return $ra;
    }

    /**
     * Lỗi khi muốn xuất bản (ô => lời báo); không có lỗi thì mảng rỗng.
     *
     * @return array<string, string>
     */
    public static function loiXuatBan(?int $nguonId, string $kieu, ?string $link, string $than): array
    {
        $loi = [];
        $nguon = $nguonId !== null ? ContentSource::query()->find($nguonId) : null;

        if ($nguon === null || trim((string) $nguon->license) === '' || ! in_array($nguon->commercial_use, self::QUYEN_DUOC, true)) {
            $loi['source_id'] = 'Bài xuất bản phải có nguồn đã ghi giấy phép và được phép dùng (allowed hoặc licensed).';
        }

        if ($kieu === 'news' && ! str_starts_with(trim((string) $link), 'https://')) {
            $loi['source_url'] = 'Tin viết lại phải có link bài gốc (https).';
        }

        if (mb_strlen(self::chuanThan($than)) < self::THAN_TOI_THIEU) {
            $loi['body'] = 'Bài xuất bản cần ít nhất 200 ký tự.';
        }

        return $loi;
    }

    /** Bài người học xem được: đã xuất bản, chưa xoá, đúng ngôn ngữ. */
    public static function thuVien(): Builder
    {
        return DB::table('reading_texts')->where('status', 'published')->whereNull('deleted_at')->where('lang', NoiDung::LANG);
    }

    public static function lay(int $id): stdClass
    {
        return self::thuVien()->where('id', $id)->first() ?? abort(404);
    }

    /** Câu hỏi đã xuất bản của bài, xếp theo sort, id. */
    public static function cauHoi(int $baiId): Builder
    {
        return DB::table('reading_questions')->where('text_id', $baiId)->where('status', 'published')->whereNull('deleted_at')
            ->orderBy('sort')->orderBy('id');
    }

    /** Câu chấm được (bỏ câu hỏi mở: không chấm, không tính điểm). */
    public static function cauDong(int $baiId): Builder
    {
        return self::cauHoi($baiId)->where('type', '!=', 'open');
    }

    /** @return list<array<string, mixed>> */
    public static function danhSach(User $user): array
    {
        $bai = DeThi::boKhoiThuVien(self::thuVien())->orderByRaw('level IS NULL')->orderBy('level')->orderBy('sort')->orderBy('id')
            ->limit(self::DANH_SACH_TOI_DA)->select(['id', 'code', 'title', 'kind', 'level', 'word_count'])
            ->selectRaw('SUBSTRING(body, 1, ?) AS dau', [self::MO_DAU_TOI_DA * 3])->get();
        $ids = $bai->pluck('id')->all();
        $soCau = $ids === [] ? collect() : DB::table('reading_questions')->whereIn('text_id', $ids)->where('status', 'published')
            ->whereNull('deleted_at')->where('type', '!=', 'open')->groupBy('text_id')->selectRaw('text_id, COUNT(*) AS n')->pluck('n', 'text_id');
        $tienDo = $ids === [] ? collect() : DB::table('reading_progress')->where('user_id', $user->id)->whereIn('text_id', $ids)->get()->keyBy('text_id');

        return $bai->map(function (stdClass $b) use ($soCau, $tienDo): array {
            $td = $tienDo->get($b->id);

            return [
                'id' => (int) $b->id, 'title' => (string) $b->title, 'kind' => (string) $b->kind, 'level' => self::cap($b->level),
                'words' => (int) $b->word_count, 'questions' => (int) ($soCau[$b->id] ?? 0),
                'read' => $td !== null && $td->read_at !== null, 'quiz' => self::diem($td),
                // Trang Đọc (27/12): mã để chọn ảnh của bài (lib/bia.ts), vài câu đầu để người học đọc thử trước khi mở
                'code' => $b->code !== null ? (string) $b->code : null,
                'teaser' => self::moDau((string) $b->dau),
            ];
        })->values()->all();
    }

    /** Vài câu đầu của bài, trọn câu, tối đa MO_DAU_TOI_DA ký tự; câu đầu đã dài hơn thì cắt ở ranh giới từ và có dấu ba chấm. */
    public static function moDau(string $than): string
    {
        // Tiêu đề phụ ("## …"): câu hỏi thì là một phần của lời văn, giữ chữ và bỏ ký hiệu; tên mục không có dấu câu thì bỏ cả dòng
        $than = (string) preg_replace(['/^[ \t]*#+[ \t]+(.*[.!?…])[ \t]*\r?$/mu', '/^[ \t]*#+[ \t].*$/mu'], ['$1', ''], $than);
        $chu = trim((string) preg_replace('/\s+/u', ' ', $than));

        if (mb_strlen($chu) <= self::MO_DAU_TOI_DA) {
            return $chu;
        }

        $cat = mb_substr($chu, 0, self::MO_DAU_TOI_DA);

        // Hết câu là dấu . ! ? … (kèm ngoặc kép đóng) rồi tới khoảng trắng
        if (preg_match('/^.{40,}[.!?…][“”"»]?(?=\s)/u', $cat.' ', $m) === 1) {
            return trim($m[0]);
        }

        return rtrim((string) preg_replace('/\s+\S*$/u', '', $cat), ' ,;:–-').' …';
    }

    /** @return array<string, mixed> */
    public static function chiTiet(User $user, stdClass $b): array
    {
        $nguon = $b->source_id !== null ? DB::table('content_sources')->where('id', $b->source_id)->first() : null;
        $td = DB::table('reading_progress')->where('user_id', $user->id)->where('text_id', $b->id)->first();
        $bangTu = json_decode((string) ($b->glossary ?? '[]'), true) ?: [];
        $cauHoi = self::cauHoi((int) $b->id)->get(['id', 'kind', 'type', 'question', 'answer', 'distractors', 'items', 'extra']);
        $hien = self::luaChonDich($cauHoi, $bangTu);

        return [
            'id' => (int) $b->id, 'code' => ($b->code ?? null) !== null ? (string) $b->code : null, 'title' => (string) $b->title, 'kind' => (string) $b->kind, 'level' => self::cap($b->level),
            'words' => (int) $b->word_count, 'intro' => $b->intro !== null ? (string) $b->intro : null, 'paragraphs' => self::doan((string) $b->body),
            'source' => $nguon === null ? null : [
                'name' => (string) $nguon->name, 'license' => $nguon->license !== null ? (string) $nguon->license : null,
                'attribution' => $nguon->attribution ?? null, 'url' => $nguon->url ?? null,
            ],
            'source_url' => $b->source_url !== null ? (string) $b->source_url : null,
            // Đức–Anh đợt 4: chỉ có khi bài có (bài cũ không đổi JSON)
            ...(($b->objective ?? null) !== null ? ['objective' => (string) $b->objective] : []),
            ...GoiYBaiHoc::doc($b->code ?? null),
            ...(($b->minutes ?? null) !== null ? ['minutes' => (int) $b->minutes] : []),
            // Từ khó được tô trong bài (TuKho): mục có mark; app cũ chỉ đọc de, en, def, focus
            ...(($b->glossary ?? null) !== null ? ['glossary' => TuKho::choApp($user, self::doan((string) $b->body), $bangTu)] : []),
            'questions' => $cauHoi
                ->map(function (stdClass $q) use ($hien) {
                    $loai = self::dang($q);
                    $e = self::extra($q);

                    return [
                        'id' => (int) $q->id, 'kind' => (string) $q->kind, 'question' => (string) $q->question, 'options' => self::luaChonDang($q),
                        ...($loai !== 'choice' ? ['type' => $loai] : []),
                        ...($loai === 'match' ? ['left' => array_column(self::capGhep($q), 0)] : []),
                        ...($loai === 'open' ? [
                            'sample' => ['de' => (string) ($e['sample_de'] ?? ''), 'en' => isset($e['sample_en']) ? (string) $e['sample_en'] : null],
                            'criteria' => array_values(array_map('strval', is_array($e['criteria'] ?? null) ? $e['criteria'] : [])),
                        ] : []),
                        ...(is_string($e['opt_lang'] ?? null) ? ['opt_lang' => $e['opt_lang']] : []),
                        ...(isset($hien[(int) $q->id]) ? ['options_text' => $hien[(int) $q->id]] : []),
                    ];
                })
                ->values()->all(),
            'read' => $td !== null && $td->read_at !== null, 'quiz' => self::diem($td),
        ];
    }

    /**
     * Chữ để hiện của các lựa chọn viết bằng tiếng Anh ở câu từ vựng (extra.opt_lang en), theo tiếng giao diện: mã câu → danh sách cùng thứ tự
     * với options; máy chủ vẫn chấm theo chữ gốc. Từ của bài lấy bản dịch theo cả từ tiếng Đức, từ mượn của bài khác theo chữ tiếng Anh. Có lựa
     * chọn chưa dịch được, hay hai lựa chọn dịch ra giống nhau (câu hỏi thành có hai đáp án), thì câu đó không có trong kết quả.
     *
     * @param  Collection<int, stdClass>  $cauHoi
     * @param  array<mixed>  $bangTu
     * @return array<int, list<string>>
     */
    private static function luaChonDich(Collection $cauHoi, array $bangTu): array
    {
        $cau = BanDichAnh::bat() ? $cauHoi->filter(fn (stdClass $q) => (self::extra($q)['opt_lang'] ?? null) === 'en') : collect();

        if ($cau->isEmpty()) {
            return [];
        }

        $luaChon = $cau->mapWithKeys(fn (stdClass $q) => [(int) $q->id => self::luaChonDang($q)])->all();
        $duc = [];

        foreach ($bangTu as $t) {
            if (is_array($t) && is_string($t['de'] ?? null) && is_string($t['en'] ?? null)) {
                $duc[$t['en']] ??= $t['de'];
            }
        }

        $dich = BanDichAnh::nap([...array_map(BanDichAnh::khoaCap(...), array_values($duc), array_map(strval(...), array_keys($duc))), ...array_merge(...array_values($luaChon))]);
        $ra = [];

        foreach ($luaChon as $id => $ds) {
            $hien = array_map(fn (string $o) => (string) (isset($duc[$o]) ? $dich->cap($duc[$o], $o) : $dich->chu($o)), $ds);

            if (array_filter($hien, fn (string $h, int $i) => $h === $ds[$i], ARRAY_FILTER_USE_BOTH) === [] && count(array_unique($hien)) === count($hien)) {
                $ra[$id] = $hien;
            }
        }

        return $ra;
    }

    public static function datDaDoc(User $user, int $baiId, bool $doc): bool
    {
        if (KhachXemThu::hanChe($user)) {
            return false;
        }

        $bay = now()->getTimestamp();

        if ($doc) {
            DB::table('reading_progress')->insertOrIgnore(['user_id' => $user->id, 'text_id' => $baiId, 'read_at' => $bay, 'updated_at' => $bay]);
            DB::table('reading_progress')->where('user_id', $user->id)->where('text_id', $baiId)->whereNull('read_at')->update(['read_at' => $bay, 'updated_at' => $bay]);
        } else {
            DB::table('reading_progress')->where('user_id', $user->id)->where('text_id', $baiId)->update(['read_at' => null, 'updated_at' => $bay]);
        }

        return $doc;
    }

    /**
     * Chấm: phải có đúng mỗi câu đã xuất bản một lần, lựa chọn thuộc các lựa chọn của câu đó; sai thì 422, không ghi gì.
     *
     * @param  mixed  $traLoi  danh sách {question_id, choice} hoặc {question_id, order} (câu sắp xếp)
     * @return array{correct: int, total: int, saved: bool, results: list<array{question_id: int, correct: bool, answer: string, evidence: string|null, type?: string, items?: list<string>}>}
     */
    public static function cham(User $user, int $baiId, mixed $traLoi): array
    {
        $kqCham = self::chamCauHoi(self::cauDeCham($baiId), $traLoi);
        $dung = $kqCham['correct'];
        $kq = $kqCham['results'];

        $ghi = ! KhachXemThu::hanChe($user);

        if ($ghi) {
            $bay = now()->getTimestamp();
            // Lần gần nhất đè lần trước; nộp xong thì coi như đã đọc (giữ read_at cũ nếu có)
            DB::table('reading_progress')->insertOrIgnore(['user_id' => $user->id, 'text_id' => $baiId, 'read_at' => $bay, 'updated_at' => $bay]);
            DB::table('reading_progress')->where('user_id', $user->id)->where('text_id', $baiId)->update([
                'quiz_correct' => $dung, 'quiz_total' => count($kq), 'quiz_at' => $bay, 'updated_at' => $bay,
                'read_at' => DB::raw('COALESCE(read_at, '.$bay.')'),
            ]);
        }

        return ['correct' => $dung, 'total' => count($kq), 'saved' => $ghi, 'results' => $kq];
    }

    /**
     * Kiểm và chấm câu trả lời trắc nghiệm, không ghi gì (dùng chung cho bài đọc và nghe hiểu, G5 tuần 8).
     *
     * $choThieu (chế độ thi, đề thi thử đợt 26): câu không có trong $traLoi là câu bỏ trống, tính sai và mang answered false,
     * thay vì từ chối cả lượt nộp. Câu lạ, câu lặp, lựa chọn không thuộc câu vẫn 422.
     *
     * @param  Collection<int|string, stdClass>  $cau  câu hỏi có id, answer, distractors, evidence, đã keyBy('id')
     * @return array{correct: int, total: int, results: list<array{question_id: int, correct: bool, answer: string, evidence: string|null, type?: string, items?: list<string>, answered?: bool}>}
     *
     * @throws ValidationException
     */
    public static function chamCauHoi(Collection $cau, mixed $traLoi, bool $choThieu = false): array
    {
        $sai = fn (string $chu) => ValidationException::withMessages(['answers' => $chu]);

        if ($cau->isEmpty()) {
            throw $sai('Bài này không có câu hỏi.');
        }

        if (! is_array($traLoi) || ! array_is_list($traLoi)) {
            throw $sai('Câu trả lời không hợp lệ.');
        }

        $chon = [];

        foreach ($traLoi as $t) {
            $ma = is_array($t) && is_int($t['question_id'] ?? null) ? $t['question_id'] : null;

            if ($ma === null || ! $cau->has($ma) || isset($chon[$ma])) {
                throw $sai('Câu trả lời không khớp câu hỏi của bài.');
            }

            $tl = self::docTraLoi($cau[$ma], $t);

            if ($tl === null) {
                throw $sai('Câu trả lời không khớp câu hỏi của bài.');
            }

            $chon[$ma] = $tl;
        }

        if (! $choThieu && count($chon) !== $cau->count()) {
            throw $sai('Cần trả lời đủ mọi câu hỏi.');
        }

        $kq = [];
        $dung = 0;

        foreach ($cau as $ma => $q) {
            $r = array_key_exists($ma, $chon)
                ? self::chamMotCau($q, $chon[$ma])
                : [...self::chamMotCau($q, ''), 'correct' => false, 'answered' => false];
            $dung += $r['correct'] ? 1 : 0;
            $kq[] = $r;
        }

        return ['correct' => $dung, 'total' => count($kq), 'results' => $kq];
    }

    /**
     * Chấm thử một câu (giao diện L đợt 18c: app trả lời từng câu), không ghi gì. Câu không thuộc bài hay sai dạng: 422.
     *
     * @param  Collection<int|string, stdClass>  $cau
     * @param  array<mixed>  $t  {question_id, choice | order | pairs}
     * @return array{question_id: int, correct: bool, answer: string, evidence: string|null, type?: string, items?: list<string>}
     */
    public static function kiemCau(Collection $cau, array $t): array
    {
        $ma = is_int($t['question_id'] ?? null) ? $t['question_id'] : null;
        $q = $ma !== null ? $cau->get($ma) : null;
        $tl = $q !== null ? self::docTraLoi($q, $t) : null;

        if ($q === null || $tl === null) {
            throw ValidationException::withMessages(['question_id' => 'Câu trả lời không khớp câu hỏi của bài.']);
        }

        return self::chamMotCau($q, $tl);
    }

    /** Câu chấm được của bài, đủ cột để chấm. */
    public static function cauDeCham(int $baiId): Collection
    {
        return self::cauDong($baiId)->get(['id', 'type', 'answer', 'distractors', 'items', 'evidence', 'extra'])->keyBy('id');
    }

    /**
     * @param  string|list<string>  $tl  câu trả lời đã qua docTraLoi
     * @return array{question_id: int, correct: bool, answer: string, evidence: string|null, type?: string, items?: list<string>}
     */
    private static function chamMotCau(object $q, string|array $tl): array
    {
        $loai = self::dang($q);
        $e = self::extra($q);

        return [
            'question_id' => (int) $q->id,
            'correct' => match ($loai) {
                'order' => $tl === self::muc($q),
                'match' => $tl === array_column(self::capGhep($q), 1),
                'gap' => in_array(self::chuanGap((string) $tl), array_map(fn (string $v) => self::chuanGap($v), [(string) $q->answer, ...self::muc($q)]), true),
                default => $tl === (string) $q->answer,
            },
            'answer' => (string) $q->answer,
            'evidence' => $q->evidence !== null ? (string) $q->evidence : null,
            ...($loai !== 'choice' ? ['type' => $loai] : []),
            ...($loai === 'order' ? ['items' => self::muc($q)] : []),
            // Đức–Anh đợt 4: lời giải thích câu "nicht", câu chứng minh từng mục, các cặp đúng
            ...(is_string($e['note'] ?? null) ? ['note' => $e['note']] : []),
            ...(in_array($loai, ['order', 'match'], true) && is_array($e['ev'] ?? null)
                ? ['evidences' => array_map(fn ($v) => is_string($v) ? $v : null, array_values($e['ev']))] : []),
            ...($loai === 'match' ? ['pairs' => self::capGhep($q)] : []),
        ];
    }

    /**
     * Câu trả lời của một câu theo loại: chuỗi (choice, tfn, gap) hoặc danh sách câu (order); sai dạng thì null.
     *
     * @param  array<mixed>  $t
     * @return string|list<string>|null
     */
    private static function docTraLoi(object $q, array $t): string|array|null
    {
        $loai = self::dang($q);

        if ($loai === 'match') {
            $cap = $t['pairs'] ?? null;

            if (array_key_exists('choice', $t) || array_key_exists('order', $t) || ! is_array($cap) || ! array_is_list($cap)
                || array_filter($cap, fn ($v) => ! is_string($v)) !== []) {
                return null;
            }
            $a = $cap;
            $b = array_column(self::capGhep($q), 1);
            sort($a);
            sort($b);

            return $a === $b ? $cap : null;
        }

        if ($loai === 'order') {
            if (array_key_exists('pairs', $t)) {
                return null;
            }
            $thu = $t['order'] ?? null;

            if (array_key_exists('choice', $t) || ! is_array($thu) || ! array_is_list($thu) || array_filter($thu, fn ($v) => ! is_string($v)) !== []) {
                return null;
            }
            $dung = self::muc($q);
            $a = $thu;
            $b = $dung;
            sort($a);
            sort($b);

            return $a === $b ? $thu : null;
        }

        $lc = is_string($t['choice'] ?? null) ? $t['choice'] : null;

        if ($lc === null || array_key_exists('order', $t) || array_key_exists('pairs', $t)) {
            return null;
        }

        if ($loai === 'gap') {
            return trim($lc) !== '' && mb_strlen($lc) <= 200 ? $lc : null;
        }

        return in_array($lc, self::luaChonDang($q), true) ? $lc : null;
    }

    public static function cap(mixed $level): ?string
    {
        return $level !== null ? ([1 => 'A1', 2 => 'A2', 3 => 'B1', 4 => 'B2', 5 => 'C1', 6 => 'C2'][(int) $level] ?? null) : null;
    }

    /** @return array{correct: int, total: int}|null */
    private static function diem(?stdClass $td): ?array
    {
        return $td !== null && $td->quiz_total !== null ? ['correct' => (int) $td->quiz_correct, 'total' => (int) $td->quiz_total] : null;
    }
}
