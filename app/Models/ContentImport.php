<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Một lượt nhập nội dung (content_imports). Lượt mới (kind = json_v1) đi qua sáu bước của LuotNhap; lượt cũ của bộ nhập
 * Lernbuch không dùng model này.
 *
 * @property int $id
 * @property int|null $user_id
 * @property string $file_name
 * @property string $kind
 * @property string $status
 * @property bool $dry_run
 * @property array<string, mixed>|null $stats
 * @property list<array<string, mixed>>|null $errors
 * @property array<string, mixed>|null $meta
 * @property int|null $source_id
 * @property string|null $file_hash
 * @property int|null $reviewed_by
 * @property int|null $reviewed_at
 * @property int|null $imported_at
 * @property int|null $published_by
 * @property int|null $published_at
 * @property int|null $undone_by
 * @property int|null $undone_at
 * @property int|null $started_at
 * @property int|null $finished_at
 * @property int $created_at
 * @property int|null $updated_at
 */
class ContentImport extends Model
{
    protected $table = 'content_imports';

    protected $dateFormat = 'U';

    protected $guarded = ['id'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'stats' => 'array', 'errors' => 'array', 'meta' => 'array', 'dry_run' => 'boolean',
            'source_id' => 'integer', 'reviewed_by' => 'integer', 'published_by' => 'integer', 'undone_by' => 'integer',
            'reviewed_at' => 'integer', 'imported_at' => 'integer', 'published_at' => 'integer', 'undone_at' => 'integer',
            'started_at' => 'integer', 'finished_at' => 'integer', 'created_at' => 'integer', 'updated_at' => 'integer',
        ];
    }

    /** @return HasMany<ContentImportItem, $this> */
    public function muc(): HasMany
    {
        return $this->hasMany(ContentImportItem::class, 'import_id');
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return BelongsTo<ContentSource, $this> */
    public function source(): BelongsTo
    {
        return $this->belongsTo(ContentSource::class, 'source_id');
    }
}
