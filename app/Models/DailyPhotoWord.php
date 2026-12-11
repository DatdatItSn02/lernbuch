<?php

namespace App\Models;

use App\Support\AnhNgay\AnhNgay;
use Illuminate\Database\Eloquent\Model;

/**
 * Một từ trên ảnh mỗi ngày (daily_photo_words). Lưu chữ của chính nó; nối với thẻ theo đúng chữ front lúc đọc.
 *
 * @property int $id
 * @property int $photo_id
 * @property int $sort
 * @property string $front
 * @property string $meaning_vi
 * @property string|null $meaning_en
 * @property int $x
 * @property int $y
 * @property bool $is_main
 */
class DailyPhotoWord extends Model
{
    protected $dateFormat = 'U';

    protected $fillable = ['photo_id', 'sort', 'front', 'meaning_vi', 'meaning_en', 'x', 'y', 'is_main'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['photo_id' => 'integer', 'sort' => 'integer', 'x' => 'integer', 'y' => 'integer', 'is_main' => 'boolean'];
    }

    protected static function booted(): void
    {
        static::saved(fn () => AnhNgay::xoaNho());
        static::deleted(fn () => AnhNgay::xoaNho());
    }
}
