<?php

namespace App\Models;

use App\Support\Doc\BaiDoc;
use App\Support\GhiNhatKy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Đề nói (speaking_tasks, G5 tuần 7): đề bài, các ý nên nói, số giây nói tối đa. Lúc lưu: chuẩn hoá đề, ô rỗng thành NULL,
 * đặt published_at lần đầu xuất bản. Xoá đề (mềm) giữ lượt nói của người học.
 *
 * @property int $id
 * @property string $title
 * @property string $prompt
 * @property string|null $prompt_note
 * @property list<string>|null $points
 * @property int $max_seconds
 * @property int|null $level
 * @property string $status
 * @property int|null $source_id
 */
class SpeakingTask extends Model
{
    use GhiNhatKy, SoftDeletes;

    protected $dateFormat = 'U';

    protected $fillable = ['access_tier', 'title', 'prompt', 'prompt_note', 'points', 'max_seconds', 'level', 'source_id', 'status', 'sort'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'points' => 'array', 'level' => 'integer', 'max_seconds' => 'integer',
            'sort' => 'integer', 'source_id' => 'integer',
        ];
    }

    /** @return BelongsTo<ContentSource, $this> */
    public function nguon(): BelongsTo
    {
        return $this->belongsTo(ContentSource::class, 'source_id');
    }

    protected static function booted(): void
    {
        static::saving(function (SpeakingTask $d): void {
            $d->lang ??= 'de';
            $d->title = trim((string) $d->title);
            $d->prompt = BaiDoc::chuanThan((string) $d->prompt);
            $d->prompt_note = filled($d->prompt_note) ? trim((string) $d->prompt_note) : null;
            $d->points = $d->points === null || $d->points === [] ? null : $d->points;

            if ($d->status === 'published' && $d->published_at === null) {
                $d->published_at = now()->getTimestamp();
            }
        });
    }
}
