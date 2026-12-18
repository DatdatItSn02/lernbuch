<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Phần của chương khoá học (course_sections): overview, lesson, pronunciation, culture, skills, selftest.
 *
 * @property int $id
 * @property int $chapter_id
 * @property string $code
 * @property string $kind
 */
class CourseSection extends Model
{
    use SoftDeletes;

    public const KIEU = ['overview', 'lesson', 'pronunciation', 'culture', 'skills', 'selftest'];

    protected $dateFormat = 'U';

    protected $guarded = ['id'];
}
