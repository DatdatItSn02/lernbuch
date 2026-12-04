<?php

namespace App\Support\QuanTri;

use App\Support\Ai\CaiDatAi;
use App\Support\Ai\TranAi;
use App\Support\PhatAm\HanMucPhatAm;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/**
 * Thống kê AI theo ngày giờ Thái Bình Dương (cùng cách tính với trần ngày của Google). Mỗi ngày một câu SUM, COUNT
 * theo khoảng created_at (có chỉ mục); không tải dòng nhật ký về PHP. Thời gian chờ chỉ tính lượt ok không từ cache.
 */
final class ThongKeAi
{
    /** @return list<array{ngay: string, dau: int, luot: int, ok: int, cache: int, loi: int, chan: int, het_luot: int, token_vao: int, token_ra: int, chi_phi_micro: int, cho_tb: int|null, cho_max: int|null}> */
    public static function theoNgay(int $soNgay = 30): array
    {
        $homNay = CarbonImmutable::now(TranAi::MUI_GIO_NGAY)->startOfDay();
        $ra = [];

        for ($i = 0; $i < $soNgay; $i++) {
            $dau = $homNay->subDays($i);
            $ra[] = ['ngay' => $dau->format('d/m/Y'), 'dau' => $dau->getTimestamp()] + self::trongKhoang($dau->getTimestamp(), $dau->addDay()->getTimestamp());
        }

        return $ra;
    }

    /** @return list<array{kind: string, luot: int, cache: int, loi: int, chi_phi_micro: int}> 7 ngày gần nhất theo loại */
    public static function theoLoai(int $soNgay = 7): array
    {
        $tu = CarbonImmutable::now(TranAi::MUI_GIO_NGAY)->startOfDay()->subDays($soNgay - 1)->getTimestamp();

        return DB::table('ai_requests')->where('created_at', '>=', $tu)->groupBy('kind')->orderBy('kind')
            ->selectRaw("kind, COUNT(*) AS luot, SUM(CASE WHEN cache_hit = 1 THEN 1 ELSE 0 END) AS cache, SUM(CASE WHEN status = 'error' THEN 1 ELSE 0 END) AS loi, COALESCE(SUM(cost_micro_usd), 0) AS chi_phi")
            ->get()->map(fn ($d) => ['kind' => (string) $d->kind, 'luot' => (int) $d->luot, 'cache' => (int) $d->cache, 'loi' => (int) $d->loi, 'chi_phi_micro' => (int) $d->chi_phi])
            ->values()->all();
    }

    /** @return array{luot: int, tran_luot: int, chi_phi_micro: int, tran_chi_phi_usd: float, phat_am_luot: int, phat_am_phut_thang: float} lượt tới nhà cung cấp và chi phí hôm nay so với trần; chấm phát âm hôm nay và trong tháng */
    public static function homNay(): array
    {
        $cd = CaiDatAi::tatCa();
        $dau = CarbonImmutable::now(TranAi::MUI_GIO_NGAY)->startOfDay()->getTimestamp();
        // Chấm phát âm không tính vào trần của Gemini (như TranAi), đếm riêng
        $q = fn () => DB::table('ai_requests')->where('created_at', '>=', $dau)->where('cache_hit', 0)->whereIn('status', ['ok', 'error'])->where('kind', '<>', 'pron');

        return [
            'luot' => $q()->count(),
            'tran_luot' => (int) $cd['rpd_cap'],
            'chi_phi_micro' => (int) $q()->sum('cost_micro_usd'),
            'tran_chi_phi_usd' => (float) $cd['daily_spend_cap_usd'],
            'phat_am_luot' => DB::table('pronunciation_attempts')->where('created_at', '>=', $dau)->count(),
            'phat_am_phut_thang' => round(HanMucPhatAm::giayThangNay() / 60, 1),
        ];
    }

    /** @return array{chi_phi_micro: int, tran_usd: float} chi phí quy đổi từ đầu tháng (giờ Thái Bình Dương) và trần tháng */
    public static function thangNay(): array
    {
        return ['chi_phi_micro' => TranAi::chiPhiThang(), 'tran_usd' => (float) CaiDatAi::tatCa()['monthly_spend_cap_usd']];
    }

    /**
     * Theo tháng (mới trước) và theo loại: lượt tới nhà cung cấp, số người, chi phí, chi phí mỗi người. Dòng không có người học
     * (dịch máy, chạy thử prompt, đo lời thoại) có lượt và chi phí nhưng không tính vào số người. Dòng tổng đếm người riêng.
     *
     * @return list<array{thang: string, dong: list<array{kind: string, luot: int, nguoi: int, chi_phi_micro: int, moi_nguoi_micro: int|null}>, tong: array{luot: int, nguoi: int, chi_phi_micro: int, moi_nguoi_micro: int|null}}>
     */
    public static function theoThang(int $soThang = 3): array
    {
        $dauThang = CarbonImmutable::now(TranAi::MUI_GIO_NGAY)->startOfMonth();
        $ra = [];

        for ($i = 0; $i < $soThang; $i++) {
            $tu = $dauThang->subMonthsNoOverflow($i);
            $den = $tu->addMonthNoOverflow();
            $q = fn () => DB::table('ai_requests')->where('created_at', '>=', $tu->getTimestamp())->where('created_at', '<', $den->getTimestamp())
                ->where('cache_hit', 0)->whereIn('status', ['ok', 'error']);
            $chia = fn (int $tien, int $nguoi) => $nguoi > 0 ? intdiv($tien, $nguoi) : null;

            $dong = $q()->groupBy('kind')->orderBy('kind')
                ->selectRaw('kind, COUNT(*) AS luot, COUNT(DISTINCT user_id) AS nguoi, COALESCE(SUM(cost_micro_usd), 0) AS chi_phi')
                ->get()->map(fn ($d) => [
                    'kind' => (string) $d->kind, 'luot' => (int) $d->luot, 'nguoi' => (int) $d->nguoi, 'chi_phi_micro' => (int) $d->chi_phi,
                    'moi_nguoi_micro' => $chia((int) $d->chi_phi, (int) $d->nguoi),
                ])->values()->all();
            $t = $q()->selectRaw('COUNT(*) AS luot, COUNT(DISTINCT user_id) AS nguoi, COALESCE(SUM(cost_micro_usd), 0) AS chi_phi')->first();
            $tong = ['luot' => (int) ($t->luot ?? 0), 'nguoi' => (int) ($t->nguoi ?? 0), 'chi_phi_micro' => (int) ($t->chi_phi ?? 0)];

            $ra[] = ['thang' => $tu->format('m/Y'), 'dong' => $dong, 'tong' => $tong + ['moi_nguoi_micro' => $chia($tong['chi_phi_micro'], $tong['nguoi'])]];
        }

        return $ra;
    }

    public static function usd(int $micro): string
    {
        return number_format($micro / 1_000_000, 4, ',', '.');
    }

    /** @return array{luot: int, ok: int, cache: int, loi: int, chan: int, het_luot: int, token_vao: int, token_ra: int, chi_phi_micro: int, cho_tb: int|null, cho_max: int|null} */
    private static function trongKhoang(int $tu, int $den): array
    {
        $d = DB::table('ai_requests')->where('created_at', '>=', $tu)->where('created_at', '<', $den)->selectRaw(
            "COUNT(*) AS luot,
            SUM(CASE WHEN status = 'ok' THEN 1 ELSE 0 END) AS ok,
            SUM(CASE WHEN cache_hit = 1 THEN 1 ELSE 0 END) AS cache,
            SUM(CASE WHEN status = 'error' THEN 1 ELSE 0 END) AS loi,
            SUM(CASE WHEN status = 'blocked' THEN 1 ELSE 0 END) AS chan,
            SUM(CASE WHEN status = 'quota' THEN 1 ELSE 0 END) AS het_luot,
            COALESCE(SUM(input_tokens), 0) AS token_vao,
            COALESCE(SUM(output_tokens), 0) AS token_ra,
            COALESCE(SUM(cost_micro_usd), 0) AS chi_phi,
            AVG(CASE WHEN status = 'ok' AND cache_hit = 0 THEN latency_ms END) AS cho_tb,
            MAX(CASE WHEN status = 'ok' AND cache_hit = 0 THEN latency_ms END) AS cho_max"
        )->first();

        return [
            'luot' => (int) ($d->luot ?? 0),
            'ok' => (int) ($d->ok ?? 0),
            'cache' => (int) ($d->cache ?? 0),
            'loi' => (int) ($d->loi ?? 0),
            'chan' => (int) ($d->chan ?? 0),
            'het_luot' => (int) ($d->het_luot ?? 0),
            'token_vao' => (int) ($d->token_vao ?? 0),
            'token_ra' => (int) ($d->token_ra ?? 0),
            'chi_phi_micro' => (int) ($d->chi_phi ?? 0),
            'cho_tb' => isset($d->cho_tb) ? (int) round((float) $d->cho_tb) : null,
            'cho_max' => isset($d->cho_max) ? (int) $d->cho_max : null,
        ];
    }
}
