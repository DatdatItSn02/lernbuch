<?php

namespace App\Support\Nghe\PhuDe;

use RuntimeException;

/**
 * Nguồn phụ đề giả cho test tự động, test trình duyệt và máy dev: trả theo kịch bản xếp hàng, hết hàng thì trả tám mảnh mẫu
 * (chữ tự soạn, docs/viec-g5-tuan-4.md mục 1.9). Mã video bắt đầu bằng "nosub" (như MA_KHONG_CO) luôn là video không có phụ đề.
 * Đăng ký là singleton.
 * Không bao giờ chạy ở production.
 */
final class NguonPhuDeGia implements NguonPhuDe
{
    public const MA_KHONG_CO = 'nosub000000';

    public const MAU = [
        [0, 3200, 'Hallo und herzlich willkommen'],
        [1800, 5200, 'zu unserem Podcast. Heute'],
        [3600, 7400, 'sprechen wir über das Frühstück.'],
        [6000, 9800, '>> Was isst du am Morgen?'],
        [8200, 12000, '>> Ich esse meistens Brot mit'],
        [10400, 14000, 'Käse und trinke einen Kaffee.'],
        [12600, 16000, '>> Das klingt wirklich gut. Ich trinke'],
        [14400, 18000, 'lieber Tee mit Zitrone.'],
    ];

    /** @var list<KetQuaPhuDe> */
    private array $hang = [];

    /** @var list<array{video: string, lang: string}> */
    public array $daNhan = [];

    public function kich(KetQuaPhuDe ...$kq): self
    {
        array_push($this->hang, ...$kq);

        return $this;
    }

    public function soLanGoi(): int
    {
        return count($this->daNhan);
    }

    public function lay(string $videoId, string $ngonNgu): KetQuaPhuDe
    {
        if (app()->isProduction()) {
            throw new RuntimeException('Nguồn phụ đề giả không chạy ở production');
        }

        $this->daNhan[] = ['video' => $videoId, 'lang' => $ngonNgu];

        if (str_starts_with($videoId, 'nosub')) {
            return KetQuaPhuDe::loi('none', 1);
        }

        return array_shift($this->hang) ?? self::mau();
    }

    public static function mau(): KetQuaPhuDe
    {
        return KetQuaPhuDe::ok('de', array_map(fn (array $m) => ['start_ms' => $m[0], 'end_ms' => $m[1], 'text' => $m[2]], self::MAU));
    }
}
