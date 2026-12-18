<?php

namespace App\Models;

use App\Support\GhiNhatKy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Đề luyện (exam_sets, G5 tuần 8): tên, giới thiệu, cấp, thời gian làm, mức đạt; các phần ở exam_parts. Lúc lưu: ô rỗng thành
 * NULL, đặt published_at lần đầu xuất bản. Xoá đề (mềm) giữ lượt làm của người học.
 *
 * @property int $id
 * @property string $title
 * @property string|null $intro
 * @property int|null $level
 * @property int $minutes
 * @property int $pass_percent
 * @property string $status
 * @property string|null $code
 * @property string|null $certificate
 * @property array<string, mixed>|null $scoring
 */
class ExamSet extends Model
{
    use GhiNhatKy, SoftDeletes;

    protected $dateFormat = 'U';

    protected $fillable = ['access_tier', 'title', 'intro', 'level', 'minutes', 'pass_percent', 'status', 'sort'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['level' => 'integer', 'minutes' => 'integer', 'pass_percent' => 'integer', 'sort' => 'integer', 'scoring' => 'array'];
    }

    /** @return HasMany<ExamPart, $this> */
    public function phan(): HasMany
    {
        return $this->hasMany(ExamPart::class, 'set_id');
    }

    protected static function booted(): void
    {
        static::saving(function (ExamSet $d): void {
            $d->lang ??= 'de';
            $d->title = trim((string) $d->title);
            $d->intro = filled($d->intro) ? trim((string) $d->intro) : null;

            if ($d->status === 'published' && $d->published_at === null) {
                $d->published_at = now()->getTimestamp();
            }
        });
    }
}
