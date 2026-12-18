<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Khối nội dung của phần khoá học (course_blocks): thân markdown, trỏ bài ngữ pháp, bộ bài hoặc chủ đề.
 *
 * @property int $id
 * @property int $chapter_id
 * @property int $section_id
 * @property string $code
 * @property string $kind
 * @property int|null $exercise_set_id
 * @property int|null $clip_id
 */
class CourseBlock extends Model
{
    use SoftDeletes;

    public const KIEU = ['goals', 'vocab', 'dialog', 'grammar', 'exercises', 'text', 'reading', 'listening', 'script', 'writing', 'speaking'];

    protected $dateFormat = 'U';

    protected $guarded = ['id'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['meta' => 'array'];
    }
}
