<?php

namespace App\Support\Noi;

use App\Models\User;
use App\Support\Ai\TuChoiAi;
use App\Support\PhatAm\CaiDatPhatAm;
use App\Support\PhatAm\CheDoPhatAm;
use App\Support\PhatAm\ChonBoCham;
use App\Support\PhatAm\HanMucPhatAm;
use App\Support\PhatAm\KetQuaNhanChu;
use App\Support\PhatAm\Wav;
use Illuminate\Support\Facades\DB;
use stdClass;

/**
 * Chữ app nghe được trong lúc người học đang nói (đề thi thử đợt 26, docs/viec-de-thi-dot-26.md mục 4b và 5.6): app cắt tiếng
 * micro thành từng đoạn ngắn và gửi lên đây, Azure nhận chữ từng đoạn, app hiện chữ ngay dưới dải sóng. Đây chỉ là chữ để người
 * nói biết app đang nghe được gì: không phải lượt chấm, không trừ lượt bài nói, không lưu âm thanh, không lưu chữ, không ghi log.
 *
 * Thứ duy nhất được ghi lại là số mili giây đã gửi Azure, để trần tháng (HanMucPhatAm::giayThangNay) và báo cáo chi phí
 * (app:chi-phi-ai) tính đủ: cộng vào một dòng speaking_attempts có trạng thái "live" của người này, đề này, ngày này (UTC). Dòng
 * "live" không có lượt, không có điểm, và mọi chỗ đếm lượt nói đều chỉ đếm trạng thái ok, old nên không bị ảnh hưởng.
 */
final class NgheTam
{
    /** Một đoạn dài nhất ngần này giây (app cắt ở 6 giây). */
    public const GIAY_TOI_DA = 8;

    /** Thứ tự đoạn lớn nhất trong một lượt ghi (bài nói dài của B1 tới ba phút rưỡi). */
    public const THU_TU_TOI_DA = 239;

    public const CHU_TOI_DA = 600;

    public const TRANG_THAI = 'live';

    /**
     * Chữ tạm tắt trước lượt chấm: khi tháng này đã gửi Azure tới ngần này phần trăm của ngưỡng đổi chế độ chấm
     * (switch_at_seconds) thì thôi nhận chữ từng đoạn, để phần còn lại của tháng dành cho lượt chấm.
     */
    public const PHAN_TRAM_NGUONG = 80;

    /** Số giây của tháng mà từ đó chữ tạm tắt. */
    public static function tranGiay(): int
    {
        return intdiv(CaiDatPhatAm::tatCa()['switch_at_seconds'] * self::PHAN_TRAM_NGUONG, 100);
    }

    /**
     * Nhận chữ một đoạn. Im lặng, tiếng ồn: chữ rỗng. Ném TuChoiAi như các đường nộp bài nói (app thôi gửi tới hết lượt ghi).
     *
     * @return array{seq: int, text: string}
     */
    public static function nhan(User $user, stdClass $de, string $base64, int $thuTu): array
    {
        // Như lượt chấm: khách chỉ xem, cổng AI, chế độ chấm đang là Azure, còn lượt bài nói và lượt AI trong ngày
        ChamBaiNoi::kiemTruoc($user, CheDoPhatAm::AZURE);

        if (HanMucPhatAm::giayThangNay() >= self::tranGiay()) {
            throw new TuChoiAi('nghe_tam_tam_tat', 429);
        }

        $wav = Wav::doc($base64, self::GIAY_TOI_DA);
        unset($base64);

        if ($wav->ms < Wav::MS_TOI_THIEU) {
            throw new TuChoiAi('nghe_tam_qua_ngan', 422);
        }

        if ($wav->imLang) {
            return ['seq' => $thuTu, 'text' => ''];
        }

        $kq = ChonBoCham::boCham()->nhanChu($wav->file);

        if ($kq->daGui) {
            self::ghiGiay($user, $de, $wav->ms);
        }

        unset($wav);

        if ($kq->trangThai === KetQuaNhanChu::LOI) {
            throw new TuChoiAi('phat_am_loi_tam_thoi', 503);
        }

        return ['seq' => $thuTu, 'text' => $kq->trangThai === KetQuaNhanChu::OK ? mb_substr(trim($kq->chu), 0, self::CHU_TOI_DA) : ''];
    }

    /** Cộng số mili giây vừa gửi Azure vào dòng "live" của người này, đề này, ngày này (ngày theo UTC, như cách tính tháng). */
    private static function ghiGiay(User $user, stdClass $de, int $ms): void
    {
        $dong = DB::table('speaking_attempts')->where('user_id', $user->id)->where('task_id', $de->id)->where('status', self::TRANG_THAI)
            ->where('created_at', '>=', now('UTC')->startOfDay()->getTimestamp())->orderBy('id')->value('id');

        if ($dong !== null) {
            DB::table('speaking_attempts')->where('id', $dong)->increment('azure_ms', $ms);

            return;
        }

        DB::table('speaking_attempts')->insert([
            'user_id' => $user->id, 'task_id' => $de->id, 'provider' => CheDoPhatAm::AZURE, 'status' => self::TRANG_THAI,
            'azure_ms' => $ms, 'created_at' => now()->getTimestamp(),
        ]);
    }
}
