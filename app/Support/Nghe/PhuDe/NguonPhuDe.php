<?php

namespace App\Support\Nghe\PhuDe;

/** Nơi lấy phụ đề có sẵn của một video YouTube (G5 tuần 4). */
interface NguonPhuDe
{
    public function lay(string $videoId, string $ngonNgu): KetQuaPhuDe;
}
