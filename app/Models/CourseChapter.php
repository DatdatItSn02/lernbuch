<?php

namespace App\Models;

use App\Support\GhiNhatKy;
use App\Support\KhoaHocChuong;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Chương của khoá học (course_chapters, Đức–Anh đợt 2), mã K01 … K72. Tạo bởi app:nhap-lernweb khoa-hoc.
 *
 * @property int $id
 * @property int $course_id
 * @property string $code
 * @property int $level
 * @property string $title_de
 * @property string|null $title_en
 * @property string $status
 * @property int|null $free_access
 */
class CourseChapter extends Model
{
    use GhiNhatKy, SoftDeletes;

    public const TRANG_THAI = ['draft' => 'Nháp', 'published' => 'Đã xuất bản', 'archived' => 'Lưu trữ'];

    protected $dateFormat = 'U';

    protected $fillable = ['title_de', 'title_en', 'title_vi', 'hours', 'access_tier', 'free_access', 'status'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['meta' => 'array', 'free_access' => 'integer'];
    }

    protected static function booted(): void
    {
        // Lộ trình học đợt 1b: chương đổi thì tính lại chương mở, khoá theo gói
        static::saved(fn () => KhoaHocChuong::quenBoNho());
    }

    /** @return HasMany<CourseSection, $this> */
    public function sections(): HasMany
    {
        return $this->hasMany(CourseSection::class, 'chapter_id')->orderBy('sort');
    }

    /** @return HasMany<CourseBlock, $this> */
    public function blocks(): HasMany
    {
        return $this->hasMany(CourseBlock::class, 'chapter_id')->orderBy('section_id')->orderBy('sort');
    }
}
