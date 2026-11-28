<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Một tin trong yêu cầu hỗ trợ (support_messages): của người học hoặc của nhân viên (is_staff).
 *
 * @property int $id
 * @property int $ticket_id
 * @property int|null $author_id
 * @property bool $is_staff
 * @property string $body
 * @property int $created_at
 */
class SupportMessage extends Model
{
    protected $table = 'support_messages';

    protected $dateFormat = 'U';

    public const UPDATED_AT = null;

    protected $guarded = ['id'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['is_staff' => 'boolean', 'created_at' => 'integer'];
    }
}
