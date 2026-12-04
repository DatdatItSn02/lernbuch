<?php

namespace App\Support\Nghe\PhuDe;

use App\Models\User;
use App\Support\Ai\TranAi;
use App\Support\Ai\TuChoiAi;
use App\Support\Hoc\LapLich;
use App\Support\Nghe\LoiThoai;
use App\Support\Nghe\TachCau;
use App\Support\NoiDung;
use App\Support\QuyenLoi;
use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use stdClass;

/**
 * Nút "Tải subtitle" (G5 tuần 4, docs/viec-g5-tuan-4.md mục 1.5): lấy phụ đề có sẵn của video, ghép thành câu trọn, lưu theo
 * mã video và ngôn ngữ (bảng video_subtitles, dùng chung) để một video không tốn hai lượt. Đếm lượt mỗi người mỗi ngày
 * (quyền lợi subtitle_fetches) và lượt cả trang mỗi tháng (nghe.phu_de.luot_thang).
 */
final class TaiPhuDe
{
    public const NHA = 'supadata';

    public const MANH_TOI_DA = 3000;

    public const DAU_NGHI = 'phu-de:nghi';

    public const DAU_LOI_CAU_HINH = 'phu-de:loi-cau-hinh';

    public const HET_HAN_KHONG_CO = 7 * 86400;

    public const HET_HAN_VIDEO = 86400;

    public static function bat(): bool
    {
        return ChonNguonPhuDe::lay() !== null;
    }

    /**
     * @return array{transcript: string, lang: string, wanted: string, sentences: int, cached: bool, source: string}
     */
    public static function lay(User $user, string $videoId, bool $tinhLuotNgay = true): array
    {
        $kq = self::cau($user, $videoId, $tinhLuotNgay);

        return [
            'transcript' => LoiThoai::xuat($kq['cau'], true),
            'lang' => $kq['lang'],
            'wanted' => NoiDung::LANG,
            'sentences' => count($kq['cau']),
            'cached' => $kq['cached'],
            'source' => $kq['source'],
        ];
    }

    /**
     * Lõi của lay(): câu đã tách, ngôn ngữ nhận được, số mảnh gốc. $nguoi null (lệnh đo) thì created_by NULL.
     *
     * @return array{cau: list<array{start_ms: int, end_ms: int|null, text: string}>, lang: string, manh: int, cached: bool, source: string}
     */
    public static function cau(?User $nguoi, string $videoId, bool $tinhLuotNgay): array
    {
        $ngonNgu = NoiDung::LANG;
        $daCo = self::daLuu($videoId, $ngonNgu);

        if ($daCo !== null) {
            return $daCo;
        }

        $nguon = ChonNguonPhuDe::lay() ?? throw new TuChoiAi('phu_de_tat', 503);

        if ($tinhLuotNgay && $nguoi !== null) {
            self::kiemLuotNgay($nguoi);
        }

        $luotThang = max(0, (int) config('nghe.phu_de.luot_thang', 90));

        if ((int) DB::table('video_subtitles')->where('provider', self::NHA)->where('created_at', '>=', TranAi::dauThang())->sum('credits') >= $luotThang) {
            throw new TuChoiAi('phu_de_het_thang', 503, ['reset_at' => TranAi::dauThangSau()]);
        }

        if (Cache::has(self::DAU_NGHI)) {
            throw new TuChoiAi('phu_de_loi', 502);
        }

        try {
            return Cache::lock('phu-de:'.$videoId, 30)->block(5, function () use ($nguon, $nguoi, $videoId, $ngonNgu): array {
                return self::daLuu($videoId, $ngonNgu) ?? self::goi($nguon, $nguoi, $videoId, $ngonNgu);
            });
        } catch (LockTimeoutException) {
            throw new TuChoiAi('phu_de_loi', 502);
        }
    }

    /**
     * Dòng đã lưu còn hạn: ok thì dựng câu; none, video, long thì từ chối. Không có (hoặc hết hạn) thì null.
     *
     * @return array{cau: list<array{start_ms: int, end_ms: int|null, text: string}>, lang: string, manh: int, cached: bool, source: string}|null
     */
    private static function daLuu(string $videoId, string $ngonNgu): ?array
    {
        $bay = now()->getTimestamp();
        $dong = DB::table('video_subtitles')->where('video_id', $videoId)->where('lang', $ngonNgu)->where('provider', self::NHA)
            ->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', $bay))->first();
        $ai = DB::table('video_subtitles')->where('video_id', $videoId)->where('lang', $ngonNgu)->where('provider', 'gemini')
            ->where('status', 'ok')->first();

        // Phần C: không có phụ đề mà AI đã chép thì dùng bản AI (câu đã trọn, không tách lại)
        if ($ai !== null && ($dong === null || $dong->status !== 'ok')) {
            $cau = self::cauAi($ai);

            return ['cau' => $cau, 'lang' => (string) ($ai->got_lang ?? $ngonNgu), 'manh' => count($cau), 'cached' => true, 'source' => 'ai'];
        }

        if ($dong === null) {
            return null;
        }

        return match ((string) $dong->status) {
            'ok' => self::dung($dong, true),
            'none' => throw new TuChoiAi('phu_de_khong_co', 422),
            'video' => throw new TuChoiAi('phu_de_video', 422),
            'long' => throw new TuChoiAi('phu_de_dai', 422),
            default => null,
        };
    }

    private static function kiemLuotNgay(User $user): void
    {
        $gioiHan = QuyenLoi::so($user, 'subtitle_fetches');

        if ($gioiHan === QuyenLoi::KHONG_GIOI_HAN) {
            return;
        }

        $bay = now()->getTimestamp();
        $daDung = DB::table('video_subtitles')->where('provider', self::NHA)->where('created_by', $user->id)
            ->where('created_at', '>=', LapLich::dauNgay($bay, $user->timezone))->count();

        if ($daDung >= $gioiHan) {
            throw new TuChoiAi('phu_de_het_luot', 429, ['limit' => $gioiHan, 'reset_at' => LapLich::dauNgayMai($bay, $user->timezone)]);
        }
    }

    /** @return array{cau: list<array{start_ms: int, end_ms: int|null, text: string}>, lang: string, manh: int, cached: bool, source: string} */
    private static function goi(NguonPhuDe $nguon, ?User $nguoi, string $videoId, string $ngonNgu): array
    {
        $kq = $nguon->lay($videoId, $ngonNgu);
        $bay = now()->getTimestamp();
        $ghi = function (array $them) use ($videoId, $ngonNgu, $nguoi, $bay, $kq): void {
            $cu = (int) DB::table('video_subtitles')->where('video_id', $videoId)->where('lang', $ngonNgu)->where('provider', self::NHA)->value('credits');
            DB::table('video_subtitles')->updateOrInsert(
                ['video_id' => $videoId, 'lang' => $ngonNgu, 'provider' => self::NHA],
                [
                    'got_lang' => null, 'cues' => null, 'cue_count' => 0, 'attempts' => 0, 'expires_at' => null, ...$them,
                    'credits' => min(255, $cu + $kq->luot), 'created_at' => $bay, 'created_by' => $nguoi?->id,
                ],
            );
        };

        switch ($kq->trangThai) {
            case 'ok':
                Cache::forget(self::DAU_LOI_CAU_HINH);
                $manh = array_map(fn (array $m) => [$m['start_ms'], $m['end_ms'], LoiThoai::chuan($m['text'])], $kq->manh);

                if (count($manh) > self::MANH_TOI_DA) {
                    $ghi(['status' => 'long']);

                    throw new TuChoiAi('phu_de_dai', 422);
                }

                $ghi(['status' => 'ok', 'got_lang' => self::maNgonNgu($kq->ngonNgu), 'cues' => json_encode($manh, JSON_UNESCAPED_UNICODE), 'cue_count' => count($manh)]);

                $moi = DB::table('video_subtitles')->where('video_id', $videoId)->where('lang', $ngonNgu)->where('provider', self::NHA)->first();

                return $moi === null ? throw new TuChoiAi('phu_de_loi', 502) : self::dung($moi, false);
            case 'none':
                $ghi(['status' => 'none', 'expires_at' => $bay + self::HET_HAN_KHONG_CO]);

                throw new TuChoiAi('phu_de_khong_co', 422);
            case 'video':
                $ghi(['status' => 'video', 'expires_at' => $bay + self::HET_HAN_VIDEO]);

                throw new TuChoiAi('phu_de_video', 422);
            case 'limit':
                Cache::put(self::DAU_NGHI, true, 60);
                Log::warning('Supadata báo hết lượt hoặc gọi quá nhanh');

                throw new TuChoiAi('phu_de_loi', 502);
            case 'config':
                Cache::put(self::DAU_LOI_CAU_HINH, ['luc' => $bay, 'nha' => self::NHA], 86400);

                throw new TuChoiAi('phu_de_loi', 502);
            default:
                throw new TuChoiAi('phu_de_loi', 502);
        }
    }

    /**
     * Dựng câu từ dòng ok. Quá trần câu hoặc ký tự: đổi dòng thành long (giữ lượt đã tốn) rồi từ chối.
     *
     * @return array{cau: list<array{start_ms: int, end_ms: int|null, text: string}>, lang: string, manh: int, cached: bool, source: string}
     */
    private static function dung(stdClass $dong, bool $cached): array
    {
        $cues = self::cues($dong);
        $lang = (string) ($dong->got_lang ?? NoiDung::LANG);
        $cau = TachCau::tach(array_map(fn (array $c) => ['start_ms' => (int) $c[0], 'end_ms' => isset($c[1]) ? (int) $c[1] : null, 'text' => (string) $c[2]], $cues), $lang);

        if (count($cau) > LoiThoai::CAU_TOI_DA || mb_strlen(LoiThoai::xuat($cau, true)) > LoiThoai::LOI_THOAI_TOI_DA) {
            DB::table('video_subtitles')->where('id', $dong->id)->update(['status' => 'long', 'cues' => null]);

            throw new TuChoiAi('phu_de_dai', 422);
        }

        if ($cau === []) {
            throw new TuChoiAi('phu_de_khong_co', 422);
        }

        return ['cau' => $cau, 'lang' => $lang, 'manh' => count($cues), 'cached' => $cached, 'source' => 'subtitle'];
    }

    /**
     * Kết quả của một dòng AI đã chép (provider gemini, ok), cùng khuôn với lay().
     *
     * @return array{transcript: string, lang: string, wanted: string, sentences: int, cached: bool, source: string}
     */
    public static function tuAi(stdClass $dong): array
    {
        $cau = self::cauAi($dong);

        return [
            'transcript' => LoiThoai::xuat($cau, true), 'lang' => (string) ($dong->got_lang ?? NoiDung::LANG), 'wanted' => NoiDung::LANG,
            'sentences' => count($cau), 'cached' => true, 'source' => 'ai',
        ];
    }

    /**
     * Câu của AI đã là câu trọn: không tách lại.
     *
     * @return list<array{start_ms: int, end_ms: int|null, text: string}>
     */
    private static function cauAi(stdClass $dong): array
    {
        return array_map(fn (array $c) => ['start_ms' => (int) $c[0], 'end_ms' => isset($c[1]) ? (int) $c[1] : null, 'text' => (string) $c[2]], self::cues($dong));
    }

    /** @return list<array{0: int, 1: int|null, 2: string}> */
    private static function cues(stdClass $dong): array
    {
        $j = json_decode((string) $dong->cues, true);

        return is_array($j) ? array_values(array_filter($j, fn ($c) => is_array($c) && isset($c[0], $c[2]) && is_numeric($c[0]) && is_string($c[2]))) : [];
    }

    /** "de-DE", "DE" thành "de"; tối đa 8 ký tự. */
    public static function maNgonNgu(?string $ma): string
    {
        $ma = strtolower(explode('-', trim((string) $ma))[0]);

        return preg_match('/^[a-z]{1,8}$/', $ma) === 1 ? $ma : NoiDung::LANG;
    }
}
