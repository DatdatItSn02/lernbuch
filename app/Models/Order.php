<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Đơn mua gói (orders, G4 tuần 3). Người mua tạo đơn, chuyển khoản theo mã `code`; webhook SePay khớp mã và số tiền thì đơn
 * thành paid và mở gói (App\Support\ThanhToan\KichHoat). Ra ngoài bằng public_id (ULID).
 *
 * @property int $id
 * @property string $public_id
 * @property string $code
 * @property int|null $user_id
 * @property int $plan_id
 * @property int $quantity
 * @property int $subtotal
 * @property int $discount
 * @property int $total
 * @property int|null $coupon_id
 * @property string $status
 * @property string|null $payment_method
 * @property int|null $expires_at
 * @property int|null $paid_at
 * @property array<string, mixed>|null $meta
 * @property int|null $created_at
 */
class Order extends Model
{
    public const CHO = 'pending';

    protected $dateFormat = 'U';

    protected $guarded = ['id'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'user_id' => 'integer', 'plan_id' => 'integer', 'quantity' => 'integer', 'subtotal' => 'integer', 'discount' => 'integer',
            'total' => 'integer', 'coupon_id' => 'integer', 'expires_at' => 'integer', 'paid_at' => 'integer', 'meta' => 'array', 'billing_info' => 'array',
            'created_at' => 'integer', 'updated_at' => 'integer',
        ];
    }

    /** @return BelongsTo<Plan, $this> */
    public function goi(): BelongsTo
    {
        return $this->belongsTo(Plan::class, 'plan_id')->withTrashed();
    }

    /** @return BelongsTo<User, $this> */
    public function nguoi(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /** Còn chờ tiền và chưa quá hạn giữ. */
    public function conCho(?int $luc = null): bool
    {
        return $this->status === self::CHO && ($this->expires_at === null || $this->expires_at > ($luc ?? now()->getTimestamp()));
    }
}
