<?php

namespace App\Models;

use App\Support\GhiNhatKy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Module của lộ trình học (path_modules, G5 tuần 9): mã, cấp A0–C2, tên hai tiếng, các nhánh; nội dung gắn vào ở path_items.
 * Xuất bản nghĩa là đã duyệt: mỗi lần đổi sang published thì ghi reviewed_at, reviewed_by.
 *
 * @property int $id
 * @property string $code
 * @property int $level
 * @property string $title_en
 * @property string|null $title_vi
 * @property list<string> $tracks
 * @property string $status
 * @property int|null $reviewed_at
 * @property int|null $reviewed_by
 */
class PathModule extends Model
{
    use GhiNhatKy, SoftDeletes;

    protected $dateFormat = 'U';

    protected $fillable = ['access_tier', 'code', 'level', 'title_en', 'title_vi', 'summary_en', 'summary_vi', 'tracks', 'status', 'sort'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['tracks' => 'array', 'level' => 'integer', 'sort' => 'integer', 'reviewed_at' => 'integer', 'reviewed_by' => 'integer'];
    }

    /** @return HasMany<PathItem, $this> */
    public function muc(): HasMany
    {
        return $this->hasMany(PathItem::class, 'module_id');
    }

    protected static function booted(): void
    {
        static::saving(function (PathModule $m): void {
            $m->lang ??= 'de';
            $m->code = strtoupper(trim((string) $m->code));
            $m->title_en = trim((string) $m->title_en);

            foreach (['title_vi', 'summary_en', 'summary_vi'] as $o) {
                $m->{$o} = filled($m->{$o}) ? trim((string) $m->{$o}) : null;
            }

            if ($m->status === 'published' && ($m->isDirty('status') || ! $m->exists)) {
                $m->published_at ??= now()->getTimestamp();
                $m->reviewed_at = now()->getTimestamp();
                $m->reviewed_by = auth()->id() !== null ? (int) auth()->id() : $m->reviewed_by;
            }
        });
    }
}
