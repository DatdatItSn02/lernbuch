<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Trang nội dung (pages): điều khoản, quyền riêng tư, trợ giúp. Câu hỏi thường gặp là trang slug faq.<ngôn ngữ>, kind help,
 * body là JSON [{"q", "a"}].
 *
 * @property int $id
 * @property string $slug
 * @property string $kind
 * @property string $title
 * @property string $body
 * @property string $status
 * @property int|null $updated_at
 */
class Page extends Model
{
    protected $table = 'pages';

    protected $dateFormat = 'U';

    protected $guarded = ['id'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['published_at' => 'integer', 'created_at' => 'integer', 'updated_at' => 'integer'];
    }
}
