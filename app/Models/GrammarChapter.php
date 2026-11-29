<?php

namespace App\Models;

use App\Support\GhiNhatKy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Chương ngữ pháp (grammar_chapters), mã dạng "A1-3".
 *
 * @property int $id
 * @property string $code
 * @property string $name_vi
 */
class GrammarChapter extends Model
{
    use GhiNhatKy, SoftDeletes;

    protected $dateFormat = 'U';

    protected $fillable = ['name_vi', 'name_en', 'sort'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['subgroups' => 'array'];
    }

    /**
     * Nhóm con của một chương để chọn ở trang sửa bài: mã → "mã · tên".
     *
     * @return array<string, string>
     */
    public static function luaChonNhomCon(mixed $chuongId): array
    {
        $nhom = is_numeric($chuongId) ? static::query()->whereKey((int) $chuongId)->value('subgroups') : null;
        $ds = is_string($nhom) ? json_decode($nhom, true) : $nhom;
        $ra = [];

        foreach (is_array($ds) ? $ds : [] as $n) {
            if (is_array($n) && is_string($n['code'] ?? null)) {
                $ra[$n['code']] = $n['code'].(is_string($n['name_vi'] ?? null) ? ' · '.$n['name_vi'] : '');
            }
        }

        return $ra;
    }
}
