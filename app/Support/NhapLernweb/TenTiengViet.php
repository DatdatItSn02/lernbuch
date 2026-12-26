<?php

namespace App\Support\NhapLernweb;

use App\Support\BanDichAnh;
use RuntimeException;

/**
 * Tên tiếng Việt của chủ đề, chương, bài ngữ pháp lúc nhập (docs/viec-moi-tieng.md bước 4). Dữ liệu gốc đặt tên "Đức · Anh" hay "Đức — Anh";
 * tên tiếng Việt đổi phần tiếng Anh theo database/data/ban-dich/vi. Phần chưa có bản dịch giữ nguyên.
 */
final class TenTiengViet
{
    private function __construct(private readonly ?BanDichAnh $dich) {}

    /** Đọc theo config lernweb.ban_dich; không đặt thì không đổi tên nào. File hỏng thì dừng: nhập tiếp sẽ ghi tên tiếng Anh đè lên tên đã dịch. */
    public static function doc(): self
    {
        $noi = config('lernweb.ban_dich');

        if (! is_string($noi) || $noi === '') {
            return new self(null);
        }

        [$ds, $loi] = DocBanDich::doc($noi, 'vi');

        if ($loi !== []) {
            throw new RuntimeException('File bản dịch có lỗi (chạy thử gói ban-dich để xem đủ): '.$loi[0]);
        }

        return new self(new BanDichAnh(array_map(fn (array $d) => ['text' => $d['dich'], 'da_duyet' => false], $ds)));
    }

    /** "Hallo! · Hello!" thành "Hallo! · Xin chào!"; tên chỉ có tiếng Anh ("Greetings") thì dịch cả tên. */
    public function ten(string $ten): string
    {
        $moi = (string) $this->dich?->chu($ten);
        $i = mb_strrpos($ten, ' · ');

        if ($this->dich === null || $i === false || $moi !== $ten) {
            return $this->dich === null ? $ten : $moi;
        }

        return mb_substr($ten, 0, $i + 3).$this->dich->chu(mb_substr($ten, $i + 3));
    }

    /** Tên ghép nhiều phần tiếng Anh cách nhau bằng " · " (bài ngữ pháp): dịch từng phần. */
    public function cum(string $ten): string
    {
        return (string) ($this->dich === null ? $ten : $this->dich->cum($ten));
    }
}
