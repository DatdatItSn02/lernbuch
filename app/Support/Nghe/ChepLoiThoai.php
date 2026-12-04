<?php

namespace App\Support\Nghe;

use App\Models\User;
use App\Support\Ai\BoNoi\ChonBoNoi;
use App\Support\Ai\CaiDatAi;
use App\Support\Ai\TranAi;
use App\Support\Ai\TrangThaiAi;
use App\Support\Ai\TuChoiAi;
use App\Support\Hoc\LapLich;
use App\Support\Nghe\PhuDe\TaiPhuDe;
use App\Support\NoiDung;
use App\Support\QuyenLoi;
use Illuminate\Support\Facades\DB;
use stdClass;

/**
 * Gemini chép lời thoại video không có phụ đề (G5 tuần 4, phần C; docs/viec-g5-tuan-4.md mục 1C). Người học (hoặc quản trị)
 * xin chép: một dòng video_subtitles provider gemini, trạng thái pending; lệnh nền app:chep-loi-thoai gọi Gemini (lõi chung
 * với lệnh đo: DoLoiThoai::do) rồi lưu câu. Kết quả lưu theo mã video nên chép lại không tốn lượt. Nhật ký AI ghi user_id
 * NULL (không lẫn vào lượt AI hằng ngày); lượt của người học đếm ở video_subtitles (quyền lợi transcribe_daily).
 */
final class ChepLoiThoai
{
    public const NHA = 'gemini';

    public const THU_TOI_DA = 2;

    public const GIU_KHI_DANG_CHEP = 420;

    public const HET_HAN_LOI = 3600;

    /**
     * @return array{status: string, transcript?: string, lang?: string, wanted?: string, sentences?: int, cached?: bool, source?: string}
     */
    public static function xin(User $user, string $videoId, bool $quanTri = false): array
    {
        $cd = CaiDatAi::tatCa();

        if (! $quanTri) {
            if (! $cd['transcribe_enabled']) {
                throw new TuChoiAi('chep_ai_tat', 503);
            }

            TrangThaiAi::kiem($user, $cd);
        }

        $ngonNgu = NoiDung::LANG;
        $bay = now()->getTimestamp();
        $dong = self::dong($videoId);

        if ($dong !== null) {
            if ($dong->status === 'ok') {
                return ['status' => 'ok', ...TaiPhuDe::tuAi($dong)];
            }

            if ($dong->status === 'pending') {
                return ['status' => 'pending'];
            }

            if ($dong->expires_at !== null && (int) $dong->expires_at > $bay) {
                throw new TuChoiAi('chep_ai_loi', 502);
            }
        }

        if (! $quanTri) {
            $gioiHan = QuyenLoi::so($user, 'transcribe_daily');
            $daDung = DB::table('video_subtitles')->where('provider', self::NHA)->where('created_by', $user->id)
                ->where('created_at', '>=', LapLich::dauNgay($bay, $user->timezone))->count();

            if ($gioiHan !== QuyenLoi::KHONG_GIOI_HAN && $daDung >= $gioiHan) {
                throw new TuChoiAi('chep_ai_het_luot', 429, ['limit' => $gioiHan, 'reset_at' => LapLich::dauNgayMai($bay, $user->timezone)]);
            }
        }

        $tran = TranAi::tranDangCham($cd);

        if ($tran !== null) {
            throw $tran === 'chi_phi_thang' ? new TuChoiAi('ai_het_ngan_sach', 503, ['reset_at' => TranAi::dauThangSau()]) : new TuChoiAi('ai_qua_tai', 503);
        }

        DB::table('video_subtitles')->updateOrInsert(
            ['video_id' => $videoId, 'lang' => $ngonNgu, 'provider' => self::NHA],
            ['status' => 'pending', 'got_lang' => null, 'cues' => null, 'cue_count' => 0, 'credits' => 0, 'attempts' => 0, 'created_at' => $bay, 'created_by' => $user->id, 'expires_at' => null],
        );

        // Test trình duyệt (AI giả): chép ngay trong yêu cầu, không chờ lịch. Không bao giờ ở production.
        if (config('nghe.chep_ngay') === true && ! app()->isProduction() && ChonBoNoi::ten() === 'fake') {
            $moi = self::dong($videoId);

            if ($moi !== null) {
                self::xuLy($moi);
                $moi = self::dong($videoId);

                if ($moi !== null && $moi->status === 'ok') {
                    return ['status' => 'ok', ...TaiPhuDe::tuAi($moi)];
                }
            }
        }

        return ['status' => 'pending'];
    }

    /** Trạng thái để app hỏi lại: none, pending, ok (kèm kết quả), error. @return array<string, mixed> */
    public static function xem(string $videoId): array
    {
        $dong = self::dong($videoId);

        return match ($dong?->status) {
            'ok' => ['status' => 'ok', ...TaiPhuDe::tuAi($dong)],
            'pending' => ['status' => 'pending'],
            'error' => ['status' => 'error'],
            default => ['status' => 'none'],
        };
    }

    /**
     * Xử lý một dòng pending (lệnh nền). Trả false khi chạm trần (lệnh dừng, không ngủ chờ).
     */
    public static function xuLy(stdClass $dong): bool
    {
        $bay = now()->getTimestamp();

        if ((int) $dong->attempts >= self::THU_TOI_DA) {
            self::loi((int) $dong->id, $bay);

            return true;
        }

        $cd = CaiDatAi::tatCa();

        if (TranAi::tranDangCham($cd) !== null) {
            return false;
        }

        DB::table('video_subtitles')->where('id', $dong->id)->update(['attempts' => (int) $dong->attempts + 1, 'expires_at' => $bay + self::GIU_KHI_DANG_CHEP]);
        $kq = DoLoiThoai::do((string) $dong->video_id, null, null, null, $cd['transcribe_max_minutes'] * 60);

        if ($kq['trang_thai'] === 'tran') {
            DB::table('video_subtitles')->where('id', $dong->id)->update(['attempts' => (int) $dong->attempts, 'expires_at' => null]);

            return false;
        }

        /** @var list<array{start_ms: int|null, end_ms: int|null, text: string}> $cau */
        $cau = $kq['cau'] ?? [];

        if ($kq['trang_thai'] === 'ok' && $cau !== []) {
            $cau = array_slice($cau, 0, LoiThoai::CAU_TOI_DA);
            DB::table('video_subtitles')->where('id', $dong->id)->update([
                'status' => 'ok', 'got_lang' => NoiDung::LANG, 'cue_count' => count($cau), 'expires_at' => null,
                'cues' => json_encode(array_map(fn (array $c) => [(int) $c['start_ms'], null, $c['text']], $cau), JSON_UNESCAPED_UNICODE),
            ]);

            return true;
        }

        if ((int) $dong->attempts + 1 >= self::THU_TOI_DA) {
            self::loi((int) $dong->id, $bay);
        } else {
            DB::table('video_subtitles')->where('id', $dong->id)->update(['expires_at' => null]);
        }

        return true;
    }

    /** Các dòng đang chờ, cũ nhất trước (bỏ dòng đang có lệnh khác chép: expires_at chưa tới). @return list<stdClass> */
    public static function dangCho(int $toiDa): array
    {
        $bay = now()->getTimestamp();

        return DB::table('video_subtitles')->where('provider', self::NHA)->where('status', 'pending')
            ->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '<=', $bay))
            ->orderBy('created_at')->orderBy('id')->limit($toiDa)->get()->all();
    }

    private static function dong(string $videoId): ?stdClass
    {
        return DB::table('video_subtitles')->where('video_id', $videoId)->where('lang', NoiDung::LANG)->where('provider', self::NHA)->first();
    }

    private static function loi(int $id, int $bay): void
    {
        DB::table('video_subtitles')->where('id', $id)->update(['status' => 'error', 'expires_at' => $bay + self::HET_HAN_LOI]);
    }
}
