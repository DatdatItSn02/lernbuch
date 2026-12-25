<?php

namespace App\Support\De;

use App\Support\Doc\BaiDoc;
use App\Support\Nghe\BaiNghe;
use App\Support\Noi\DeNoi;
use App\Support\NoiDung;
use App\Support\Viet\DeViet;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use stdClass;

/**
 * Đề luyện (G5 tuần 8): quản trị ghép các phần từ nội dung đã xuất bản của thư viện (bài đọc, bài nghe có câu hỏi nghe hiểu,
 * đề viết, đề nói). Phần mà nội dung không còn xem được thì coi như không có; đề không còn phần nào thì không có trong danh
 * sách và 404.
 */
final class DeLuyen
{
    public const TEN_TOI_DA = 160;

    public const GIOI_THIEU_TOI_DA = 1000;

    public const PHUT_MIN = 5;

    public const PHUT_MAX = 240;

    public const PHAN_TOI_DA = 16;

    public const DIEM_MIN = 1;

    public const DIEM_MAX = 100;

    /** Giây cho phép nộp muộn sau hạn (mạng chậm). */
    public const GIA_HAN_GIAY = 60;

    /**
     * Giây cộng thêm vào hạn của lượt (đề thi thử đợt 26). Đồng hồ thật là đồng hồ từng phần thi ở app; hạn ở máy chủ chỉ để
     * chốt lượt bỏ dở, nên phải đủ rộng cho quãng nghỉ giữa các phần thi, lúc chờ AI chấm và bước tự chấm.
     */
    public const DU_GIAY = 1800;

    public const DANH_SACH_TOI_DA = 300;

    /** Thứ tự chuẩn của kỹ năng. */
    public const KY_NANG = ['read' => 'Đọc', 'listen' => 'Nghe', 'write' => 'Viết', 'speak' => 'Nói'];

    public const BANG = ['read' => 'reading_texts', 'listen' => 'listening_clips', 'write' => 'writing_tasks', 'speak' => 'speaking_tasks'];

    /** Nội dung người học xem được của một kỹ năng; bài nghe phải là bài thư viện có ít nhất một câu hỏi đã xuất bản. */
    public static function noiDung(string $skill): Builder
    {
        return match ($skill) {
            'read' => BaiDoc::thuVien(),
            'listen' => BaiNghe::thuVien()->whereExists(fn (Builder $q) => $q->from('listening_questions')
                ->whereColumn('listening_questions.clip_id', 'listening_clips.id')
                ->where('listening_questions.status', 'published')->whereNull('listening_questions.deleted_at')),
            'write' => DeViet::thuVien(),
            'speak' => DeNoi::thuVien(),
            default => DB::table('reading_texts')->whereRaw('1 = 0'),
        };
    }

    /**
     * Các phần mà nội dung còn xem được, xếp theo sort, id.
     *
     * @return list<array{id: int, skill: string, title: string, points: int, content_id: int}>
     */
    public static function cacPhan(int $setId): array
    {
        return self::cacPhanNhieu([$setId])[$setId] ?? [];
    }

    /**
     * Các phần của nhiều đề một lần (Đức–Anh đợt 8): một truy vấn exam_parts, mỗi kỹ năng một truy vấn tên nội dung.
     *
     * @param  list<int>  $setIds
     * @return array<int, list<array{id: int, skill: string, title: string, points: int, content_id: int}>>
     */
    public static function cacPhanNhieu(array $setIds): array
    {
        if ($setIds === []) {
            return [];
        }

        $phan = DB::table('exam_parts')->whereIn('set_id', $setIds)->orderBy('set_id')->orderBy('sort')->orderBy('id')->get();
        $ten = [];

        foreach (array_keys(self::KY_NANG) as $k) {
            $ids = $phan->where('skill', $k)->pluck('content_id')->map(fn ($i) => (int) $i)->unique()->values()->all();
            $ten[$k] = $ids === [] ? [] : self::noiDung($k)->whereIn('id', $ids)->pluck('title', 'id')->all();
        }

        $ra = [];

        foreach ($phan as $p) {
            $tenNoiDung = $ten[$p->skill][(int) $p->content_id] ?? null;

            if ($tenNoiDung === null) {
                continue;
            }

            $ra[(int) $p->set_id][] = [
                'id' => (int) $p->id, 'skill' => (string) $p->skill, 'title' => filled($p->title) ? (string) $p->title : (string) $tenNoiDung,
                'points' => (int) $p->points, 'content_id' => (int) $p->content_id,
            ];
        }

        return $ra;
    }

    /** Đề đã xuất bản, chưa xoá, đúng ngôn ngữ (chưa xét các phần). */
    public static function thuVien(): Builder
    {
        return DB::table('exam_sets')->where('status', 'published')->whereNull('deleted_at')->where('lang', NoiDung::LANG);
    }

    /** Đề người học xem được: có ít nhất một phần còn dùng được; không thì 404. */
    public static function lay(int $id): stdClass
    {
        $de = self::thuVien()->where('id', $id)->first();

        return $de !== null && self::cacPhan((int) $de->id) !== [] ? $de : abort(404);
    }

    /**
     * Kỹ năng có trong các phần, theo thứ tự chuẩn.
     *
     * @param  list<array{skill: string}>  $phan
     * @return list<string>
     */
    public static function kyNang(array $phan): array
    {
        $co = array_column($phan, 'skill');

        return array_values(array_filter(array_keys(self::KY_NANG), fn (string $k) => in_array($k, $co, true)));
    }

    /** Lỗi khi muốn xuất bản đề (ô status); không có lỗi thì null. */
    public static function loiXuatBan(?int $setId): ?string
    {
        return $setId === null || self::cacPhan($setId) === [] ? 'Thêm ít nhất một phần có nội dung đã xuất bản rồi mới xuất bản đề.' : null;
    }
}
