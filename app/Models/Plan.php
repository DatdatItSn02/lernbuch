<?php

namespace App\Models;

use App\Support\GhiNhatKy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Gói bán (plans, G4 tuần 1): mã, tên, bậc (1 Free, 2 Premium), giá (đồng), chu kỳ. Quyền lợi của gói ở plan_entitlements.
 * Mã, bậc, chu kỳ không sửa trong quản trị; gói free luôn giá 0 và đang bán.
 *
 * @property int $id
 * @property string $code
 * @property string $name
 * @property string|null $description
 * @property int $tier
 * @property int $price
 * @property int|null $compare_at_price
 * @property string $period_unit
 * @property int $period_count
 * @property int $trial_days
 * @property bool $is_public
 * @property bool $is_active
 */
class Plan extends Model
{
    use GhiNhatKy, SoftDeletes;

    public const FREE = 'free';

    protected $dateFormat = 'U';

    protected $fillable = ['name', 'description', 'price', 'compare_at_price', 'trial_days', 'is_public', 'is_active'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['tier' => 'integer', 'price' => 'integer', 'compare_at_price' => 'integer', 'period_count' => 'integer', 'trial_days' => 'integer',
            'is_public' => 'boolean', 'is_active' => 'boolean', 'is_b2b' => 'boolean', 'sort' => 'integer'];
    }

    /** @return HasMany<PlanEntitlement, $this> */
    public function quyenLoi(): HasMany
    {
        return $this->hasMany(PlanEntitlement::class, 'plan_id');
    }

    protected static function booted(): void
    {
        static::saving(function (Plan $p): void {
            $p->name = trim((string) $p->name);
            $p->description = filled($p->description) ? trim((string) $p->description) : null;

            if ($p->code === self::FREE) {
                $p->price = 0;
                $p->compare_at_price = null;
                $p->is_active = true;
            }
        });
    }
}
