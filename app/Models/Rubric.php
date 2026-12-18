<?php

namespace App\Models;

use App\Support\GhiNhatKy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Bảng tiêu chí chấm theo chứng chỉ (rubrics, Đức–Anh đợt 5), mã như G-B1-P1. Tạo bởi app:nhap-lernweb viet.
 *
 * @property int $id
 * @property string $code
 * @property string $skill
 * @property string $certificate
 * @property int|null $part
 * @property list<array{code: string, name: string, per_point?: bool, levels: list<array{band: string, points: float|int, desc: string}>}> $criteria
 * @property int $max_points
 * @property int $multiplier
 * @property array<string, mixed>|null $zero_rule
 * @property array<string, mixed>|null $rules
 */
class Rubric extends Model
{
    use GhiNhatKy, SoftDeletes;

    protected $dateFormat = 'U';

    protected $fillable = ['certificate', 'part', 'max_points', 'multiplier', 'source_url'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['criteria' => 'array', 'zero_rule' => 'array', 'rules' => 'array', 'part' => 'integer', 'max_points' => 'integer', 'multiplier' => 'integer'];
    }
}
