<?php

namespace App\Models;

use App\Support\GhiNhatKy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\DB;

/**
 * Lời giải thích từ do AI viết, lưu một lần cho mọi người (card_ai_explanations). Người học bấm thì App\Support\Ai\GiaiThichTu ghi; ở đây
 * chỉ để quản trị đọc, sửa, duyệt, xoá. Xoá là xoá thật, kèm mục nhớ của AI, nên người bấm lần sau nhận một bản viết mới.
 *
 * @property int $id
 * @property int $card_id
 * @property string $lang
 * @property array{meaning: string, usage: string, common_mistakes: list<string>, examples?: list<array{de: string, vi: string}>} $content examples: chỉ ở bản lưu trước 01/01/2027, không hiện nữa
 * @property string $src_hash
 * @property string|null $cache_hash
 * @property int|null $prompt_id
 * @property string|null $model
 * @property int|null $reviewed_at
 * @property int|null $reviewed_by
 * @property-read Card|null $the
 */
class CardAiExplanation extends Model
{
    use GhiNhatKy;

    protected $dateFormat = 'U';

    protected $guarded = ['id'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['content' => 'array', 'card_id' => 'integer', 'reviewed_at' => 'integer', 'reviewed_by' => 'integer', 'created_at' => 'integer', 'updated_at' => 'integer'];
    }

    protected static function booted(): void
    {
        static::deleted(function (CardAiExplanation $dong): void {
            if ($dong->cache_hash !== null) {
                DB::table('ai_cache')->where('hash', $dong->cache_hash)->delete();
            }
        });
    }

    /**
     * Thẻ của lời giải thích, kể cả thẻ đã xoá mềm.
     *
     * @return BelongsTo<Card, $this>
     */
    public function the(): BelongsTo
    {
        return $this->belongsTo(Card::class, 'card_id')->withTrashed();
    }
}
