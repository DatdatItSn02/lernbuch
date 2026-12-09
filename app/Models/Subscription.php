<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Thời hạn dùng gói của một người (subscriptions). Đang chạy: status trialing hoặc active, starts_at đã qua, ends_at NULL
 * (trọn đời) hoặc chưa tới. G4 tuần 1 chỉ có nguồn admin (cấp tay, App\Support\Goi\CapGoi, tự ghi nhật ký grant, revoke).
 *
 * @property int $id
 * @property int|null $user_id
 * @property int $plan_id
 * @property string $status
 * @property string $source
 * @property int $starts_at
 * @property int|null $ends_at
 * @property int|null $canceled_at
 * @property int $reminded_stage
 * @property int|null $order_id
 * @property string|null $note
 */
class Subscription extends Model
{
    public const DANG_CHAY = ['trialing', 'active'];

    protected $dateFormat = 'U';

    protected $fillable = ['user_id', 'plan_id', 'status', 'source', 'order_id', 'starts_at', 'ends_at', 'canceled_at', 'reminded_stage', 'note'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['user_id' => 'integer', 'plan_id' => 'integer', 'starts_at' => 'integer', 'ends_at' => 'integer', 'canceled_at' => 'integer', 'reminded_stage' => 'integer'];
    }

    /** @return BelongsTo<Plan, $this> */
    public function goi(): BelongsTo
    {
        return $this->belongsTo(Plan::class, 'plan_id');
    }

    /** @return BelongsTo<User, $this> */
    public function nguoi(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function dangChay(?int $luc = null): bool
    {
        $luc ??= now()->getTimestamp();

        return in_array($this->status, self::DANG_CHAY, true) && $this->starts_at <= $luc && ($this->ends_at === null || $this->ends_at > $luc);
    }
}
