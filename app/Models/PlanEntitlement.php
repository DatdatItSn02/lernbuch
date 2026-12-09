<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Một quyền lợi của một gói (plan_entitlements). Khoá chính kép (plan_id, entitlement_code): model chỉ để đọc; ghi bằng
 * DB::table('plan_entitlements')->upsert (App\Support\Goi\SuaGoi).
 *
 * @property int $plan_id
 * @property string $entitlement_code
 * @property mixed $value
 */
class PlanEntitlement extends Model
{
    public $incrementing = false;

    public $timestamps = false;

    protected $primaryKey = 'entitlement_code';

    protected $keyType = 'string';

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['plan_id' => 'integer', 'value' => 'json'];
    }

    /** @return BelongsTo<Plan, $this> */
    public function goi(): BelongsTo
    {
        return $this->belongsTo(Plan::class, 'plan_id');
    }
}
