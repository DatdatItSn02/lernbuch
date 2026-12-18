<?php

namespace App\Models;

use App\Support\Doc\BaiDoc;
use App\Support\GhiNhatKy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Đề viết (writing_tasks, G5 tuần 6): đề bài, các ý cần có, bảng tiêu chí chấm, bài mẫu. Lúc lưu: chuẩn hoá đề và bài mẫu,
 * ô rỗng thành NULL, đặt published_at lần đầu xuất bản. Xoá đề (mềm) giữ bài nộp của người học.
 *
 * @property int $id
 * @property string $title
 * @property string $prompt
 * @property string|null $prompt_note
 * @property list<string>|null $points
 * @property int $min_words
 * @property list<array{code: string, name: string, max: int, desc: string}> $criteria
 * @property string|null $sample
 * @property int|null $level
 * @property string $status
 * @property int|null $source_id
 * @property string|null $code
 * @property string $kind
 * @property list<array<string, mixed>>|null $items
 * @property int|null $max_words
 * @property int|null $rubric_id
 */
class WritingTask extends Model
{
    use GhiNhatKy, SoftDeletes;

    /** Đức–Anh đợt 5: kiểu đề. */
    public const KIEU = ['free' => 'Viết tự do', 'form' => 'Điền biểu mẫu', 'rewrite' => 'Viết lại câu'];

    protected $dateFormat = 'U';

    protected $fillable = ['access_tier', 'title', 'prompt', 'prompt_note', 'points', 'min_words', 'criteria', 'sample', 'level', 'source_id', 'status', 'sort', 'kind', 'max_words', 'rubric_id'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'points' => 'array', 'criteria' => 'array', 'level' => 'integer', 'min_words' => 'integer',
            'sort' => 'integer', 'source_id' => 'integer', 'items' => 'array', 'max_words' => 'integer', 'rubric_id' => 'integer',
        ];
    }

    /** @return BelongsTo<Rubric, $this> */
    public function bangTieuChi(): BelongsTo
    {
        return $this->belongsTo(Rubric::class, 'rubric_id');
    }

    /** @return BelongsTo<ContentSource, $this> */
    public function nguon(): BelongsTo
    {
        return $this->belongsTo(ContentSource::class, 'source_id');
    }

    protected static function booted(): void
    {
        static::saving(function (WritingTask $d): void {
            $d->lang ??= 'de';
            $d->title = trim((string) $d->title);
            $d->prompt = BaiDoc::chuanThan((string) $d->prompt);
            $d->prompt_note = filled($d->prompt_note) ? trim((string) $d->prompt_note) : null;
            $d->sample = filled($d->sample) ? BaiDoc::chuanThan((string) $d->sample) : null;
            $d->points = $d->points === null || $d->points === [] ? null : $d->points;

            if ($d->status === 'published' && $d->published_at === null) {
                $d->published_at = now()->getTimestamp();
            }
        });
    }
}
