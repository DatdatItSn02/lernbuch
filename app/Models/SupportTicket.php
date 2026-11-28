<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Yêu cầu hỗ trợ gửi từ trang Liên hệ (support_tickets). Trạng thái: open (đang mở), pending (đã trả lời, chờ người học),
 * solved (đã xong), closed (đã đóng).
 *
 * @property int $id
 * @property int|null $user_id
 * @property string|null $email
 * @property string $subject
 * @property string|null $category
 * @property string $status
 * @property int|null $last_reply_at
 * @property int|null $created_at
 */
class SupportTicket extends Model
{
    protected $table = 'support_tickets';

    protected $dateFormat = 'U';

    protected $guarded = ['id'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['last_reply_at' => 'integer', 'created_at' => 'integer', 'updated_at' => 'integer'];
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return HasMany<SupportMessage, $this> */
    public function tin(): HasMany
    {
        return $this->hasMany(SupportMessage::class, 'ticket_id')->orderBy('id');
    }
}
