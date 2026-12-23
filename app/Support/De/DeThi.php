<?php

namespace App\Support\De;

use App\Support\Doc\BaiDoc;
use App\Support\NhapLernweb\BaoCao;
use App\Support\NhapLernweb\GhiBang;
use App\Support\NhapLernweb\NguonMacDinh;
use App\Support\NoiDung;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Đề thi thử tự soạn (đợt 20, docs/viec-de-thi-a1.md): mỗi đề một file database/data/de-thi/<mã>.json gồm đủ các phần Nghe
 * (giọng máy), Đọc, Viết, Nói. Nhập thành nội dung mã dt-<mã đề>-<mã phần> và một đề luyện dt-<mã đề>. Kiểm hết rồi mới ghi,
 * một đề một transaction; chạy lại không nhân đôi, không xoá gì. Nội dung dt- chỉ gặp trong đề, không hiện ở danh sách thư viện.
 */
final class DeThi
{
    use GhiBang;

    public const TIEN_TO = 'dt-';

    public const NGUON = 'lernbuch-de-thi';

    /** Chọn đáp án thường 3 lựa chọn; chọn quảng cáo nhiều hơn (B1: mười quảng cáo và "Keine Anzeige passt."). */
    public const LUA_CHON_TOI_DA = 11;

    private BaoCao $bc;

    private int $bay;

    /** Bỏ nội dung của đề thi thử khỏi danh sách thư viện (bài vẫn mở được từ đề). */
    public static function boKhoiThuVien(Builder $q): Builder
    {
        return $q->where(fn (Builder $w) => $w->whereNull('code')->orWhere('code', 'not like', self::TIEN_TO.'%'));
    }

    /**
     * Kiểm một đề đã giải mã JSON.
     *
     * @param  array<mixed>  $d
     * @return list<string> lỗi, rỗng là đạt
     */
    public static function kiem(array $d): array
    {
        $loi = [];
        $sai = function (bool $hong, string $chu) use (&$loi): void {
            if ($hong) {
                $loi[] = $chu;
            }
        };
        $chu = fn (mixed $v, int $max): bool => is_string($v) && trim($v) !== '' && mb_strlen($v) <= $max;

        $sai(! is_string($d['ma'] ?? null) || preg_match('/^[a-z0-9-]{3,18}$/', $d['ma']) !== 1, 'ma: 3 đến 18 ký tự a-z, 0-9, gạch nối.');
        $sai(! $chu($d['ten'] ?? null, DeLuyen::TEN_TOI_DA), 'ten: trống hoặc quá dài.');
        $sai(! $chu($d['gioi_thieu'] ?? null, DeLuyen::GIOI_THIEU_TOI_DA), 'gioi_thieu: trống hoặc quá dài.');
        $sai(! $chu($d['chung_chi'] ?? null, 120), 'chung_chi: trống hoặc quá dài.');
        $sai(! is_int($d['cap'] ?? null) || $d['cap'] < 1 || $d['cap'] > 6, 'cap: 1 đến 6.');
        $sai(! is_int($d['phut'] ?? null) || $d['phut'] < DeLuyen::PHUT_MIN || $d['phut'] > DeLuyen::PHUT_MAX, 'phut: ngoài khoảng.');
        $phan = is_array($d['phan'] ?? null) ? array_values($d['phan']) : [];
        $sai($phan === [] || count($phan) > DeLuyen::PHAN_TOI_DA, 'phan: cần 1 đến '.DeLuyen::PHAN_TOI_DA.' phần.');
        $thang = is_array($d['thang'] ?? null) ? $d['thang'] : [];
        $tong = 0;
        $ma = [];

        foreach ($phan as $i => $p) {
            $p = is_array($p) ? $p : [];
            $o = 'phan/'.($p['ma'] ?? $i);
            $kn = $p['ky_nang'] ?? null;
            $sai(! is_string($p['ma'] ?? null) || preg_match('/^[a-z][0-9]$/', $p['ma']) !== 1 || isset($ma[$p['ma']]), "{$o}: ma sai mẫu hoặc trùng.");
            $ma[is_string($p['ma'] ?? null) ? $p['ma'] : "#{$i}"] = true;
            $sai(! is_string($kn) || ! isset(DeLuyen::KY_NANG[$kn]), "{$o}: ky_nang lạ.");
            $sai(! $chu($p['ten'] ?? null, 80), "{$o}: ten trống hoặc quá 80 ký tự.");
            $sai(! is_int($p['diem'] ?? null) || $p['diem'] < 1 || $p['diem'] > DeLuyen::DIEM_MAX, "{$o}: diem ngoài khoảng.");
            $tong += is_int($p['diem'] ?? null) ? $p['diem'] : 0;

            if ($kn === 'listen' || $kn === 'read') {
                // Câu chứng minh phải nằm trọn trong một đoạn hay một lượt lời
                $doan = $kn === 'read' ? (is_array($p['doan'] ?? null) ? $p['doan'] : [])
                    : array_map(fn ($c) => is_array($c) ? ($c[1] ?? null) : null, is_array($p['loi_thoai'] ?? null) ? $p['loi_thoai'] : []);
                $sai($doan === [], "{$o}: thiếu ".($kn === 'read' ? 'doan' : 'loi_thoai').'.');

                foreach ($doan as $j => $x) {
                    $sai(! $chu($x, $kn === 'read' ? 2000 : 400), "{$o}: đoạn hay câu ".($j + 1).' trống hoặc quá dài.');
                    $sai($kn === 'listen' && ! $chu($p['loi_thoai'][$j][0] ?? null, 60), "{$o}: câu ".($j + 1).' thiếu người nói.');
                }

                $doan = array_values(array_filter($doan, 'is_string'));
                $sai($kn === 'read' && mb_strlen(self::than($doan)) < BaiDoc::THAN_TOI_THIEU, "{$o}: bài ngắn hơn ".BaiDoc::THAN_TOI_THIEU.' ký tự.');
                $cau = is_array($p['cau'] ?? null) ? array_values($p['cau']) : [];
                $sai($cau === [], "{$o}: chưa có câu hỏi.");

                foreach ($cau as $j => $c) {
                    $c = is_array($c) ? $c : [];
                    $oc = "{$o}/cau/".($j + 1);
                    $lua = [$c['a'] ?? null, ...(is_array($c['sai'] ?? null) ? $c['sai'] : [])];
                    $sai(! $chu($c['q'] ?? null, 300), "{$oc}: câu hỏi trống hoặc quá dài.");
                    $sai(count($lua) < 2 || count($lua) > self::LUA_CHON_TOI_DA || array_filter($lua, fn ($x) => ! $chu($x, 200)) !== [], "{$oc}: cần 2 đến ".self::LUA_CHON_TOI_DA.' lựa chọn, không trống.');
                    $sai(count(array_unique(array_filter($lua, 'is_string'))) !== count($lua), "{$oc}: lựa chọn trùng nhau.");
                    // Câu mà không đoạn nào khớp ("Keine Anzeige passt.") ghi rõ ev: null
                    $ev = $c['ev'] ?? null;
                    $khongCo = array_key_exists('ev', $c) && $c['ev'] === null;
                    $sai(! $khongCo && (! $chu($ev, 300) || array_filter($doan, fn (string $x) => is_string($ev) && str_contains($x, $ev)) === []), "{$oc}: câu chứng minh không có trong bài.");
                }

                continue;
            }

            $sai(! $chu($p['de'] ?? null, 1000), "{$o}: de trống hoặc quá dài.");

            if ($kn === 'speak' && ($p['kieu'] ?? 'short') === 'long') {
                // Nói dài (B1): trình duyệt chép lời, chấm theo bảng tiêu chí; thời lượng là gợi ý
                $trong = fn (string $k, int $min, int $max): bool => is_int($p[$k] ?? null) && $p[$k] >= $min && $p[$k] <= $max;
                $sai(! $trong('giay_min', 30, 600) || ! $trong('giay_max', (int) ($p['giay_min'] ?? 30), 900), "{$o}: giay_min 30 đến 600, giay_max từ giay_min đến 900.");
                $sai(! $trong('so_tu', 20, 400), "{$o}: so_tu 20 đến 400.");
                $sai(! $chu($p['bang'] ?? null, 24), "{$o}: thiếu bang (mã bảng tiêu chí).");
            } elseif ($kn === 'speak') {
                $sai(($p['kieu'] ?? 'short') !== 'short', "{$o}: kieu phải là short hoặc long.");
                $sai(! is_int($p['giay'] ?? null) || $p['giay'] < 10 || $p['giay'] > 30, "{$o}: giay 10 đến 30.");
            }

            if ($kn === 'write') {
                $kieu = $p['kieu'] ?? null;
                $sai(! in_array($kieu, ['form', 'free'], true), "{$o}: kieu phải là form hoặc free.");
                $sai($kieu === 'form' && (! is_array($p['o'] ?? null) || count($p['o']) !== ($p['diem'] ?? 0)
                    || array_filter($p['o'], fn ($x) => ! is_array($x) || ! $chu($x['id'] ?? null, 10) || ! $chu($x['label'] ?? null, 100) || ! $chu($x['key'] ?? null, 100)) !== []),
                    "{$o}: biểu mẫu cần mỗi điểm một ô có id, label, key.");
                $sai($kieu === 'free' && (! is_int($p['so_tu'] ?? null) || ! is_array($p['tieu_chi'] ?? null) || $p['tieu_chi'] === []), "{$o}: thiếu so_tu hay tieu_chi.");
            }

            $sai($kn === 'speak' || ($p['kieu'] ?? null) === 'free' ? (! is_array($p['y'] ?? null) || count($p['y']) < 1 || count($p['y']) > 6 || ! $chu($p['mau'] ?? null, 4000)) : false,
                "{$o}: cần 1 đến 6 ý và bài mẫu.");
        }

        // Ngưỡng theo nhóm kỹ năng (A2: Đọc + Nghe + Viết từ 60%, Nói từ 60%); không có thì chỉ xét tổng
        foreach (array_key_exists('nhom', $thang) ? (is_array($thang['nhom']) && $thang['nhom'] !== [] ? $thang['nhom'] : [null]) : [] as $i => $g) {
            $kn = is_array($g) && is_array($g['ky_nang'] ?? null) ? $g['ky_nang'] : [];
            $la = array_filter($kn, fn ($k) => ! is_string($k) || ! isset(DeLuyen::KY_NANG[$k]));
            $sai($kn === [] || $la !== [] || ! is_int($g['dat'] ?? null) || $g['dat'] < 1 || $g['dat'] > 100,
                'thang.nhom/'.($i + 1).': cần ky_nang hợp lệ và dat 1 đến 100.');
        }

        $sai(($thang['raw_max'] ?? null) !== $tong, "thang.raw_max khác tổng điểm các phần ({$tong}).");

        return $loi;
    }

    /** @param  list<string>  $tep  đường dẫn các file đề */
    public function chay(array $tep, bool $ghi, bool $xuatBan): BaoCao
    {
        $this->bc = new BaoCao('de-thi', implode(', ', array_map('basename', $tep)));
        $this->bay = time();
        $de = [];

        foreach ($tep as $t) {
            $d = json_decode((string) @file_get_contents($t), true);
            $ten = basename($t, '.json');

            if (! is_array($d)) {
                $this->bc->loi[] = "{$ten}: không đọc được file hoặc không phải JSON.";

                continue;
            }

            foreach (self::kiem($d) as $l) {
                $this->bc->loi[] = "{$ten}: {$l}";
            }

            $de[] = $d;
            $this->bc->dem('de');
            $this->bc->dem('phan', is_array($d['phan'] ?? null) ? count($d['phan']) : 0);
            $this->bc->dem('cau', array_sum(array_map(fn ($p) => is_array($p) && is_array($p['cau'] ?? null) ? count($p['cau']) : 0, is_array($d['phan'] ?? null) ? $d['phan'] : [])));
        }

        if ($de === [] && $this->bc->loi === []) {
            throw new RuntimeException('Không có file đề nào.');
        }

        $nguon = NguonMacDinh::bao(self::NGUON, $ghi && ! $this->bc->coLoi()) ?? throw new RuntimeException('Không có nguồn '.self::NGUON.'.');
        $this->bc->nguon[] = self::NGUON.' ('.$nguon['commercial_use'].')';

        if ($xuatBan && ! NguonMacDinh::duocXuatBan($nguon['commercial_use'])) {
            $xuatBan = false;
            $this->bc->canhBao[] = 'Nguồn không cho phép dùng: ghi nháp.';
        }

        if ($this->bc->coLoi() || ! $ghi) {
            return $this->bc;
        }

        foreach ($de as $d) {
            DB::transaction(fn () => $this->ghiDe($d, (int) $nguon['id'], $xuatBan));
        }

        DB::table('audit_logs')->insert([
            'actor_id' => null, 'action' => 'noi_dung.nhap_de_thi',
            'changes' => json_encode(['after' => ['de' => array_column($de, 'ma'), 'xuat_ban' => $xuatBan, 'ghi' => $this->bc->ghi]], JSON_UNESCAPED_UNICODE),
            'created_at' => $this->bay,
        ]);
        $this->bc->daGhiVao = true;

        return $this->bc;
    }

    /** @param  array<string, mixed>  $d */
    private function ghiDe(array $d, int $nguonId, bool $xuatBan): void
    {
        $maDe = self::TIEN_TO.$d['ma'];
        $phan = [];

        foreach (array_values($d['phan']) as $i => $p) {
            $chung = ['code' => "{$maDe}-{$p['ma']}", 'lang' => NoiDung::LANG, 'title' => $p['ten'],
                'level' => $d['cap'], 'access_tier' => 2, 'sort' => 900000 + $i, 'source_id' => $nguonId, 'status' => 'draft'];
            $id = match ($p['ky_nang']) {
                'read' => $this->ghiDoc($p, $chung, $xuatBan),
                'listen' => $this->ghiNghe($p, $chung, $xuatBan),
                'write' => $this->ghiViet($d, $p, $chung, $xuatBan),
                default => $this->ghiNoi($p, $chung, $xuatBan),
            };
            $phan[$i + 1] = ['skill' => $p['ky_nang'], 'content_id' => $id, 'points' => $p['diem'], 'title' => $p['ten']];
        }

        $setId = $this->ghiMot('exam_sets', ['code' => $maDe, 'lang' => NoiDung::LANG, 'title' => $d['ten'], 'intro' => $d['gioi_thieu'], 'level' => $d['cap'],
            'minutes' => $d['phut'], 'pass_percent' => 60, 'certificate' => $d['chung_chi'], 'scoring' => self::json(self::thang($d['thang'])), 'access_tier' => 2,
            'sort' => 0, 'status' => 'draft'], ['scoring'], 'de_luyen', $xuatBan);

        // Phần: so theo sort; thêm, sửa tại chỗ, không xoá vì kết quả của người học trỏ tới part_id
        $cu = DB::table('exam_parts')->where('set_id', $setId)->get()->keyBy(fn ($p) => (int) $p->sort);
        $tao = $sua = $giu = 0;

        foreach ($phan as $so => $p) {
            $c = $cu->get($so);

            if ($c === null) {
                DB::table('exam_parts')->insert(['set_id' => $setId, 'sort' => $so, ...$p, 'created_at' => $this->bay, 'updated_at' => $this->bay]);
                $tao++;
            } elseif ($c->skill !== $p['skill'] || (int) $c->content_id !== $p['content_id'] || (int) $c->points !== $p['points'] || $c->title !== $p['title']) {
                DB::table('exam_parts')->where('id', $c->id)->update([...$p, 'updated_at' => $this->bay]);
                $sua++;
            } else {
                $giu++;
            }
        }

        $thua = $cu->keys()->filter(fn ($s) => $s > count($phan))->count();

        if ($thua > 0) {
            $this->bc->canhBao[] = "{$maDe}: {$thua} phần trong database không còn trong file (giữ nguyên, không xoá).";
        }

        $this->bc->ghiNhan('phan_de_luyen', $tao, $sua, $giu);
    }

    /**
     * @param  array<string, mixed>  $p
     * @param  array<string, mixed>  $chung
     */
    private function ghiDoc(array $p, array $chung, bool $xuatBan): int
    {
        $than = self::than($p['doan']);
        $id = $this->ghiMot('reading_texts', [...$chung, 'kind' => 'story', 'intro' => null, 'body' => $than, 'word_count' => BaiDoc::soTu($than)], [], 'bai_doc', $xuatBan);
        $cau = [];

        foreach (array_values($p['cau']) as $i => $c) {
            $cau[] = ['text_id' => $id, 'code' => sprintf('%s.r%02d', $p['ma'], $i + 1), 'sort' => $i + 1, 'kind' => 'detail', 'type' => 'choice', 'question' => $c['q'],
                'answer' => $c['a'], 'distractors' => self::json($c['sai']), 'evidence' => $c['ev'], 'origin' => 'manual', 'status' => 'draft'];
        }

        $this->ghiBang('reading_questions', ['text_id', 'code'], $cau, ['distractors'], 'cau_hoi_doc', $xuatBan, true);
        // Câu bớt khỏi file thì cất đi, để số câu của phần khớp với đề
        DB::table('reading_questions')->where('text_id', $id)->whereNotIn('code', array_column($cau, 'code'))->update(['status' => 'archived', 'updated_at' => $this->bay]);

        return $id;
    }

    /**
     * @param  array<string, mixed>  $p
     * @param  array<string, mixed>  $chung
     */
    private function ghiNghe(array $p, array $chung, bool $xuatBan): int
    {
        $id = $this->ghiMot('listening_clips', [...$chung, 'owner_user_id' => null, 'kind' => 'tts', 'timed' => 0, 'segment_count' => count($p['loi_thoai'])], [], 'bai_nghe', $xuatBan);
        $moi = array_map(fn (array $c) => [(string) $c[0], (string) $c[1]], array_values($p['loi_thoai']));
        $cu = DB::table('listening_segments')->where('clip_id', $id)->orderBy('sort')->get(['speaker', 'text'])->map(fn ($c) => [(string) $c->speaker, (string) $c->text])->all();

        if ($cu !== $moi) {
            DB::table('listening_progress')->where('clip_id', $id)->delete();
            DB::table('listening_segments')->where('clip_id', $id)->delete();
            DB::table('listening_segments')->insert(array_map(fn (array $c, int $i) => ['clip_id' => $id, 'sort' => $i + 1, 'speaker' => $c[0], 'text' => $c[1]], $moi, array_keys($moi)));
        }

        $this->bc->ghiNhan('cau_nghe', $cu === [] ? count($moi) : 0, $cu !== [] && $cu !== $moi ? count($moi) : 0, $cu === $moi ? count($moi) : 0);

        // Bảng câu nghe hiểu không có mã: so theo sort
        $cauCu = DB::table('listening_questions')->where('clip_id', $id)->whereNull('deleted_at')->get()->keyBy(fn ($q) => (int) $q->sort);
        $tao = $sua = $giu = 0;

        foreach (array_values($p['cau']) as $i => $c) {
            $q = $cauCu->get($i + 1);
            $dong = ['question' => $c['q'], 'answer' => $c['a'], 'evidence' => $c['ev'], 'status' => $xuatBan || $q?->status === 'published' ? 'published' : 'draft'];
            $giong = $q !== null && json_decode((string) $q->distractors, true) === $c['sai'];

            foreach ($dong as $k => $v) {
                $giong = $giong && (string) $q->{$k} === (string) $v;
            }

            if ($giong) {
                $giu++;

                continue;
            }

            $dong += ['distractors' => self::json($c['sai']), 'updated_at' => $this->bay, 'reviewed_at' => $dong['status'] === 'published' ? $this->bay : null];

            if ($q === null) {
                DB::table('listening_questions')->insert(['clip_id' => $id, 'sort' => $i + 1, 'kind' => 'detail', 'origin' => 'manual', 'created_at' => $this->bay, ...$dong]);
                $tao++;
            } else {
                DB::table('listening_questions')->where('id', $q->id)->update($dong);
                $sua++;
            }
        }

        DB::table('listening_questions')->where('clip_id', $id)->where('sort', '>', count($p['cau']))->update(['status' => 'archived', 'updated_at' => $this->bay]);
        $this->bc->ghiNhan('cau_hoi_nghe', $tao, $sua, $giu);

        return $id;
    }

    /**
     * @param  array<string, mixed>  $d
     * @param  array<string, mixed>  $p
     * @param  array<string, mixed>  $chung
     */
    private function ghiViet(array $d, array $p, array $chung, bool $xuatBan): int
    {
        $bang = isset($p['bang']) ? $this->bang((string) $p['bang'], 'write') : null;

        if (isset($p['bang']) && $bang === null) {
            $this->bc->canhBao[] = "{$chung['code']}: chưa có bảng tiêu chí {$p['bang']} (gói viet), dùng tiêu chí trong file.";
        }

        $form = $p['kieu'] === 'form';

        return $this->ghiMot('writing_tasks', [...$chung, 'kind' => $p['kieu'], 'prompt' => BaiDoc::chuanThan((string) $p['de']), 'prompt_note' => $d['chung_chi'],
            'points' => $form ? null : self::json($p['y']), 'min_words' => $form ? 10 : $p['so_tu'], 'max_words' => null,
            'criteria' => self::json($form ? [['code' => 'points', 'name' => 'Punkte', 'max' => $p['diem'], 'desc' => '']] : $p['tieu_chi']),
            'sample' => $form ? null : BaiDoc::chuanThan((string) $p['mau']), 'items' => $form ? self::json($p['o']) : null,
            'rubric_id' => $bang], ['points', 'criteria', 'items'], 'de_viet', $xuatBan);
    }

    /**
     * Đề nói: ngắn (ghi âm tối đa 30 giây) hay dài (chép lời, chấm theo bảng tiêu chí; thiếu bảng thì chỉ tự chấm được).
     *
     * @param  array<string, mixed>  $p
     * @param  array<string, mixed>  $chung
     */
    private function ghiNoi(array $p, array $chung, bool $xuatBan): int
    {
        $dai = ($p['kieu'] ?? 'short') === 'long';
        $bang = $dai ? $this->bang((string) $p['bang'], 'speak') : null;

        if ($dai && $bang === null) {
            $this->bc->canhBao[] = "{$chung['code']}: chưa có bảng tiêu chí {$p['bang']} (gói noi), người học chỉ tự chấm được.";
        }

        return $this->ghiMot('speaking_tasks', [...$chung, 'prompt' => $p['de'], 'prompt_note' => null, 'points' => self::json($p['y']),
            'max_seconds' => $dai ? 30 : $p['giay'], 'kind' => $dai ? 'long' : 'short', 'min_seconds' => $dai ? $p['giay_min'] : null,
            'long_seconds' => $dai ? $p['giay_max'] : null, 'min_words' => $dai ? $p['so_tu'] : null, 'sample' => $p['mau'], 'rubric_id' => $bang],
            ['points'], 'de_noi', $xuatBan);
    }

    private function bang(string $ma, string $kyNang): ?int
    {
        $id = DB::table('rubrics')->where('code', $ma)->where('skill', $kyNang)->whereNull('deleted_at')->value('id');

        return $id === null ? null : (int) $id;
    }

    /**
     * Một dòng theo code, trả id.
     *
     * @param  array<string, mixed>  $dong
     * @param  list<string>  $json
     */
    private function ghiMot(string $bang, array $dong, array $json, string $muc, bool $xuatBan): int
    {
        return $this->ghiBang($bang, ['code'], [$dong], $json, $muc, $xuatBan, true)[$dong['code']]
            ?? throw new RuntimeException("Không ghi được {$dong['code']}.");
    }

    /**
     * Cột scoring từ "thang" của file: nhom đổi thành groups.
     *
     * @param  array<string, mixed>  $thang
     * @return array<string, mixed>
     */
    private static function thang(array $thang): array
    {
        $nhom = $thang['nhom'] ?? [];
        unset($thang['nhom']);

        return $nhom === [] ? $thang : [...$thang, 'groups' => array_map(fn (array $g) => ['skills' => $g['ky_nang'], 'min' => $g['dat']], $nhom)];
    }

    /** @param  list<string>  $doan */
    private static function than(array $doan): string
    {
        return BaiDoc::chuanThan(implode("\n\n", $doan));
    }

    private static function json(mixed $v): string
    {
        return (string) json_encode($v, JSON_UNESCAPED_UNICODE);
    }
}
