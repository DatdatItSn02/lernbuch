<?php

namespace App\Models;

use App\Support\GhiNhatKy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Mã giảm giá (coupons, G4 tuần 4). Kiểu percent (giá trị 1 đến 90) hoặc fixed (đồng); kiểu days chưa dùng. Mã lưu viết hoa.
 * Lượt dùng (redeemed_count, coupon_redemptions) đếm khi đơn đã trả (App\Support\ThanhToan\MaGiamGia::ghiDung).
 *
 * @property int $id
 * @property string $code
 * @property string $kind
 * @property int $value
 * @property list<int>|null $plan_ids
 * @property int|null $max_redemptions
 * @property int $per_user_limit
 * @property int $redeemed_count
 * @property int|null $starts_at
 * @property int|null $ends_at
 * @property bool $is_active
 */
class Coupon extends Model
{
    use GhiNhatKy, SoftDeletes;

    public const KIEU = ['percent' => 'Phần trăm', 'fixed' => 'Số tiền'];

    protected $dateFormat = 'U';

    protected $fillable = ['code', 'kind', 'value', 'plan_ids', 'max_redemptions', 'per_user_limit', 'starts_at', 'ends_at', 'is_active'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'value' => 'integer', 'plan_ids' => 'array', 'max_redemptions' => 'integer', 'per_user_limit' => 'integer', 'redeemed_count' => 'integer',
            'starts_at' => 'integer', 'ends_at' => 'integer', 'is_active' => 'boolean',
        ];
    }
}
