<?php

namespace App\Models;

use App\Support\Doc\BaiDoc;
use App\Support\GhiNhatKy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\DB;

/**
 * Bài đọc (reading_texts, G5 tuần 5): truyện hoặc tin tự viết lại kèm link bài gốc. Lúc lưu: chuẩn hoá nội dung, đếm từ,
 * đặt published_at lần đầu xuất bản. Xoá bài thì xoá tiến độ đọc của bài.
 *
 * @property int $id
 * @property string $kind
 * @property string $title
 * @property string|null $intro
 * @property string $body
 * @property int $word_count
 * @property int|null $level
 * @property string $status
 * @property int|null $source_id
 * @property string|null $source_url
 * @property string|null $code
 * @property string|null $objective
 * @property int|null $minutes
 * @property list<array<string, mixed>>|null $glossary
 */
class ReadingText extends Model
{
    use GhiNhatKy, SoftDeletes;

    protected $dateFormat = 'U';

    protected $fillable = ['access_tier', 'title', 'kind', 'intro', 'body', 'level', 'source_id', 'source_url', 'objective', 'minutes', 'status', 'sort'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['level' => 'integer', 'word_count' => 'integer', 'sort' => 'integer', 'source_id' => 'integer', 'minutes' => 'integer', 'glossary' => 'array'];
    }

    /** @return BelongsTo<ContentSource, $this> */
    public function nguon(): BelongsTo
    {
        return $this->belongsTo(ContentSource::class, 'source_id');
    }

    /** @return HasMany<ReadingQuestion, $this> */
    public function cauHoi(): HasMany
    {
        return $this->hasMany(ReadingQuestion::class, 'text_id');
    }

    protected static function booted(): void
    {
        static::saving(function (ReadingText $b): void {
            $b->lang ??= 'de';
            $b->body = BaiDoc::chuanThan((string) $b->body);
            $b->word_count = min(65535, BaiDoc::soTu($b->body));
            $b->intro = filled($b->intro) ? trim((string) $b->intro) : null;
            $b->source_url = filled($b->source_url) ? trim((string) $b->source_url) : null;

            if ($b->status === 'published' && $b->published_at === null) {
                $b->published_at = now()->getTimestamp();
            }
        });

        static::deleted(function (ReadingText $b): void {
            DB::table('reading_progress')->where('text_id', $b->id)->delete();
        });
    }
}
