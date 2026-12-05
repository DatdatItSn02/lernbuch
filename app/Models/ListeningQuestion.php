<?php

namespace App\Models;

use App\Support\GhiNhatKy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Câu hỏi nghe hiểu trắc nghiệm (listening_questions, G5 tuần 8). Câu chuyển sang xuất bản thì ghi người duyệt và lúc duyệt;
 * rời xuất bản thì giữ nguyên hai cột đó.
 *
 * @property int $id
 * @property int $clip_id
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
class ListeningQuestion extends Model
{
    use GhiNhatKy, SoftDeletes;

    public const DANG = ['main' => 'Ý chính', 'detail' => 'Chi tiết'];

    public const GOC = ['manual' => 'Tự viết', 'ai' => 'AI'];

    protected $table = 'listening_questions';

    protected $dateFormat = 'U';

    protected $fillable = ['clip_id', 'sort', 'kind', 'question', 'answer', 'distractors', 'evidence', 'origin', 'status'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['distractors' => 'array', 'sort' => 'integer', 'clip_id' => 'integer', 'reviewed_at' => 'integer', 'reviewed_by' => 'integer'];
    }

    /** @return BelongsTo<ListeningClip, $this> */
    public function bai(): BelongsTo
    {
        return $this->belongsTo(ListeningClip::class, 'clip_id');
    }

    protected static function booted(): void
    {
        static::saving(function (ListeningQuestion $q): void {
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
