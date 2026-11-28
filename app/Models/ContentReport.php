<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Báo lỗi nội dung của người học (content_reports): một mục (thẻ, câu ví dụ, câu bài tập, bài ngữ pháp, động từ), lý do,
 * lời mô tả. Nhân viên có quyền reports.handle nhận, sửa xong hoặc từ chối.
 *
 * @property int $id
 * @property int|null $user_id
 * @property string $target_type
 * @property int $target_id
 * @property string $reason
 * @property string|null $message
 * @property string $status
 * @property int|null $assigned_to
 * @property string|null $resolution
 * @property int|null $handled_at
 * @property int|null $created_at
 */
class ContentReport extends Model
{
    protected $table = 'content_reports';

    protected $dateFormat = 'U';

    protected $guarded = ['id'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['target_id' => 'integer', 'handled_at' => 'integer', 'created_at' => 'integer', 'updated_at' => 'integer'];
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return BelongsTo<User, $this> */
    public function nguoiNhan(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }
}
