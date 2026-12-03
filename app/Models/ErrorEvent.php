<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Một loại lỗi trong Sổ lỗi (error_events, G3 tuần 9). Ghi bằng App\Support\Loi\SoLoi, không qua model.
 *
 * @property int $id
 * @property string $fingerprint
 * @property string $source
 * @property string|null $class
 * @property string $message
 * @property string|null $location
 * @property string|null $stack
 * @property array<string, mixed>|null $context
 * @property string|null $build
 * @property int $count
 * @property int $first_seen_at
 * @property int $last_seen_at
 * @property int|null $notified_at
 * @property int|null $resolved_at
 * @property int|null $resolved_by
 */
class ErrorEvent extends Model
{
    public $timestamps = false;

    protected $guarded = [];

    protected function casts(): array
    {
        return [
            'context' => 'array',
            'count' => 'integer',
            'first_seen_at' => 'integer',
            'last_seen_at' => 'integer',
            'notified_at' => 'integer',
            'resolved_at' => 'integer',
        ];
    }
}
