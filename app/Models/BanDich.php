<?php

namespace App\Models;

use App\Support\GhiNhatKy;
use Illuminate\Database\Eloquent\Model;

/**
 * Bản dịch của một chuỗi nội dung chỉ có tiếng Việt (content_translations). Khoá là (lang, src_hash): xem
 * App\Support\DichMay\KhoBanDich. reviewed_at NULL là chưa duyệt (app hiện nhãn "bản dịch máy, chưa duyệt").
 *
 * @property int $id
 * @property string $lang
 * @property string $src_hash
 * @property string $src_text
 * @property string $text
 * @property string $kind
 * @property string|null $ref
 * @property string $origin
 * @property string|null $model
 * @property int|null $reviewed_at
 * @property int|null $reviewed_by
 */
class BanDich extends Model
{
    use GhiNhatKy;

    protected $table = 'content_translations';

    protected $dateFormat = 'U';

    protected $guarded = ['id'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['reviewed_at' => 'integer', 'reviewed_by' => 'integer', 'created_at' => 'integer', 'updated_at' => 'integer'];
    }
}
