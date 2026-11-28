<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Một mục của lượt nhập (content_import_items): loại, khoá, sẽ làm gì (create, update, same), dòng đích, khác biệt, bản
 * trước để hoàn tác.
 *
 * @property int $id
 * @property int $import_id
 * @property string $kind
 * @property string $item_key
 * @property int $position
 * @property string $action
 * @property bool $selected
 * @property int|null $target_id
 * @property array<string, mixed> $data
 * @property list<array{field: string, old: mixed, new: mixed}>|null $diff
 * @property array<string, mixed>|null $before
 * @property string $state
 */
class ContentImportItem extends Model
{
    protected $table = 'content_import_items';

    protected $dateFormat = 'U';

    protected $guarded = ['id'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'data' => 'array', 'diff' => 'array', 'before' => 'array', 'selected' => 'boolean',
            'import_id' => 'integer', 'position' => 'integer', 'target_id' => 'integer', 'created_at' => 'integer', 'updated_at' => 'integer',
        ];
    }
}
