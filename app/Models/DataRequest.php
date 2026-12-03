<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Yêu cầu tải dữ liệu hoặc xoá tài khoản (data_requests). Bảng không có created_at, updated_at: thời gian ở requested_at, due_at, completed_at.
 *
 * @property int $id
 * @property int $user_id
 * @property string $kind
 * @property string $status
 * @property int $requested_at
 * @property int|null $due_at
 * @property int|null $completed_at
 */
class DataRequest extends Model
{
    public $timestamps = false;

    protected $fillable = ['user_id', 'kind', 'status', 'file_path', 'note', 'requested_at', 'due_at', 'completed_at', 'handled_by'];

    protected function casts(): array
    {
        return ['requested_at' => 'integer', 'due_at' => 'integer', 'completed_at' => 'integer'];
    }
}
