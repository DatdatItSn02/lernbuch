<?php

namespace App\Models;

use App\Support\GhiNhatKy;
use App\Support\Nghe\BaiNghe;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/**
 * Bài nghe chép chính tả (listening_clips, G5 tuần 3). Trang quản trị chỉ làm việc với bài của thư viện (owner_user_id NULL);
 * đường dẫn riêng của người học đi qua App\Support\Nghe\BaiNghe.
 *
 * @property int $id
 * @property int|null $owner_user_id
 * @property string $kind
 * @property string|null $video_id
 * @property string|null $audio_path
 * @property int|null $audio_bytes
 * @property string|null $code
 * @property string|null $voice
 * @property string $title
 * @property int|null $level
 * @property bool $timed
 * @property int $segment_count
 * @property string $status
 */
class ListeningClip extends Model
{
    use GhiNhatKy, SoftDeletes;

    /** tts (Đức–Anh đợt 7b): đọc lời thoại bằng giọng có sẵn của máy người học, không có file. */
    public const KIEU = ['file' => 'File audio', 'youtube' => 'Video YouTube', 'tts' => 'Giọng máy (đọc lời thoại)'];

    protected $dateFormat = 'U';

    protected $fillable = ['access_tier', 'title', 'level', 'source_id', 'status', 'kind', 'video_id', 'audio_path', 'audio_bytes', 'sort'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['level' => 'integer', 'timed' => 'boolean', 'segment_count' => 'integer', 'audio_bytes' => 'integer', 'sort' => 'integer'];
    }

    /** @return BelongsTo<ContentSource, $this> */
    public function nguon(): BelongsTo
    {
        return $this->belongsTo(ContentSource::class, 'source_id');
    }

    /** @return HasMany<ListeningQuestion, $this> Câu hỏi nghe hiểu (G5 tuần 8) */
    public function cauHoi(): HasMany
    {
        return $this->hasMany(ListeningQuestion::class, 'clip_id');
    }

    protected static function booted(): void
    {
        static::creating(function (ListeningClip $b): void {
            $b->lang ??= 'de';

            if ($b->status === 'published') {
                $b->published_at ??= now()->getTimestamp();
            }
        });

        static::updating(function (ListeningClip $b): void {
            if ($b->status === 'published' && $b->published_at === null) {
                $b->published_at = now()->getTimestamp();
            }
        });

        // Xoá (mềm) bài: bỏ câu, tiến độ chép và file audio
        static::deleted(function (ListeningClip $b): void {
            DB::table('listening_segments')->where('clip_id', $b->id)->delete();
            DB::table('listening_progress')->where('clip_id', $b->id)->delete();

            if (filled($b->audio_path)) {
                Storage::disk(BaiNghe::O)->delete($b->audio_path);
            }
        });
    }
}
