<?php

namespace App\Support\Nghe\PhuDe;

/** Chọn nguồn phụ đề: SUB_DRIVER=fake (ngoài production) thì bộ giả; có khoá Supadata thì Supadata; không thì không có nguồn. */
final class ChonNguonPhuDe
{
    public static function lay(): ?NguonPhuDe
    {
        if (config('nghe.phu_de.bo') === 'fake' && ! app()->isProduction()) {
            return app(NguonPhuDeGia::class);
        }

        $khoa = trim((string) config('nghe.phu_de.khoa'));

        if ($khoa === '') {
            return null;
        }

        return new NguonSupadata($khoa, (string) config('nghe.phu_de.goc'), max(1, (int) config('nghe.phu_de.cho_giay', 10)));
    }
}
