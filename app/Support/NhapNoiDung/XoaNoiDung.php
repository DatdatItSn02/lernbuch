<?php

namespace App\Support\NhapNoiDung;

use App\Support\AmThanh;
use App\Support\QuanTri\DoViecHoc;
use App\Support\QuanTri\KiemTraChatLuong;
use App\Support\TrangChu;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

/**
 * Xoá sạch kho nội dung (từ vựng, ngữ pháp, bài tập, nghe, đọc, viết, nói, đề luyện, lộ trình, nguồn, lịch sử nhập) cùng
 * dữ liệu học trỏ tới nội dung, để nhập lại toàn bộ từ đầu (lệnh app:xoa-noi-dung, người dùng yêu cầu 14/12/2026).
 * Giữ: tài khoản, gói, đơn, khung (languages, courses, card_collections), trang, thông báo, huy hiệu, prompt AI, ảnh mỗi
 * ngày, số liệu tổng của người học (user_stats, user_daily_stats, xu). Xoá hẳn, không xoá mềm: bộ nhập so khớp thẻ chưa
 * xoá theo card_key, còn khoá uq_cards_key tính cả dòng đã xoá mềm, nên dòng xoá mềm làm lần nhập lại hỏng.
 */
final class XoaNoiDung
{
    public const XAC_NHAN = 'xoa-het';

    /** Bảng nội dung: xoá hết dòng (kể cả thẻ riêng và bài nghe riêng của người học). */
    public const NOI_DUNG = [
        'topics', 'cards', 'card_translations', 'card_examples', 'card_relations', 'word_forms', 'verbs', 'content_translations',
        'grammar_chapters', 'grammar_lessons', 'grammar_lesson_links', 'exercise_sets', 'exercises',
        'listening_clips', 'listening_segments', 'listening_questions', 'video_subtitles', 'reading_texts', 'reading_questions',
        'writing_tasks', 'speaking_tasks', 'exam_sets', 'exam_parts', 'path_modules', 'path_items',
        'content_sources', 'content_imports', 'content_import_items', 'content_revisions', 'media_assets',
    ];

    /** Dữ liệu học trỏ tới nội dung: xoá hết dòng. */
    public const HOC = [
        'card_progress', 'review_logs', 'user_card_notes', 'search_history', 'pronunciation_attempts',
        'user_lesson_progress', 'exercise_runs', 'user_exercise_stats', 'listening_progress', 'reading_progress',
        'writing_submissions', 'speaking_attempts', 'exam_attempts', 'exam_part_results', 'study_sessions', 'user_ai_lessons',
        'content_reports', 'decks', 'deck_cards', 'assignments', 'assignment_progress',
    ];

    /** Bảng học có cột user_id: dùng để đếm người có dữ liệu học. */
    private const HOC_CO_NGUOI = [
        'card_progress', 'review_logs', 'user_card_notes', 'search_history', 'pronunciation_attempts', 'user_lesson_progress',
        'exercise_runs', 'user_exercise_stats', 'listening_progress', 'reading_progress', 'writing_submissions',
        'speaking_attempts', 'exam_attempts', 'study_sessions', 'user_ai_lessons', 'content_reports',
    ];

    /** Thư mục con của thư mục audio dùng chung có thể xoá: các giọng đọc (AmThanh::MAU_GIONG) và bài nghe. */
    public const THU_MUC_NGHE = 'nghe';

    /** @return array<string, int> số dòng của mọi bảng sẽ xoá, và user_courses.current_topic_id còn giá trị */
    public static function dem(): array
    {
        $so = [];

        foreach ([...self::NOI_DUNG, ...self::HOC] as $bang) {
            $so[$bang] = DB::table($bang)->count();
        }

        $so['user_courses.current_topic_id'] = DB::table('user_courses')->whereNotNull('current_topic_id')->count();

        return $so;
    }

    /** @return array{the_rieng: int, bai_nghe_rieng: int} */
    public static function demCuaNguoiHoc(): array
    {
        return [
            'the_rieng' => DB::table('cards')->whereNotNull('owner_user_id')->count(),
            'bai_nghe_rieng' => DB::table('listening_clips')->whereNotNull('owner_user_id')->count(),
        ];
    }

    /**
     * Người có dữ liệu học sắp bị xoá: tổng, tài khoản thử (@lernbuch.test), nhân viên, còn lại, và số "còn lại" hoạt động
     * trong 30 ngày qua. Không in email.
     *
     * @return array{tong_tai_khoan: int, co_du_lieu: int, thu: int, nhan_vien: int, khac: int, khac_30_ngay: int}
     */
    public static function nguoi(): array
    {
        $ids = [];

        foreach (self::HOC_CO_NGUOI as $bang) {
            foreach (DB::table($bang)->distinct()->pluck('user_id') as $id) {
                $ids[(int) $id] = true;
            }
        }

        foreach (DB::table('cards')->whereNotNull('owner_user_id')->distinct()->pluck('owner_user_id') as $id) {
            $ids[(int) $id] = true;
        }

        foreach (DB::table('listening_clips')->whereNotNull('owner_user_id')->distinct()->pluck('owner_user_id') as $id) {
            $ids[(int) $id] = true;
        }

        foreach (DB::table('decks')->where('owner_type', 'user')->whereNotNull('owner_id')->distinct()->pluck('owner_id') as $id) {
            $ids[(int) $id] = true;
        }

        $thu = $nhanVien = $khac = $khac30 = 0;
        $moc = now()->getTimestamp() - 30 * 86400;

        foreach (array_chunk(array_keys($ids), 500) as $lo) {
            foreach (DB::table('users')->whereIn('id', $lo)->get(['email', 'is_staff', 'last_active_at']) as $u) {
                if (str_ends_with(mb_strtolower((string) $u->email), '@lernbuch.test')) {
                    $thu++;
                } elseif ((int) $u->is_staff === 1) {
                    $nhanVien++;
                } else {
                    $khac++;
                    $khac30 += (int) $u->last_active_at >= $moc ? 1 : 0;
                }
            }
        }

        return [
            'tong_tai_khoan' => DB::table('users')->count(),
            'co_du_lieu' => count($ids),
            'thu' => $thu,
            'nhan_vien' => $nhanVien,
            'khac' => $khac,
            'khac_30_ngay' => $khac30,
        ];
    }

    /** Thư mục audio dùng chung (trên máy chủ: public/audio nối tới shared/audio). */
    public static function thuMucAudio(): string
    {
        return AmThanh::thuMuc();
    }

    /** Mục được xoá: thư mục tên giọng đọc hoặc "nghe" (không phải link), và file đánh dấu của bộ giọng Lernbuch (hết file thì tắt luôn). */
    public static function duocXoa(string $duong): bool
    {
        $ten = basename($duong);

        if (is_link($duong)) {
            return false;
        }

        return is_dir($duong) ? $ten === self::THU_MUC_NGHE || preg_match(AmThanh::MAU_GIONG, $ten) === 1
            : $ten === AmThanh::DAU_BO_GIONG && is_file($duong);
    }

    /**
     * Từng mục ở gốc thư mục audio: số file, dung lượng, có xoá không. Rỗng khi không có thư mục audio.
     *
     * @return array<string, array{tep: int, byte: int, xoa: bool}>
     */
    public static function demAudio(): array
    {
        $goc = self::thuMucAudio();

        if (! is_dir($goc)) {
            return [];
        }

        $kq = [];

        foreach (scandir($goc) ?: [] as $ten) {
            if ($ten === '.' || $ten === '..') {
                continue;
            }

            $duong = $goc.'/'.$ten;
            $tep = $byte = 0;

            if (is_dir($duong) && ! is_link($duong)) {
                foreach (File::allFiles($duong, true) as $f) {
                    $tep++;
                    $byte += (int) $f->getSize();
                }
            } elseif (is_file($duong)) {
                $tep = 1;
                $byte = (int) filesize($duong);
            }

            $kq[$ten] = ['tep' => $tep, 'byte' => $byte, 'xoa' => self::duocXoa($duong)];
        }

        ksort($kq);

        return $kq;
    }

    /**
     * Xoá mọi dòng của các bảng trong một transaction, bỏ chủ đề đang học ở user_courses, ghi một dòng nhật ký.
     *
     * @return array<string, int> số dòng đã xoá (đã đổi) theo bảng
     */
    public static function xoaBang(): array
    {
        return DB::transaction(function (): array {
            $da = [];

            foreach ([...self::NOI_DUNG, ...self::HOC] as $bang) {
                $da[$bang] = DB::table($bang)->delete();
            }

            $da['user_courses.current_topic_id'] = DB::table('user_courses')->whereNotNull('current_topic_id')->update(['current_topic_id' => null]);

            DB::table('audit_logs')->insert([
                'actor_id' => null,
                'action' => 'noi_dung.xoa_het',
                'changes' => json_encode(['before' => array_filter($da)], JSON_UNESCAPED_UNICODE),
                'created_at' => now()->getTimestamp(),
            ]);

            return $da;
        });
    }

    /** @return array{thu_muc: int, tep: int} số thư mục con và số file đã xoá */
    public static function xoaAudio(): array
    {
        $da = ['thu_muc' => 0, 'tep' => 0];

        foreach (self::demAudio() as $ten => $muc) {
            if (! $muc['xoa']) {
                continue;
            }

            $duong = self::thuMucAudio().'/'.$ten;

            if (is_dir($duong) && File::deleteDirectory($duong)) {
                $da['thu_muc']++;
                $da['tep'] += $muc['tep'];
            } elseif (is_file($duong) && File::delete($duong)) {
                $da['tep']++;
            }
        }

        return $da;
    }

    /** Bỏ các số liệu đang nhớ có tính từ nội dung (trang chủ, kiểm tra chất lượng, tổng quan, đo việc học). */
    public static function quenBoNho(): void
    {
        foreach ([TrangChu::KHOA_NHO, KiemTraChatLuong::KHOA_CHUA_DICH, DoViecHoc::KHOA_NHO, 'tong-quan:thieu-audio'] as $khoa) {
            Cache::forget($khoa);
        }
    }
}
