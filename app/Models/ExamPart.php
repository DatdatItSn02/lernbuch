<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Một phần của đề luyện (exam_parts, G5 tuần 8): kỹ năng, nội dung đã có của thư viện (theo kỹ năng), điểm tối đa.
 *
 * @property int $id
 * @property int $set_id
 * @property string $skill
 * @property int $content_id
 * @property int $points
 * @property string|null $title
 */
class ExamPart extends Model
{
    protected $dateFormat = 'U';

    protected $fillable = ['set_id', 'sort', 'skill', 'content_id', 'points', 'title'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['set_id' => 'integer', 'sort' => 'integer', 'content_id' => 'integer', 'points' => 'integer'];
    }

    /** @return BelongsTo<ExamSet, $this> */
    public function de(): BelongsTo
    {
        return $this->belongsTo(ExamSet::class, 'set_id');
    }

    protected static function booted(): void
    {
        static::saving(function (ExamPart $p): void {
            $p->title = filled($p->title) ? trim((string) $p->title) : null;
        });
    }
}
