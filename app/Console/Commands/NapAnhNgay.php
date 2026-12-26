<?php

namespace App\Console\Commands;

use App\Models\DailyPhoto;
use App\Models\DailyPhotoWord;
use App\Support\AnhNgay\KhoAnhNgay;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Throwable;

/**
 * Nạp ảnh mỗi ngày kèm từ vựng từ một file JSON (giao diện L, đợt 3). Theo `code`: chưa có thì tạo, có rồi thì cập nhật chữ
 * và thay hết các từ (không tải lại ảnh, không đổi trạng thái, trừ --tai-lai). Một ảnh hỏng thì bỏ qua ảnh đó, làm tiếp.
 * Mục có `"status": "off"` là ảnh ngừng dùng (nguồn đã mất, không soát lại được): đã có trong kho thì tắt, chưa có thì không tạo.
 * Dạng file: docs/viec-giao-dien-l-dot-3.md mục 1.6; mẫu: tests/fixtures/anh-ngay/manifest-thu.json.
 */
class NapAnhNgay extends Command
{
    protected $signature = 'app:nap-anh-ngay {file=database/data/anh-ngay.json : File JSON, tính từ gốc dự án}
        {--bat : Ảnh mới đủ điều kiện thì bật luôn}
        {--tai-lai : Tải lại ảnh của ảnh đã có}
        {--thu : Chỉ kiểm file, không ghi, không tải}';

    protected $description = 'Nạp ảnh mỗi ngày kèm từ vựng từ file JSON';

    public function handle(): int
    {
        $duong = (string) $this->argument('file');
        $duong = str_starts_with($duong, '/') ? $duong : base_path($duong);
        $ds = is_file($duong) ? json_decode((string) file_get_contents($duong), true) : null;

        if (! is_array($ds) || ! array_is_list($ds)) {
            $this->error("Không đọc được file hoặc file không phải một mảng JSON: {$duong}");

            return self::FAILURE;
        }

        $dem = ['moi' => 0, 'sua' => 0, 'bo' => 0];
        $bang = [];

        foreach ($ds as $i => $muc) {
            $loi = self::kiem($muc);
            $ma = is_array($muc) && is_string($muc['code'] ?? null) ? $muc['code'] : "#{$i}";

            if ($loi !== null) {
                $dem['bo']++;
                $this->warn("Bỏ qua {$ma}: {$loi}");
                $bang[] = [$ma, 'bỏ qua', $loi];

                continue;
            }

            if (($muc['status'] ?? null) === 'off') {
                $bang[] = [$ma, $this->tat($ma), 'ảnh ngừng dùng'];

                continue;
            }

            if ($this->option('thu')) {
                $bang[] = [$ma, DailyPhoto::withTrashed()->where('code', $ma)->exists() ? 'sẽ cập nhật' : 'sẽ tạo', count($muc['words'] ?? []).' từ'];

                continue;
            }

            try {
                $ketQua = $this->napMot($muc);
                $dem[$ketQua]++;
                $bang[] = [$ma, $ketQua === 'moi' ? 'tạo mới' : 'cập nhật', ''];
            } catch (Throwable $e) {
                $dem['bo']++;
                $this->warn("Bỏ qua {$ma}: {$e->getMessage()}");
                $bang[] = [$ma, 'bỏ qua', $e->getMessage()];
            }
        }

        $this->table(['Mã', 'Kết quả', 'Ghi chú'], $bang);
        $this->info(sprintf('Tạo mới %d, cập nhật %d, bỏ qua %d. Kho ảnh dùng %.1f trên %d MB.', $dem['moi'], $dem['sua'], $dem['bo'], KhoAnhNgay::daDung() / 1048576, (int) config('anh_ngay.tran_mb')));

        return self::SUCCESS;
    }

    /** Ảnh ngừng dùng: đang bật hay còn là nháp thì tắt (lịch các ngày tới tự bốc ảnh khác); chữ, từ và file giữ nguyên. Trả kết quả để in. */
    private function tat(string $ma): string
    {
        $anh = DailyPhoto::query()->where('code', $ma)->first();

        if ($anh === null || $anh->status === 'off') {
            return 'không đổi';
        }

        if ($this->option('thu')) {
            return 'sẽ tắt';
        }

        $anh->update(['status' => 'off']);

        return 'đã tắt';
    }

    /** Lý do bỏ qua một mục, null khi đủ trường. */
    public const TEN_TRINH_GUI = 'Lernbuch/1.0 (+https://lernbuch.alwaysdata.net)';

    private static function kiem(mixed $m): ?string
    {
        if (! is_array($m)) {
            return 'không phải một đối tượng';
        }

        if (! is_string($m['code'] ?? null) || preg_match('/^[a-z0-9-]{3,40}$/', $m['code']) !== 1) {
            return 'thiếu hoặc sai code';
        }

        foreach (['title_vi', 'url'] as $k) {
            if (! is_string($m[$k] ?? null) || trim($m[$k]) === '') {
                return "thiếu {$k}";
            }
        }

        $tu = $m['words'] ?? [];

        if (! is_array($tu) || count($tu) > (int) config('anh_ngay.tu_toi_da')) {
            return 'quá '.config('anh_ngay.tu_toi_da').' từ';
        }

        foreach ($tu as $w) {
            if (! is_array($w) || ! filled($w['front'] ?? null) || ! filled($w['vi'] ?? null)) {
                return 'từ thiếu front hoặc vi';
            }
        }

        return null;
    }

    /** @param array<string, mixed> $m */
    private function napMot(array $m): string
    {
        $anh = DailyPhoto::query()->where('code', $m['code'])->first();
        $moi = $anh === null;
        $taiAnh = $moi || $this->option('tai-lai');
        $noiDung = $taiAnh ? self::tai((string) $m['url']) : null;
        $focus = is_array($m['focus'] ?? null) ? array_values($m['focus']) : [50, 50];

        return DB::transaction(function () use ($anh, $moi, $m, $noiDung, $focus): string {
            $anh ??= new DailyPhoto(['code' => $m['code'], 'status' => 'draft']);
            $anh->fill([
                'title_vi' => $m['title_vi'],
                'title_en' => $m['title_en'] ?? null,
                'place' => $m['place'] ?? null,
                'alt_vi' => $m['alt_vi'] ?? null,
                'alt_en' => $m['alt_en'] ?? null,
                'source_note' => $m['source_note'] ?? null,
                'focus_x' => self::phanTram($focus[0] ?? 50),
                'focus_y' => self::phanTram($focus[1] ?? 50),
            ])->save();

            if ($noiDung !== null) {
                KhoAnhNgay::nhan($anh, $noiDung);
            }

            DailyPhotoWord::query()->where('photo_id', $anh->id)->delete();
            $tu = array_values((array) ($m['words'] ?? []));
            $chinh = collect($tu)->search(fn ($w) => ! empty($w['main']));

            foreach ($tu as $i => $w) {
                DailyPhotoWord::query()->create([
                    'photo_id' => $anh->id, 'sort' => $i, 'front' => trim((string) $w['front']), 'meaning_vi' => trim((string) $w['vi']),
                    'meaning_en' => filled($w['en'] ?? null) ? trim((string) $w['en']) : null,
                    'x' => self::phanTram($w['x'] ?? 50), 'y' => self::phanTram($w['y'] ?? 50), 'is_main' => $i === $chinh,
                ]);
            }

            $anh->refresh();

            if ($moi && $this->option('bat') && self::duDieuKien($anh, count($tu))) {
                $anh->update(['status' => 'active']);
            }

            return $moi ? 'moi' : 'sua';
        });
    }

    /** Ảnh bật được: rộng từ rong_toi_thieu, có mô tả, có ít nhất một từ. */
    public static function duDieuKien(DailyPhoto $anh, int $soTu): bool
    {
        return filled($anh->file) && (int) $anh->width >= (int) config('anh_ngay.rong_toi_thieu') && filled($anh->alt_vi) && $soTu > 0;
    }

    private static function phanTram(mixed $v): int
    {
        return max(0, min(100, (int) round((float) $v)));
    }

    private static function tai(string $url): string
    {
        if (preg_match('#^https?://#i', $url) === 1) {
            // Wikimedia từ chối yêu cầu không ghi rõ tên trình gửi (việc 3b: ảnh lấy từ Wikimedia Commons)
            $tl = Http::withUserAgent(self::TEN_TRINH_GUI)->timeout(30)->retry(2, 500, throw: false)->get($url);

            if (! $tl->successful()) {
                throw new RuntimeException("tải ảnh lỗi (HTTP {$tl->status()})");
            }

            return $tl->body();
        }

        $duong = base_path(ltrim($url, '/'));

        if (! is_file($duong)) {
            throw new RuntimeException("không có file {$url}");
        }

        return (string) file_get_contents($duong);
    }
}
