<?php

namespace App\Console\Commands;

use App\Support\AnhTu\KhoAnhTu;
use App\Support\NoiDung;
use Illuminate\Console\Command;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Sleep;
use RuntimeException;
use Throwable;

/**
 * Gắn ảnh chụp thật (Wikimedia, CC0 hoặc phạm vi công cộng) cho thẻ từ hệ thống, từ một file JSON đã duyệt
 * (docs/ke-hoach-anh-tu-vung.md). Mỗi mục: card_key, url (https hoặc đường dẫn tính từ gốc dự án), giay_phep; tuỳ chọn nguon
 * (wikimedia mặc định, pixabay, hay lernbuch: hình tự vẽ cho số, giờ, thứ, hướng, công cụ tools/anh-tu/ve_hinh.mjs), file_commons, tac_gia, trang, tam [x, y] (điểm giữ khi cắt khung 4:3, phần trăm). Thẻ đã có ảnh p-… thì bỏ qua, trừ --tai-lai.
 * Mục có thay_cho (trang gốc của ảnh cũ không hợp) thì thay đúng ảnh đó; thẻ đang dùng ảnh khác (người quản trị tự chọn, hay đã thay rồi) thì để yên. Một mục hỏng thì bỏ qua mục đó, làm tiếp. --thu: chỉ kiểm, không tải, không ghi.
 * Không hiện nguồn cho người học: nguồn, giấy phép, tác giả nằm ở media_assets.text_content và content_sources (wikimedia-commons, pixabay).
 */
class NapAnhTu extends Command
{
    protected $signature = 'app:nap-anh-tu {file=database/data/anh-tu.json : File JSON, tính từ gốc dự án}
        {--bo=vocab : Bộ thẻ (collection) của thẻ hệ thống}
        {--tai-lai : Thẻ đã có ảnh thì vẫn tải và thay}
        {--thu : Chỉ kiểm file và thẻ, không tải, không ghi}';

    protected $description = 'Gắn ảnh chụp thật cho thẻ từ từ file JSON đã duyệt';

    public const TEN_TRINH_GUI = 'Lernbuch/1.0 (+https://lernbuch.alwaysdata.net)';

    /** @var array{url?: string, noi_dung?: string} ảnh tải gần nhất */
    private array $vuaTai = [];

    public function handle(): int
    {
        $duong = (string) $this->argument('file');
        $duong = str_starts_with($duong, '/') ? $duong : base_path($duong);
        $ds = is_file($duong) ? json_decode((string) file_get_contents($duong), true) : null;

        if (! is_array($ds) || ! array_is_list($ds)) {
            $this->error("Không đọc được file hoặc file không phải một mảng JSON: {$duong}");

            return self::FAILURE;
        }

        $dem = ['gan' => 0, 'thay' => 0, 'co_roi' => 0, 'bo' => 0];
        $bang = [];
        $nguonId = $this->option('thu') ? array_fill_keys(array_keys(self::NGUON), null) : array_map(self::nguon(...), array_combine(array_keys(self::NGUON), array_keys(self::NGUON)));

        foreach ($ds as $i => $muc) {
            $khoa = is_array($muc) && is_string($muc['card_key'] ?? null) ? $muc['card_key'] : "#{$i}";
            $loi = self::kiem($muc);
            $the = $loi === null ? $this->the($khoa) : null;
            $loi ??= $the === null ? 'không có thẻ này' : null;

            if ($loi !== null) {
                $dem['bo']++;
                $bang[] = [$khoa, 'bỏ qua', $loi];

                continue;
            }

            $coAnh = str_starts_with((string) $the->image, KhoAnhTu::TIEN_TO);
            $thay = $coAnh && self::dangDungAnhCu((string) $the->image, $muc['thay_cho'] ?? null);

            if ($coAnh && ! $thay && ! $this->option('tai-lai')) {
                $dem['co_roi']++;
                $bang[] = [$khoa, 'đã có ảnh', (string) $the->image];

                continue;
            }

            if ($this->option('thu')) {
                $dem['thay'] += (int) $thay;
                $bang[] = [$khoa, $thay ? 'sẽ thay' : 'sẽ gắn', (string) $the->front];

                continue;
            }

            try {
                $nguon = $muc['nguon'] ?? 'wikimedia';
                $tam = is_array($muc['tam'] ?? null) ? array_values($muc['tam']) : [50, 50];
                $kq = KhoAnhTu::nhan($this->tai((string) $muc['url']), $nguonId[$nguon], self::ghiChu($muc, $nguon), $tam);
                $cu = (string) $the->image;
                DB::table('cards')->where('id', $the->id)->update(['image' => KhoAnhTu::TIEN_TO.$kq['ma'], 'image_quality' => 2, 'updated_at' => time()]);

                if ($cu !== '' && $cu !== KhoAnhTu::TIEN_TO.$kq['ma']) {
                    KhoAnhTu::donNeuThua($cu);
                }

                $dem['gan']++;
                $dem['thay'] += (int) $thay;
                $bang[] = [$khoa, $thay ? 'đã thay' : 'đã gắn', KhoAnhTu::TIEN_TO.$kq['ma']];
            } catch (Throwable $e) {
                $dem['bo']++;
                $bang[] = [$khoa, 'bỏ qua', $e->getMessage()];
            }
        }

        $this->table(['Thẻ', 'Kết quả', 'Ghi chú'], $bang);
        $this->info(sprintf('%s %d, đã có ảnh %d, bỏ qua %d%s. Kho ảnh thẻ dùng %.1f trên %d MB.', $this->option('thu') ? 'Sẽ gắn' : 'Gắn',
            $this->option('thu') ? count(array_filter($bang, fn ($d) => str_starts_with($d[1], 'sẽ '))) : $dem['gan'], $dem['co_roi'], $dem['bo'],
            $dem['thay'] > 0 ? ", trong đó thay ảnh cũ {$dem['thay']}" : '',
            KhoAnhTu::daDung() / 1048576, (int) config('anh_tu.tran_mb')));

        return self::SUCCESS;
    }

    /** Lý do bỏ qua một mục, null khi dùng được. */
    private static function kiem(mixed $m): ?string
    {
        if (! is_array($m)) {
            return 'không phải một đối tượng';
        }

        if (! is_string($m['card_key'] ?? null) || preg_match('/^[A-Za-z0-9._-]{1,64}$/', $m['card_key']) !== 1) {
            return 'thiếu hoặc sai card_key';
        }

        if (! is_string($m['url'] ?? null) || trim($m['url']) === '') {
            return 'thiếu url';
        }

        if (isset($m['nguon']) && ! (is_string($m['nguon']) && isset(self::NGUON[$m['nguon']]))) {
            return 'nguồn phải là wikimedia, pixabay hay lernbuch';
        }

        // Hình tự vẽ chỉ lấy từ kho mã nguồn và không mang giấy phép của ai khác
        if (($m['nguon'] ?? null) === 'lernbuch') {
            return ($m['giay_phep'] ?? null) === 'Lernbuch' && preg_match('#^database/data/anh-tu/ve-[a-z0-9-]+\.jpg$#', $m['url']) === 1
                ? null : 'hình tự vẽ phải là file database/data/anh-tu/ve-….jpg, giấy phép Lernbuch';
        }

        if (! KhoAnhTu::giayPhepDuoc(is_string($m['giay_phep'] ?? null) ? $m['giay_phep'] : null)) {
            return 'giấy phép không thuộc CC0, phạm vi công cộng hay Pixabay';
        }

        if (isset($m['thay_cho']) && (! is_string($m['thay_cho']) || preg_match('#^https://.#', $m['thay_cho']) !== 1)) {
            return 'thay_cho phải là trang gốc (https) của ảnh cũ';
        }

        return null;
    }

    /** Ảnh thẻ đang dùng có đúng là ảnh cũ cần thay không: trang gốc là phần cuối của ghi chú trong sổ file. */
    private static function dangDungAnhCu(string $image, ?string $trangCu): bool
    {
        if ($trangCu === null) {
            return false;
        }

        $ghiChu = DB::table('media_assets')->where('kind', 'image')->where('disk', KhoAnhTu::O)
            ->where('path', substr($image, strlen(KhoAnhTu::TIEN_TO)).'.jpg')->value('text_content');

        return is_string($ghiChu) && str_ends_with($ghiChu, ' | '.$trangCu);
    }

    private function the(string $khoa): ?\stdClass
    {
        return DB::table('cards')->where('lang', NoiDung::LANG)->where('collection', (string) $this->option('bo'))
            ->whereNull('owner_user_id')->whereNull('deleted_at')->where('card_key', $khoa)->first(['id', 'front', 'image']);
    }

    public const NGUON = [
        'wikimedia' => ['code' => 'wikimedia-commons', 'name' => 'Wikimedia Commons', 'license' => 'CC0 / phạm vi công cộng', 'url' => 'https://commons.wikimedia.org'],
        'pixabay' => ['code' => 'pixabay', 'name' => 'Pixabay', 'license' => 'Pixabay Content License', 'url' => 'https://pixabay.com'],
        'lernbuch' => ['code' => 'lernbuch-hinh', 'name' => 'Lernbuch', 'license' => 'Tự vẽ', 'url' => null],
    ];

    private static function nguon(string $loai): int
    {
        $n = self::NGUON[$loai];
        $id = DB::table('content_sources')->where('code', $n['code'])->value('id');

        return (int) ($id ?? DB::table('content_sources')->insertGetId([
            'code' => $n['code'], 'name' => $n['name'], 'license' => $n['license'], 'commercial_use' => 'allowed', 'url' => $n['url'],
            'notes' => 'Ảnh chụp cho thẻ từ, lệnh app:nap-anh-tu; từng ảnh ghi ở media_assets.text_content', 'created_at' => time(), 'updated_at' => time(),
        ]));
    }

    /** @param array<string, mixed> $m */
    private static function ghiChu(array $m, string $nguon): string
    {
        return implode(' | ', array_filter([
            self::NGUON[$nguon]['name'], $m['file_commons'] ?? null, $m['giay_phep'] ?? null, $m['tac_gia'] ?? null, $m['trang'] ?? null,
        ], fn ($x) => is_string($x) && trim($x) !== ''));
    }

    private function tai(string $url): string
    {
        if (preg_match('#^https?://#i', $url) === 1) {
            if (($this->vuaTai['url'] ?? null) === $url) {
                return $this->vuaTai['noi_dung']; // các thẻ cùng một từ xếp liền nhau và dùng chung ảnh: không tải lại
            }

            for ($lan = 1; ; $lan++) {
                // Wikimedia từ chối yêu cầu không ghi rõ tên trình gửi, và trả 429 khi tải dồn: nghỉ giữa hai lần tải, chờ theo Retry-After
                Sleep::for((int) config('anh_tu.nghi_ms'))->milliseconds();
                $tl = Http::withUserAgent(self::TEN_TRINH_GUI)->timeout(30)->retry(2, 500, fn ($e) => ! $e instanceof RequestException || $e->response->serverError(), throw: false)->get($url);

                if ($tl->status() !== 429 || $lan >= 4) {
                    break;
                }

                Sleep::for(max(5, min(120, (int) $tl->header('Retry-After'))))->seconds();
            }

            if (! $tl->successful()) {
                throw new RuntimeException("tải ảnh lỗi (HTTP {$tl->status()})");
            }

            return ($this->vuaTai = ['url' => $url, 'noi_dung' => $tl->body()])['noi_dung'];
        }

        $duong = base_path(ltrim($url, '/'));

        if (! is_file($duong)) {
            throw new RuntimeException("không có file {$url}");
        }

        return (string) file_get_contents($duong);
    }
}
