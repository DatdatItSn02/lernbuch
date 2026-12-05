<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Một nội dung gắn vào module của lộ trình (path_items, G5 tuần 9): loại và mã nội dung đã có của thư viện.
 *
 * @property int $id
 * @property int $module_id
 * @property string $kind
 * @property int $content_id
 */
class PathItem extends Model
{
    protected $dateFormat = 'U';

    protected $fillable = ['module_id', 'sort', 'kind', 'content_id'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['module_id' => 'integer', 'sort' => 'integer', 'content_id' => 'integer'];
    }

    /** @return BelongsTo<PathModule, $this> */
    public function module(): BelongsTo
    {
        return $this->belongsTo(PathModule::class, 'module_id');
    }
}
