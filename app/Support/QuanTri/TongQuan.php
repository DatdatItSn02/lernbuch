<?php

namespace App\Support\QuanTri;

use App\Filament\Pages\TrangCaiDatAi;
use App\Filament\Pages\TrangThongKeAi;
use App\Filament\Resources\JobLois\JobLoiResource;
use App\Filament\Resources\LuotNhaps\LuotNhapResource;
use App\Models\User;
use App\Support\Ai\BoNoi\ChonBoNoi;
use App\Support\Ai\CaiDatAi;
use App\Support\Ai\HoiAi;
use App\Support\Ai\TranAi;
use App\Support\AmThanh;
use App\Support\Nghe\PhuDe\TaiPhuDe;
use App\Support\NhapNoiDung\LuotNhap;
use App\Support\PhatAm\BoChamAzure;
use App\Support\PhatAm\CaiDatPhatAm;
use App\Support\PhatAm\ChonBoCham;
use App\Support\PhatAm\HanMucPhatAm;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * Số liệu và cảnh báo của trang Tổng quan. Mỗi khối chỉ có với người có quyền của khối đó; không bao giờ có khoá.
 */
final class TongQuan
{
    public const MUI_GIO = 'Asia/Ho_Chi_Minh';

    /** Trần đã dùng từ chừng này thì cảnh báo. */
    public const NGUONG_TRAN = 0.8;

    /** @return array<string, mixed> */
    public static function so(User $nguoi): array
    {
        $ra = [];
        $bay = CarbonImmutable::now(self::MUI_GIO);

        if ($nguoi->can('users.view')) {
            $dau = $bay->startOfDay();
            $moi = fn (int $tu) => DB::table('users')->where('is_staff', 0)->where('created_at', '>=', $tu)->count();
            $hoc = [];

            for ($i = 6; $i >= 0; $i--) {
                $hoc[$dau->subDays($i)->format('d/m')] = 0;
            }

            // Mỗi người một dòng mỗi ngày (theo giờ của họ); quy về ngày giờ Việt Nam bằng giữa ngày của dòng đó
            $dong = DB::table('user_daily_stats')->where('day_start', '>=', $dau->subDays(7)->getTimestamp())->get(['user_id', 'day_start']);
            $da = [];

            foreach ($dong as $d) {
                $ngay = CarbonImmutable::createFromTimestamp((int) $d->day_start + 43200, self::MUI_GIO)->format('d/m');

                if (isset($hoc[$ngay]) && ! isset($da[$ngay.'|'.$d->user_id])) {
                    $da[$ngay.'|'.$d->user_id] = true;
                    $hoc[$ngay]++;
                }
            }

            $ra['nguoi_hoc'] = ['moi_hom_nay' => $moi($dau->getTimestamp()), 'moi_7_ngay' => $moi($dau->subDays(6)->getTimestamp()), 'hoc_theo_ngay' => $hoc];
        }

        if ($nguoi->can('ai.manage')) {
            $ra['ai'] = ThongKeAi::homNay();
        }

        if ($nguoi->can('reports.handle')) {
            $ra['bao_loi'] = DB::table('content_reports')->whereIn('status', ['open', 'accepted'])->count();
        }

        if ($nguoi->can('tickets.handle')) {
            $ra['yeu_cau'] = DB::table('support_tickets')->where('status', 'open')->whereNull('deleted_at')->count();
        }

        if ($nguoi->can('content.edit')) {
            $ra['noi_dung'] = [
                'luot_cho' => DB::table('content_imports')->where('kind', LuotNhap::KIEU)->whereIn('status', ['checked', 'approved', 'imported'])->count(),
                'thieu_audio' => Cache::remember('tong-quan:thieu-audio', 600, fn () => iterator_count(AmThanh::chuThieu(AmThanh::giong(), false))),
            ];
        }

        return $ra;
    }

    /** @return list<array{chu: string, url: string}> */
    public static function canhBao(User $nguoi): array
    {
        $ra = [];

        if ($nguoi->can('ai.manage')) {
            $cd = CaiDatAi::tatCa();
            $lucViet = fn (int $luc) => CarbonImmutable::createFromTimestamp($luc, self::MUI_GIO)->format('H:i d/m');

            foreach ([HoiAi::DAU_LOI_CAU_HINH => 'AI', BoChamAzure::DAU_LOI_CAU_HINH => 'Chấm phát âm (Azure)'] as $khoa => $ten) {
                $loi = Cache::get($khoa);

                if (is_array($loi) && isset($loi['luc'])) {
                    $ra[] = ['chu' => "{$ten} báo lỗi cấu hình lúc {$lucViet((int) $loi['luc'])} (khoá sai, thiếu khoá hoặc sai tên model).", 'url' => TrangCaiDatAi::getUrl()];
                }
            }

            $boNoi = self::thu(fn () => ChonBoNoi::ten(), 'fake');

            if ($cd['enabled'] && $boNoi !== 'fake' && ChonBoNoi::khoa($boNoi) === '') {
                $ra[] = ['chu' => "AI đang bật nhưng thiếu khoá của nhà cung cấp {$boNoi}: mọi lượt hỏi đều báo lỗi.", 'url' => TrangCaiDatAi::getUrl()];
            }

            $homNay = ThongKeAi::homNay();
            $dau = CarbonImmutable::now(TranAi::MUI_GIO_NGAY)->startOfDay()->getTimestamp();
            $biChan = DB::table('ai_requests')->where('created_at', '>=', $dau)->where('status', 'blocked')->exists();
            $chamLuot = $homNay['tran_luot'] > 0 && $homNay['luot'] >= self::NGUONG_TRAN * $homNay['tran_luot'];
            $chamTien = $homNay['tran_chi_phi_usd'] > 0 && $homNay['chi_phi_micro'] >= self::NGUONG_TRAN * $homNay['tran_chi_phi_usd'] * 1_000_000;

            if ($biChan || $chamLuot || $chamTien) {
                $ra[] = ['chu' => 'AI hôm nay '.($biChan ? 'đã chạm trần hệ thống (có lượt bị chặn)' : 'đã dùng từ 80% trần').': xem Thống kê AI, cân nhắc nâng trần ở Cài đặt AI.', 'url' => TrangThongKeAi::getUrl()];
            }

            $thang = ThongKeAi::thangNay();

            if ($thang['tran_usd'] > 0 && $thang['chi_phi_micro'] >= $thang['tran_usd'] * 1_000_000) {
                $ra[] = ['chu' => 'AI đã chạm trần chi phí tháng: người học được báo AI tạm nghỉ tới đầu tháng sau. Nâng trần ở Cài đặt AI nếu muốn mở lại.', 'url' => TrangCaiDatAi::getUrl()];
            } elseif ($thang['tran_usd'] > 0 && $thang['chi_phi_micro'] >= self::NGUONG_TRAN * $thang['tran_usd'] * 1_000_000) {
                $ra[] = ['chu' => 'AI tháng này đã dùng từ 80% trần chi phí tháng: xem Thống kê AI.', 'url' => TrangThongKeAi::getUrl()];
            }

            // G5 tuần 4: nút Tải subtitle (Supadata)
            $loiPhuDe = Cache::get(TaiPhuDe::DAU_LOI_CAU_HINH);

            if (is_array($loiPhuDe) && isset($loiPhuDe['luc'])) {
                $ra[] = ['chu' => "Supadata từ chối khoá lúc {$lucViet((int) $loiPhuDe['luc'])}: kiểm secret SUPADATA_API_KEY.", 'url' => TrangCaiDatAi::getUrl()];
            }

            $tranPhuDe = max(0, (int) config('nghe.phu_de.luot_thang', 90));
            $daDungPhuDe = (int) DB::table('video_subtitles')->where('provider', TaiPhuDe::NHA)->where('created_at', '>=', TranAi::dauThang())->sum('credits');

            if ($tranPhuDe > 0 && $daDungPhuDe >= self::NGUONG_TRAN * $tranPhuDe) {
                $ra[] = ['chu' => "Subtitle: đã dùng {$daDungPhuDe}/{$tranPhuDe} lượt tháng này.", 'url' => TrangCaiDatAi::getUrl()];
            }

            $pa = CaiDatPhatAm::tatCa();

            if ($pa['provider'] === 'azure' && ChonBoCham::coKhoa() && HanMucPhatAm::giayThangNay() >= $pa['switch_at_seconds']) {
                $ra[] = ['chu' => 'Chấm phát âm đang dùng bản dự phòng (không có điểm số): tháng này đã dùng tới ngưỡng giây miễn phí của Azure.', 'url' => TrangCaiDatAi::getUrl()];
            }
        }

        if ($nguoi->can('settings.manage') && DB::table('failed_jobs')->exists()) {
            $ra[] = ['chu' => 'Có '.DB::table('failed_jobs')->count().' việc chạy nền bị lỗi.', 'url' => JobLoiResource::getUrl()];
        }

        if ($nguoi->can('content.edit') && DB::table('content_imports')->where('kind', LuotNhap::KIEU)->where('status', 'failed')->exists()) {
            $ra[] = ['chu' => 'Có lượt nhập nội dung bị hỏng: mở lượt đó để bấm lại hoặc hoàn tác.', 'url' => LuotNhapResource::getUrl()];
        }

        return $ra;
    }

    /**
     * @template T
     *
     * @param  callable(): T  $f
     * @param  T  $macDinh
     * @return T
     */
    private static function thu(callable $f, mixed $macDinh): mixed
    {
        try {
            return $f();
        } catch (Throwable) {
            return $macDinh;
        }
    }
}
