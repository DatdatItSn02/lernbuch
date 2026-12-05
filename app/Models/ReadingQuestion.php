<?php

namespace App\Models;

use App\Support\GhiNhatKy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Câu hỏi đọc hiểu trắc nghiệm (reading_questions, G5 tuần 5). Câu chuyển sang xuất bản thì ghi người duyệt và lúc duyệt;
 * rời xuất bản thì giữ nguyên hai cột đó.
 *
 * @property int $id
 * @property int $text_id
 * @property string $kind
 * @property string $question
 * @property string $answer
 * @property list<string> $distractors
 * @property string|null $evidence
 * @property string $origin
 * @property string $status
 * @property int|null $reviewed_at
 * @property int|null $reviewed_by
 */
class ReadingQuestion extends Model
{
    use GhiNhatKy, SoftDeletes;

    public const DANG = ['main' => 'Ý chính', 'detail' => 'Chi tiết'];

    public const GOC = ['manual' => 'Tự viết', 'ai' => 'AI'];

    protected $dateFormat = 'U';

    protected $fillable = ['text_id', 'sort', 'kind', 'question', 'answer', 'distractors', 'evidence', 'origin', 'status'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['distractors' => 'array', 'sort' => 'integer', 'text_id' => 'integer', 'reviewed_at' => 'integer', 'reviewed_by' => 'integer'];
    }

    /** @return BelongsTo<ReadingText, $this> */
    public function bai(): BelongsTo
    {
        return $this->belongsTo(ReadingText::class, 'text_id');
    }

    protected static function booted(): void
    {
        static::saving(function (ReadingQuestion $q): void {
            $q->question = trim((string) $q->question);
            $q->answer = trim((string) $q->answer);
            $q->evidence = filled($q->evidence) ? trim((string) $q->evidence) : null;
            $q->distractors = array_values(array_filter(array_map(fn ($v) => trim((string) $v), (array) $q->distractors), fn (string $v) => $v !== ''));

            if ($q->status === 'published' && ($q->isDirty('status') || ! $q->exists)) {
                $q->reviewed_at = now()->getTimestamp();
                $q->reviewed_by = auth()->id() !== null ? (int) auth()->id() : $q->reviewed_by;
            }
        });
    }
}
