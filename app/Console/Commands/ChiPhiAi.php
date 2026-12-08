<?php

namespace App\Console\Commands;

use App\Support\Ai\CaiDatAi;
use App\Support\Ai\TranAi;
use App\Support\Nghe\PhuDe\TaiPhuDe;
use App\Support\QuanTri\ThongKeAi;
use Carbon\CarbonImmutable;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Chi phí AI cho báo cáo cổng G5 (docs/viec-cong-g5.md 1.4): theo tháng và chức năng từ nhật ký AI; giây Azure và lượt Supadata
 * mỗi tháng; phân vị chi phí theo người; và chi phí một người một tháng tính từ hạn mức của gói và chi phí một lượt (đo bằng
 * app:ai-thu, file truyền ở --don-gia; thiếu thì lấy trung bình trong nhật ký AI). Chỉ in số tổng: không người, không đoạn trích.
 */
class ChiPhiAi extends Command
{
    protected $signature = 'app:chi-phi-ai
        {--thang=3 : số tháng gần nhất}
        {--don-gia= : ket-qua.json của app:ai-thu (nhiều file cách nhau bởi dấu phẩy)}
        {--json : in JSON}';

    protected $description = 'Chi phí AI theo tháng, theo chức năng và theo hạn mức của gói (chỉ số tổng)';

    /** Gói được tính bảng theo hạn mức. */
    public const GOI = ['free', 'premium_1m'];

    /** Quyền lợi AI → loại lượt AI dùng để lấy đơn giá; ai_daily gồm nhiều loại, lấy trung bình bằng nhau. */
    public const QUYEN_LOI = [
        'ai_daily' => ['translate', 'lookup', 'grammar', 'chat', 'word', 'ask'],
        'writing_daily' => ['write'],
        'speaking_daily' => ['speak'],
        'transcribe_daily' => ['transcribe'],
        'pron_daily' => [],
    ];

    /** Ba mức dùng trong 30 ngày: số ngày học, phần hạn mức mỗi ngày. */
    public const MUC = ['tran' => [30, 1.0], 'deu' => [20, 0.3], 'nhe' => [8, 0.1]];

    /** Chép lời thoại: chi phí một phút video (micro USD), đo 05/12/2026 ở docs/do-loi-thoai.md; dùng khi nhật ký chưa có lượt transcribe. */
    public const CHEP_MOI_PHUT_MICRO = 2100;

    /** Giây Azure: bài nói 30 giây gửi hai lần (nhận chữ, chấm phát âm); một lượt chấm phát âm một câu khoảng 5 giây. */
    public const GIAY_BAI_NOI = 60;

    public const GIAY_PHAT_AM = 5;

    public const IT_NGUOI = 5;

    public function handle(): int
    {
        $soThang = max(1, min(12, (int) $this->option('thang')));
        $donGia = self::donGia(self::docFileDonGia((string) $this->option('don-gia')));
        $ra = [
            'luc' => now()->toIso8601String(),
            'thang' => ThongKeAi::theoThang($soThang),
            'azure_supadata' => self::azureSupadata($soThang),
            'phan_vi' => self::phanVi(),
            'don_gia' => $donGia,
            'theo_han_muc' => self::theoHanMuc($donGia['micro'], (int) CaiDatAi::tatCa()['transcribe_max_minutes']),
            'gia_dinh' => [
                'Chưa có người học thật thì bảng theo hạn mức tính từ chi phí đo trên mẫu (app:ai-thu) và hạn mức của gói.',
                'Lượt AI mỗi ngày (ai_daily) lấy chi phí trung bình bằng nhau của translate, lookup, grammar, chat, word, ask.',
                'Mỗi lượt chép lời thoại là '.(int) CaiDatAi::tatCa()['transcribe_max_minutes'].' phút video (trần hiện tại).',
                'Mức Trần: 30 ngày dùng hết hạn mức; Đều: 20 ngày, mỗi ngày 30% hạn mức; Nhẹ: 8 ngày, mỗi ngày 10% (ít nhất 1 lượt).',
                'Giây Azure: bài nói '.self::GIAY_BAI_NOI.' giây một lượt (nhận chữ và chấm phát âm), chấm phát âm '.self::GIAY_PHAT_AM.' giây một lượt.',
            ],
        ];

        if ((bool) $this->option('json')) {
            $this->line((string) json_encode($ra, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));

            return self::SUCCESS;
        }

        $usd = fn (?int $m) => $m === null ? 'chưa có số' : number_format($m / 1_000_000, 4, ',', '.');

        foreach ($ra['thang'] as $t) {
            $this->line("Tháng {$t['thang']}: {$t['tong']['luot']} lượt, {$t['tong']['nguoi']} người, {$usd($t['tong']['chi_phi_micro'])} USD");
        }

        foreach ($ra['azure_supadata'] as $a) {
            $this->line("Tháng {$a['thang']}: Azure {$a['azure_giay']} giây, Supadata {$a['supadata_luot']} lượt");
        }

        $this->line($ra['phan_vi']['ghi'] ?? ('Theo người tháng này: trung vị '.$usd($ra['phan_vi']['trung_vi_micro']).', p90 '.$usd($ra['phan_vi']['p90_micro']).', lớn nhất '.$usd($ra['phan_vi']['lon_nhat_micro']).' USD'));

        foreach ($ra['theo_han_muc'] as $goi => $cacMuc) {
            foreach ($cacMuc as $muc => $v) {
                $this->line("{$goi} · {$muc}: ".$usd($v['micro']).' USD mỗi tháng'.($v['thieu'] !== [] ? ' (thiếu đơn giá: '.implode(', ', $v['thieu']).')' : '')
                    .($v['khong_gioi_han'] !== [] ? ' (không giới hạn, không tính: '.implode(', ', $v['khong_gioi_han']).')' : '')." · Azure {$v['azure_giay']} giây");
            }
        }

        return self::SUCCESS;
    }

    /**
     * Đơn giá mỗi lượt (micro USD) của các loại trong file ket-qua.json của app:ai-thu (trung vị). File hỏng hay thiếu thì bỏ qua.
     *
     * @return array<string, int>
     */
    public static function docFileDonGia(string $ds): array
    {
        $ra = [];

        foreach (array_filter(array_map('trim', explode(',', $ds))) as $duong) {
            $j = is_file($duong) ? json_decode((string) file_get_contents($duong), true) : null;
            $chiPhi = is_array($j) && is_array($j['tong']['chi_phi'] ?? null) ? $j['tong']['chi_phi'] : [];

            foreach ($chiPhi as $loai => $c) {
                if (is_array($c) && is_numeric($c['trung_vi_micro'] ?? null)) {
                    $ra[(string) $loai] = (int) $c['trung_vi_micro'];
                }
            }
        }

        return $ra;
    }

    /**
     * Đơn giá của từng quyền lợi AI: từ file (đo trên mẫu), thiếu thì trung bình lượt thật trong nhật ký, transcribe thì theo số đo 05/12.
     *
     * @param  array<string, int>  $tuFile
     * @return array{micro: array<string, int|null>, nguon: array<string, string>}
     */
    public static function donGia(array $tuFile): array
    {
        $nhatKy = DB::table('ai_requests')->where('status', 'ok')->where('cache_hit', 0)->where('cost_micro_usd', '>', 0)
            ->groupBy('kind')->selectRaw('kind, AVG(cost_micro_usd) AS tb')->pluck('tb', 'kind')->map(fn ($v) => (int) round((float) $v))->all();
        $micro = [];
        $nguon = [];

        foreach (self::QUYEN_LOI as $ma => $cacLoai) {
            if ($cacLoai === []) {
                continue;
            }

            $gia = [];
            $tu = [];

            foreach ($cacLoai as $loai) {
                if (isset($tuFile[$loai])) {
                    $gia[] = $tuFile[$loai];
                    $tu['mẫu ai-thu'] = true;
                } elseif (isset($nhatKy[$loai])) {
                    $gia[] = $nhatKy[$loai];
                    $tu['nhật ký AI'] = true;
                }
            }

            if ($ma === 'transcribe_daily' && $gia === []) {
                $gia[] = -1;
                $tu['đo 05/12, docs/do-loi-thoai.md'] = true;
            }

            $micro[$ma] = $gia === [] ? null : (int) round(array_sum($gia) / count($gia));
            $nguon[$ma] = $tu === [] ? 'chưa có số' : implode(', ', array_keys($tu));
        }

        return ['micro' => $micro, 'nguon' => $nguon];
    }

    /**
     * Chi phí một người một tháng cho từng gói và ba mức dùng.
     *
     * @param  array<string, int|null>  $donGia  micro USD mỗi lượt; transcribe_daily = -1 là dùng CHEP_MOI_PHUT_MICRO × số phút
     * @param  list<string>  $cacGoi
     * @return array<string, array<string, array{micro: int, azure_giay: int, luot: array<string, int>, thieu: list<string>, khong_gioi_han: list<string>}>>
     */
    public static function theoHanMuc(array $donGia, int $phutChep, array $cacGoi = self::GOI): array
    {
        $ra = [];

        foreach ($cacGoi as $maGoi) {
            $id = DB::table('plans')->where('code', $maGoi)->value('id');

            if ($id === null) {
                continue;
            }

            $han = DB::table('plan_entitlements')->where('plan_id', $id)->whereIn('entitlement_code', array_keys(self::QUYEN_LOI))
                ->pluck('value', 'entitlement_code')->map(fn ($v) => (int) json_decode((string) $v, true))->all();

            foreach (self::MUC as $muc => [$ngay, $phan]) {
                $v = ['micro' => 0, 'azure_giay' => 0, 'luot' => [], 'thieu' => [], 'khong_gioi_han' => []];

                foreach (array_keys(self::QUYEN_LOI) as $ma) {
                    $moiNgay = (int) ($han[$ma] ?? 0);

                    if ($moiNgay < 0) {
                        $v['khong_gioi_han'][] = $ma;

                        continue;
                    }

                    $luot = $moiNgay === 0 ? 0 : $ngay * ($phan >= 1.0 ? $moiNgay : max(1, (int) ceil($moiNgay * $phan)));
                    $v['luot'][$ma] = $luot;

                    if ($ma === 'pron_daily') {
                        $v['azure_giay'] += $luot * self::GIAY_PHAT_AM;

                        continue;
                    }

                    if ($ma === 'speaking_daily') {
                        $v['azure_giay'] += $luot * self::GIAY_BAI_NOI;
                    }

                    $gia = $donGia[$ma] ?? null;

                    if ($gia === null) {
                        if ($luot > 0) {
                            $v['thieu'][] = $ma;
                        }

                        continue;
                    }

                    $v['micro'] += $luot * ($gia === -1 ? self::CHEP_MOI_PHUT_MICRO * $phutChep : $gia);
                }

                $ra[$maGoi][$muc] = $v;
            }
        }

        return $ra;
    }

    /** @return list<array{thang: string, azure_giay: int, supadata_luot: int}> giây Azure (giờ UTC như HanMucPhatAm) và lượt Supadata mỗi tháng */
    public static function azureSupadata(int $soThang): array
    {
        $dau = CarbonImmutable::now('UTC')->startOfMonth();
        $ra = [];

        for ($i = 0; $i < $soThang; $i++) {
            $tu = $dau->subMonthsNoOverflow($i)->getTimestamp();
            $den = $dau->subMonthsNoOverflow($i)->addMonthNoOverflow()->getTimestamp();
            $ms = (int) DB::table('pronunciation_attempts')->where('provider', 'azure')->where('created_at', '>=', $tu)->where('created_at', '<', $den)->sum('audio_ms')
                + (int) DB::table('speaking_attempts')->where('created_at', '>=', $tu)->where('created_at', '<', $den)->sum('azure_ms');
            $ra[] = [
                'thang' => $dau->subMonthsNoOverflow($i)->format('m/Y'),
                'azure_giay' => (int) ceil($ms / 1000),
                'supadata_luot' => (int) DB::table('video_subtitles')->where('provider', TaiPhuDe::NHA)->where('created_at', '>=', $tu)->where('created_at', '<', $den)->sum('credits'),
            ];
        }

        return $ra;
    }

    /** @return array{so_nguoi: int, trung_vi_micro?: int, p90_micro?: int, lon_nhat_micro?: int, ghi?: string} chi phí theo người từ đầu tháng (không in người nào) */
    public static function phanVi(): array
    {
        $tu = CarbonImmutable::now(TranAi::MUI_GIO_NGAY)->startOfMonth()->getTimestamp();
        $tien = DB::table('ai_requests')->whereNotNull('user_id')->where('created_at', '>=', $tu)->where('cache_hit', 0)
            ->groupBy('user_id')->selectRaw('SUM(cost_micro_usd) AS t')->pluck('t')->map(fn ($v) => (int) $v)->sort()->values()->all();
        $n = count($tien);

        if ($n < self::IT_NGUOI) {
            return ['so_nguoi' => $n, 'ghi' => 'Ít hơn '.self::IT_NGUOI.' người dùng AI tháng này, không in phân vị.'];
        }

        $vi = fn (float $p) => $tien[(int) min($n - 1, max(0, (int) ceil($p * $n) - 1))];

        return ['so_nguoi' => $n, 'trung_vi_micro' => $vi(0.5), 'p90_micro' => $vi(0.9), 'lon_nhat_micro' => $tien[$n - 1]];
    }
}
