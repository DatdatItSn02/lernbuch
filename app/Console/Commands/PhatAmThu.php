<?php

namespace App\Console\Commands;

use App\Support\PhatAm\BoChamAzure;
use Illuminate\Console\Command;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Sleep;

/**
 * Thử Azure chấm phát âm thật (workflow phat-am-thu): đọc danh-sach.json ở --vao ([{id, file, cau_mau, mong_doi}]), gọi thẳng
 * Azure từng file (không qua cổng, không ghi database), nghỉ 1 giây giữa hai lượt. Ghi ket-qua.md (bảng và bốn kết luận
 * có/không) và ket-qua.json (nguyên văn câu trả lời). Mã 0 khi mọi lượt nhận HTTP 200, 1 nếu có lượt hỏng, 2 khi thiếu khoá
 * hoặc chạy ở production. Không bao giờ in khoá.
 */
class PhatAmThu extends Command
{
    protected $signature = 'app:phat-am-thu {--vao= : thư mục có danh-sach.json và các file WAV} {--ra= : thư mục ghi kết quả} {--nhan-chu : cổng G5: thêm hai lượt Azure nhận chữ (dung-cau, dai) như bài nói}';

    protected $description = 'Thử Azure chấm phát âm thật với 8 file WAV, ghi kết quả để đọc';

    public const CHO_GIAY = 30;

    public const KET_LUAN = [
        'am' => 'Azure trả điểm từng âm cho tiếng Đức',
        'sai' => 'Từ đọc sai bị đánh dấu',
        'bo' => 'Từ bỏ sót bị đánh dấu',
        'khong_mau' => 'Chấm được khi không có câu mẫu',
        'nhan_chu' => 'Azure nhận chữ tiếng Đức khi không có câu mẫu',
    ];

    /** Mẫu dùng cho lượt nhận chữ (--nhan-chu): chữ đã đọc chính là câu mẫu của chúng. */
    public const MAU_NHAN_CHU = ['dung-cau', 'dai'];

    /** Tỉ lệ từ của câu mẫu có trong chữ Azure nhận được, tối thiểu để tính là nhận đúng. */
    public const KHOP_TOI_THIEU = 0.7;

    public function handle(): int
    {
        if (app()->isProduction()) {
            $this->line('✘ Không chạy app:phat-am-thu ở production');

            return 2;
        }

        // Lệnh chạy trên CI không có database: dấu lỗi cấu hình của BoChamAzure ghi vào cache trong bộ nhớ
        config(['cache.default' => 'array']);

        $khoa = trim((string) config('ai.azure.khoa'));
        $diaChi = BoChamAzure::diaChi((string) config('ai.azure.vung'), (string) config('ai.azure.goc'));

        if ($khoa === '' || $diaChi === '') {
            $this->line('✘ Chưa có AZURE_SPEECH_KEY');

            return 2;
        }

        $vao = rtrim((string) $this->option('vao'), '/');
        $ds = is_file($vao.'/danh-sach.json') ? json_decode((string) file_get_contents($vao.'/danh-sach.json'), true) : null;

        if (! is_array($ds) || $ds === []) {
            $this->line('✘ Không đọc được danh-sach.json ở --vao');

            return 2;
        }

        $ra = (string) ($this->option('ra') ?: storage_path('app/phat-am-thu'));
        File::ensureDirectoryExists($ra);
        $kq = [];

        foreach (array_values($ds) as $i => $mau) {
            if ($i > 0) {
                Sleep::for(1)->second();
            }

            $dong = $this->mot($khoa, $diaChi, $vao, is_array($mau) ? $mau : []);
            $kq[] = $dong;
            $this->line(sprintf('%s %s · HTTP %s · %s', $dong['http'] === 200 ? '·' : '!', $dong['id'], $dong['http'] ?? '—', $dong['trang_thai'] ?? '—'));
        }

        $ketLuan = self::ketLuan($kq);
        $nhanChu = [];

        if ($this->option('nhan-chu')) {
            $azure = new BoChamAzure($khoa, $diaChi, self::CHO_GIAY);

            foreach ($ds as $mau) {
                if (! is_array($mau) || ! in_array($mau['id'] ?? null, self::MAU_NHAN_CHU, true)) {
                    continue;
                }

                $file = $vao.'/'.basename((string) ($mau['file'] ?? ''));
                $wav = is_file($file) ? (string) file_get_contents($file) : '';
                Sleep::for(1)->second();
                $tl = $wav === '' ? null : $azure->nhanChu($wav);
                $nhanChu[] = $dong = [
                    'id' => (string) $mau['id'], 'cau_mau' => (string) ($mau['cau_mau'] ?? ''), 'giay' => round(max(0, strlen($wav) - 44) / 32000, 1),
                    'trang_thai' => $tl?->trangThai, 'ly_do' => $tl->lyDo ?? ($wav === '' ? 'không có file' : null), 'chu' => $tl->chu ?? '',
                    'khop' => self::khop((string) ($mau['cau_mau'] ?? ''), $tl->chu ?? ''),
                ];
                $this->line(sprintf('%s nhận chữ %s · %s · khớp %d%%', $dong['trang_thai'] === 'ok' ? '·' : '!', $dong['id'], $dong['trang_thai'] ?? '—', (int) round($dong['khop'] * 100)));
            }

            $ketLuan['nhan_chu'] = self::ketLuanNhanChu($nhanChu);
        }

        File::put($ra.'/ket-qua.json', (string) json_encode(['luc' => now()->toIso8601String(), 'ket_luan' => $ketLuan, 'mau' => $kq, 'nhan_chu' => $nhanChu,
            'giay_nhan_chu' => round(array_sum(array_column($nhanChu, 'giay')), 1)], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
        File::put($ra.'/ket-qua.md', self::baoCao($kq, $ketLuan));

        foreach ($ketLuan as $k => $co) {
            $this->line(self::KET_LUAN[$k].': '.($co ? 'có' : 'không'));
        }

        $hong = count(array_filter($kq, fn ($d) => $d['http'] !== 200)) + count(array_filter($nhanChu, fn ($d) => in_array($d['trang_thai'], [null, 'error'], true)));
        $this->line('KẾT QUẢ: '.($hong === 0 ? 'mọi lượt nhận HTTP 200' : $hong.' lượt hỏng'));

        return $hong === 0 ? 0 : 1;
    }

    /**
     * @param  array<mixed>  $mau
     * @return array<string, mixed>
     */
    private function mot(string $khoa, string $diaChi, string $vao, array $mau): array
    {
        $ra = ['id' => (string) ($mau['id'] ?? '?'), 'cau_mau' => (string) ($mau['cau_mau'] ?? ''), 'mong_doi' => (string) ($mau['mong_doi'] ?? ''),
            'http' => null, 'trang_thai' => null, 'diem' => null, 'tu' => [], 'co_am' => false, 'ms' => null, 'loi' => null, 'tra_loi' => null];
        $file = $vao.'/'.basename((string) ($mau['file'] ?? ''));

        if (! is_file($file)) {
            return ['loi' => 'Không có file '.basename($file)] + $ra;
        }

        $bd = hrtime(true);

        try {
            $r = Http::withHeaders([
                'Ocp-Apim-Subscription-Key' => $khoa,
                'Accept' => 'application/json',
                'Pronunciation-Assessment' => BoChamAzure::dauChamPhatAm($ra['cau_mau']),
            ])->connectTimeout(5)->timeout(self::CHO_GIAY)
                ->withBody((string) file_get_contents($file), 'audio/wav; codecs=audio/pcm; samplerate=16000')
                ->post($diaChi.'?language='.BoChamAzure::NGON_NGU.'&format=detailed');
        } catch (ConnectionException $e) {
            return ['loi' => 'Không kết nối được: '.$e->getMessage(), 'ms' => (int) ((hrtime(true) - $bd) / 1_000_000)] + $ra;
        }

        $ra['ms'] = (int) ((hrtime(true) - $bd) / 1_000_000);
        $ra['http'] = $r->status();
        $j = $r->json();

        if (! is_array($j)) {
            $ra['loi'] = mb_substr($r->body(), 0, 300);

            return $ra;
        }

        $ra['tra_loi'] = $j;
        $ra['trang_thai'] = is_string($j['RecognitionStatus'] ?? null) ? $j['RecognitionStatus'] : null;
        $nb = data_get($j, 'NBest.0');

        if (is_array($nb)) {
            // Có bản trả điểm phẳng ở NBest, có bản lồng trong PronunciationAssessment: đọc cả hai để biết Azure trả dạng nào
            $d = fn (string $ten) => $nb[$ten] ?? data_get($nb, 'PronunciationAssessment.'.$ten);
            $ra['diem'] = ['tong' => $d('PronScore'), 'chinh_xac' => $d('AccuracyScore'), 'troi_chay' => $d('FluencyScore'), 'day_du' => $d('CompletenessScore')];

            foreach (is_array($nb['Words'] ?? null) ? $nb['Words'] : [] as $w) {
                if (! is_array($w)) {
                    continue;
                }

                $loi = $w['ErrorType'] ?? data_get($w, 'PronunciationAssessment.ErrorType');
                $ra['tu'][] = ['tu' => (string) ($w['Word'] ?? ''), 'loi' => is_string($loi) ? $loi : null];

                foreach (is_array($w['Phonemes'] ?? null) ? $w['Phonemes'] : [] as $p) {
                    if (is_array($p) && is_numeric($p['AccuracyScore'] ?? data_get($p, 'PronunciationAssessment.AccuracyScore'))) {
                        $ra['co_am'] = true;
                    }
                }
            }
        }

        return $ra;
    }

    /**
     * Bốn câu trả lời có/không, theo đúng mẫu: sai-tu có từ Mispronunciation, bo-tu có từ Omission, khong-mau chấm ra điểm.
     *
     * @param  list<array<string, mixed>>  $kq
     * @return array<string, bool>
     */
    public static function ketLuan(array $kq): array
    {
        $theo = array_column($kq, null, 'id');
        $coLoi = fn (string $id, string $loi) => in_array($loi, array_column($theo[$id]['tu'] ?? [], 'loi'), true);
        $km = $theo['khong-mau'] ?? [];

        return [
            'am' => in_array(true, array_column($kq, 'co_am'), true),
            'sai' => $coLoi('sai-tu', 'Mispronunciation'),
            'bo' => $coLoi('bo-tu', 'Omission'),
            'khong_mau' => ($km['http'] ?? null) === 200 && ($km['trang_thai'] ?? null) === 'Success' && is_numeric($km['diem']['tong'] ?? $km['diem']['chinh_xac'] ?? null),
        ];
    }

    /** Tỉ lệ từ của câu mẫu có trong chữ nhận được (không phân biệt hoa thường, bỏ dấu câu, mỗi từ dùng một lần). */
    public static function khop(string $mau, string $chu): float
    {
        $tu = fn (string $x) => preg_split('/\s+/u', trim((string) preg_replace('/[^\p{L}\p{N}\s]+/u', ' ', mb_strtolower($x))), -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $can = $tu($mau);

        if ($can === []) {
            return 0.0;
        }

        $co = array_count_values($tu($chu));
        $trung = 0;

        foreach ($can as $t) {
            if (($co[$t] ?? 0) > 0) {
                $co[$t]--;
                $trung++;
            }
        }

        return $trung / count($can);
    }

    /** @param list<array<string, mixed>> $nhanChu */
    public static function ketLuanNhanChu(array $nhanChu): bool
    {
        return $nhanChu !== [] && array_filter($nhanChu, fn ($d) => $d['trang_thai'] !== 'ok' || $d['khop'] < self::KHOP_TOI_THIEU) === [];
    }

    /**
     * @param  list<array<string, mixed>>  $kq
     * @param  array<string, bool>  $ketLuan
     */
    public static function baoCao(array $kq, array $ketLuan): string
    {
        $md = "# Thử Azure chấm phát âm\n\nLúc: ".now()->toIso8601String()."\n\n"
            ."| id | HTTP | RecognitionStatus | Tổng | Chính xác | Trôi chảy | Đầy đủ | Lỗi từng từ | Có điểm âm | Chờ (ms) | Mong đợi |\n"
            ."| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |\n";
        $o = fn (mixed $v) => $v === null || $v === '' ? '—' : str_replace('|', '\|', (string) $v);

        foreach ($kq as $d) {
            $loi = implode(', ', array_map(fn ($t) => $t['tu'].': '.($t['loi'] ?? '?'), array_filter($d['tu'], fn ($t) => ($t['loi'] ?? 'None') !== 'None')));
            $md .= '| '.implode(' | ', [
                $o($d['id']), $o($d['http']), $o($d['trang_thai'] ?? $d['loi']),
                $o($d['diem']['tong'] ?? null), $o($d['diem']['chinh_xac'] ?? null), $o($d['diem']['troi_chay'] ?? null), $o($d['diem']['day_du'] ?? null),
                $o($loi), $d['co_am'] ? 'có' : 'không', $o($d['ms']), $o($d['mong_doi']),
            ])." |\n";
        }

        $md .= "\n## Kết luận\n\n";

        foreach ($ketLuan as $k => $co) {
            $md .= '- '.self::KET_LUAN[$k].': **'.($co ? 'có' : 'không')."**\n";
        }

        return $md."\nNguyên văn câu trả lời ở ket-qua.json.\n";
    }
}
