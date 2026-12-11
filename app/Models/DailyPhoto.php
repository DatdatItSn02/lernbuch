<?php

namespace App\Models;

use App\Support\AnhNgay\AnhNgay;
use App\Support\AnhNgay\KhoAnhNgay;
use App\Support\GhiNhatKy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Ảnh mỗi ngày (daily_photos, giao diện L đợt 3). File nằm ở ổ anh-ngay, quản lý qua App\Support\AnhNgay\KhoAnhNgay.
 *
 * @property int $id
 * @property string|null $code
 * @property string $title_vi
 * @property string|null $title_en
 * @property string|null $place
 * @property string|null $alt_vi
 * @property string|null $alt_en
 * @property string|null $file
 * @property bool $has_sizes
 * @property int|null $width
 * @property int|null $height
 * @property int $bytes
 * @property int $focus_x
 * @property int $focus_y
 * @property string|null $source_note
 * @property string $status
 */
class DailyPhoto extends Model
{
    use GhiNhatKy, SoftDeletes;

    public const TRANG_THAI = ['draft' => 'Nháp', 'active' => 'Đang bật', 'off' => 'Đã tắt'];

    protected $dateFormat = 'U';

    protected $fillable = ['code', 'title_vi', 'title_en', 'place', 'alt_vi', 'alt_en', 'focus_x', 'focus_y', 'source_note', 'status'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['has_sizes' => 'boolean', 'width' => 'integer', 'height' => 'integer', 'bytes' => 'integer', 'focus_x' => 'integer', 'focus_y' => 'integer'];
    }

    /** @return HasMany<DailyPhotoWord, $this> */
    public function tu(): HasMany
    {
        return $this->hasMany(DailyPhotoWord::class, 'photo_id')->orderBy('sort')->orderBy('id');
    }

    protected static function booted(): void
    {
        static::saved(fn () => AnhNgay::xoaNho());

        // Xoá (mềm) ảnh: bỏ file, tắt ảnh, bỏ các ngày từ hôm nay trở đi trong lịch
        static::deleted(function (DailyPhoto $anh): void {
            KhoAnhNgay::xoaFile($anh);
            $anh->newQueryWithoutScopes()->whereKey($anh->id)->update(['file' => null, 'status' => 'off', 'has_sizes' => false, 'bytes' => 0]);
            AnhNgay::boLichTuHomNay($anh->id);
            AnhNgay::xoaNho();
        });
    }
}
