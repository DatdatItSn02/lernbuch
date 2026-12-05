<?php

namespace App\Support\PhatAm;

use RuntimeException;

/**
 * Bộ chấm giả cho test tự động, test trình duyệt và máy dev: trả theo kịch bản xếp hàng, hết hàng thì trả mẫu (90 điểm, mọi
 * từ đúng). Đăng ký là singleton: lấy bằng app(BoChamGia::class). Không bao giờ chạy ở production.
 */
final class BoChamGia implements BoCham
{
    /** @var list<KetQuaCham> */
    private array $hang = [];

    /** @var list<array{wav: string, cauMau: string}> */
    public array $daNhan = [];

    /** @var list<KetQuaNhanChu> */
    private array $hangNhan = [];

    /** G5 tuần 7: câu nhận chữ mặc định (dưới 4 giây), thêm câu thứ hai khi file từ 4 giây. */
    public const CHU_NGAN = 'Ich heiße Anna und ich komme aus Vietnam.';

    public const CHU_THEM = ' Ich lerne Deutsch, weil ich in Deutschland arbeiten möchte.';

    /** @param list<KetQuaNhanChu> $kichBan */
    public function kichNhan(array $kichBan): self
    {
        array_push($this->hangNhan, ...$kichBan);

        return $this;
    }

    public function nhanChu(string $wav): KetQuaNhanChu
    {
        if (app()->isProduction()) {
            throw new RuntimeException('Bộ chấm giả không chạy ở production');
        }

        $this->daNhan[] = ['wav' => $wav, 'cauMau' => ''];

        return array_shift($this->hangNhan)
            ?? KetQuaNhanChu::co(self::CHU_NGAN.(strlen($wav) >= 4 * Wav::BYTE_MOI_GIAY ? self::CHU_THEM : ''));
    }

    /** @param list<KetQuaCham> $kichBan */
    public function kich(array $kichBan): self
    {
        array_push($this->hang, ...$kichBan);

        return $this;
    }

    public function cham(string $wav, string $cauMau): KetQuaCham
    {
        if (app()->isProduction()) {
            throw new RuntimeException('Bộ chấm giả không chạy ở production');
        }

        $this->daNhan[] = ['wav' => $wav, 'cauMau' => $cauMau];

        return array_shift($this->hang) ?? self::mau($cauMau);
    }

    public static function mau(string $cauMau): KetQuaCham
    {
        $tu = [];

        foreach (preg_split('/\s+/u', trim($cauMau)) ?: [] as $t) {
            $t = trim($t, " \t.,!?;:\"'()«»„“”");

            if ($t !== '') {
                $tu[] = ['word' => $t, 'score' => 90, 'error' => 'none'];
            }
        }

        return new KetQuaCham(KetQuaCham::OK, null, 90, 92, 88, 100, $tu);
    }
}
