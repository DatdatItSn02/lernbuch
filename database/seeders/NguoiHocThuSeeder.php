<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use App\Support\Ai\CaiDatAi;
use App\Support\Ai\DanhSachThu;
use App\Support\Ai\DongYAi;
use App\Support\TaiKhoan\DongY;
use App\Support\TaiKhoan\XoaTaiKhoan;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Tài khoản thử cho test trình duyệt (Playwright) và máy dev, đã xác minh email: người học, và một nhân viên quản trị.
 * Chạy: php artisan db:seed --class=NguoiHocThuSeeder (sau db:seed để có vai trò). Không tạo gì trên máy chủ thật (APP_ENV=production).
 */
class NguoiHocThuSeeder extends Seeder
{
    public const EMAIL = 'nguoi-hoc@lernbuch.test';

    public const MAT_KHAU = 'thu-lernbuch-2026';

    /** Nhân viên thử (Quản trị cao nhất), chỉ có trên máy dev và CI. */
    public const EMAIL_QUAN_TRI = 'quan-tri-thu@lernbuch.test';

    /** Tài khoản riêng cho test trình duyệt có chấm thẻ: mỗi cỡ màn hình, mỗi test một tài khoản để tiến độ không lẫn nhau. */
    public const CO_MAN_HINH = ['may-tinh', 'dien-thoai'];

    /**
     * 1–3: phiên Flashcard (tests/e2e/hoc.spec.ts); 4–10: mỗi chế độ học một tài khoản (tests/e2e/che-do.spec.ts);
     * 11: học khi mất mạng (tests/e2e/pwa.spec.ts); 12, 13: AI (tests/e2e/ai.spec.ts); 14, 15: Hỏi AI (tests/e2e/hoi-ai.spec.ts);
     * 16: chấm phát âm (tests/e2e/phat-am.spec.ts); 17: báo lỗi, liên hệ, đã đọc (tests/e2e/ho-tro.spec.ts);
     * 18: chỉ dùng bàn phím ở các màn của G2 (tests/e2e/ban-phim-g2.spec.ts); 19: giao diện tiếng Anh (tests/e2e/tieng-anh.spec.ts);
     * 20: Cài đặt bổ sung, tạm ngưng, sổ tay câu sai của G3 tuần 5 (tests/e2e/tuan5.spec.ts);
     * 21: lọc theo tiến độ, dạng động từ, gợi ý tra từ của G3 tuần 6 (tests/e2e/tuan6.spec.ts; tiến độ mẫu ghi ở NoiDungThuSeeder::tienDoMau);
     * 22: mục tiêu ngày, Thành tích, nhắc học của G3 tuần 7 (tests/e2e/tuan7.spec.ts);
     * 23: tải dữ liệu, xoá tài khoản; 24: chưa đồng ý điều khoản phiên bản hiện tại (G3 tuần 8, tests/e2e/tuan8.spec.ts);
     * 25: học khi mất mạng, Sổ lỗi (G3 tuần 9, tests/e2e/tuan9.spec.ts; vài thẻ đã học ghi ở NoiDungThuSeeder::tienDoMau);
     * 26: bộ thẻ tự tạo, thẻ tự viết (G5 tuần 1, tests/e2e/g5-tuan1.spec.ts); 27: nghe chép chính tả (G5 tuần 3);
     * 28: Tải subtitle, AI chép lời thoại, AI rút từ (G5 tuần 4, tests/e2e/g5-tuan4.spec.ts);
     * 29: Bài đọc, đánh sao từ bảng tra (G5 tuần 5, tests/e2e/g5-tuan5.spec.ts);
     * 30: Bài viết theo đề, AI chấm (G5 tuần 6, tests/e2e/g5-tuan6.spec.ts);
     * 31: Bài nói theo đề, Azure và AI chấm (G5 tuần 7, tests/e2e/g5-tuan7.spec.ts).
     */
    public const SO_TAI_KHOAN_HOC = 48;

    /** Tài khoản xin xoá trong tests/e2e/tuan8.spec.ts; mỗi lần chạy seeder thì về bình thường (đang học, không yêu cầu dữ liệu nào). */
    public const TAI_KHOAN_XOA = [23];

    /** Tài khoản chưa đồng ý điều khoản (dải ở Hôm nay); mọi tài khoản thử khác được ghi đồng ý phiên bản hiện tại. */
    public const TAI_KHOAN_CHUA_DONG_Y = [24];

    /** Tài khoản của tests/e2e/tuan5.spec.ts và tuan6.spec.ts; mỗi lần chạy seeder thì xoá cài đặt, tiến độ thẻ, kết quả bài tập, số liệu ngày. */
    public const TAI_KHOAN_TUAN_5 = [20, 21];

    /** Tài khoản của tests/e2e/tuan7.spec.ts; mỗi lần chạy seeder thì xoá dữ liệu học, xu, huy hiệu, máy nhận thông báo, rồi đặt 400 xu. */
    public const TAI_KHOAN_TUAN_7 = [22];

    public const XU_TUAN_7 = 400;

    /** Tài khoản của tests/e2e/tuan9.spec.ts; mỗi lần chạy seeder thì xoá dữ liệu học, sổ tay, kết quả bài tập, bài đã đọc. */
    public const TAI_KHOAN_TUAN_9 = [25];

    /** Tài khoản của tests/e2e/g5-tuan1.spec.ts; mỗi lần chạy seeder thì xoá bộ thẻ, thẻ tự viết và dữ liệu học. */
    public const TAI_KHOAN_G5_TUAN_1 = [26];

    /** Tài khoản của tests/e2e/g5-tuan3.spec.ts; mỗi lần chạy seeder thì xoá đường dẫn nghe riêng và kết quả chép chính tả. */
    public const TAI_KHOAN_G5_TUAN_3 = [27];

    /**
     * Tài khoản của tests/e2e/g5-tuan4.spec.ts: dùng được AI ngay (gói Premium); mỗi lần chạy seeder thì xoá đường dẫn nghe riêng,
     * kết quả chép, bộ thẻ, thẻ tự viết và các dòng phụ đề video do tài khoản này tạo.
     */
    public const TAI_KHOAN_G5_TUAN_4 = [28];

    /** Tài khoản của tests/e2e/g5-tuan5.spec.ts; mỗi lần chạy seeder thì xoá tiến độ bài đọc và sổ tay (sao, ghi chú). */
    public const TAI_KHOAN_G5_TUAN_5 = [29];

    /** Tài khoản của tests/e2e/g5-tuan6.spec.ts: dùng được AI ngay (gói Premium); mỗi lần chạy seeder thì xoá bài viết của nó. */
    public const TAI_KHOAN_G5_TUAN_6 = [30];

    /** Tài khoản của tests/e2e/g5-tuan7.spec.ts: dùng được AI ngay (gói Premium); mỗi lần chạy seeder thì xoá lượt nói của nó. */
    public const TAI_KHOAN_G5_TUAN_7 = [31];

    /**
     * Tài khoản của tests/e2e/g5-tuan8.spec.ts: dùng được AI ngay (gói Premium); mỗi lần chạy seeder thì xoá lượt làm đề, bài
     * viết, lượt nói, tiến độ đọc của nó.
     */
    public const TAI_KHOAN_G5_TUAN_8 = [32];

    /**
     * Tài khoản của tests/e2e/g5-tuan9.spec.ts: dùng được AI ngay (gói Premium); mỗi lần chạy seeder thì xoá bài ngữ pháp đã
     * đọc, tiến độ đọc, và đặt nhánh lộ trình về theo mục tiêu.
     */
    public const TAI_KHOAN_G5_TUAN_9 = [33];

    /** Tài khoản của tests/e2e/g4-tuan2.spec.ts (màn Gói, dấu khoá): tài khoản học thường, không cần dọn gì. */
    public const TAI_KHOAN_G4_TUAN_2 = [34];

    /** Tài khoản của tests/e2e/g4-tuan3.spec.ts (mua gói): mỗi lần chạy seeder thì xoá đơn, giao dịch khớp đơn và gói mua của nó. */
    public const TAI_KHOAN_G4_TUAN_3 = [35];

    /** Tài khoản của tests/e2e/g4-tuan4.spec.ts (mua có mã giảm giá): dọn như tài khoản 35, thêm lượt dùng mã. */
    public const TAI_KHOAN_G4_TUAN_4 = [36];

    /** Tài khoản của tests/e2e/cong-mo-ban.spec.ts (bảng giá, dải báo trước, câu đồng ý mua): dọn như tài khoản 35. */
    public const TAI_KHOAN_CONG_MO_BAN = [37];

    /** Tài khoản của tests/e2e/tu-nghe-doc.spec.ts (lời thoại, phím tắt, bốn loại câu hỏi đọc, giải thích ở Quiz): Premium, xoá tiến độ đọc, nghe. */
    public const TAI_KHOAN_TU_NGHE_DOC = [38];

    /** Tài khoản của tests/e2e/khoa-hoc.spec.ts (Đức–Anh đợt 3): xoá tiến độ khối và lượt làm bài mỗi lần chạy. */
    public const TAI_KHOAN_KHOA_HOC = [39];

    /** Tài khoản của tests/e2e/doc-lernweb.spec.ts (Đức–Anh đợt 4): xoá tiến độ đọc mỗi lần chạy. */
    public const TAI_KHOAN_DOC_LERNWEB = [40];

    /** Tài khoản của tests/e2e/viet-lernweb.spec.ts (Đức–Anh đợt 5): xoá bài viết đã nộp mỗi lần chạy. */
    public const TAI_KHOAN_VIET_LERNWEB = [41];

    /** Tài khoản của tests/e2e/noi-lernweb.spec.ts (Đức–Anh đợt 6): AI dùng được, Premium; xoá lượt nói, lượt phát âm, tiến độ nói mỗi lần chạy. */
    public const TAI_KHOAN_NOI_LERNWEB = [42];

    /** Tài khoản của tests/e2e/de-luyen-chung-chi.spec.ts (Đức–Anh đợt 8): AI dùng được, Premium; xoá lượt đề, bài viết, tiến độ nói mỗi lần chạy. */
    public const TAI_KHOAN_DE_CHUNG_CHI = [43];

    /** Tài khoản của tests/e2e/nghe-khoa-hoc.spec.ts (Đức–Anh đợt 7a): Premium; xoá tiến độ nghe, khối khoá học, lượt làm bài mỗi lần chạy. */
    public const TAI_KHOAN_NGHE_KHOA_HOC = [44];

    /**
     * Tài khoản của tests/e2e/lo-trinh-hoc.spec.ts (lộ trình học đợt 1, số 45) và tests/e2e/hoc-bai.spec.ts (đợt 2, trình học từng bước, số 46), tests/e2e/xep-trinh-do.spec.ts (đợt 4, số 47):
     * người mới, xoá tiến độ khối, lượt làm bài và trình độ đã chọn mỗi lần chạy.
     */
    public const TAI_KHOAN_LO_TRINH_HOC = [45, 46, 47];

    /** Tài khoản của tests/e2e/che-do-thi.spec.ts (đề thi thử đợt 21; từ đợt 26 làm đề ở chế độ thi): Premium, không có AI; xoá lượt làm đề mỗi lần chạy. */
    public const TAI_KHOAN_TU_CHAM_DE = [48];

    /** Tài khoản dùng giao diện tiếng Anh; mỗi lần chạy seeder thì đặt lại ui_locale = en. */
    public const TAI_KHOAN_TIENG_ANH = [19];

    /** Tài khoản học nằm trong danh sách thử AI; mỗi lần chạy seeder thì xoá ngày sinh, đồng ý và nhật ký AI của chúng. */
    public const TAI_KHOAN_AI = [12, 13];

    /** Tài khoản dùng được AI ngay (người lớn, đã đồng ý); mỗi lần chạy seeder thì xoá dữ liệu AI của chúng. */
    public const TAI_KHOAN_AI_SAN = [14, 15, 16, 18];

    /** Tài khoản của test phát âm và hỗ trợ; mỗi lần chạy seeder thì xoá lượt chấm, báo lỗi, yêu cầu, dấu đã đọc của chúng. */
    public const TAI_KHOAN_HO_TRO = [16, 17, 18];

    public function run(): void
    {
        if (app()->isProduction()) {
            $this->command?->warn('Bỏ qua: không tạo tài khoản thử trên máy chủ thật.');

            return;
        }

        $this->datDongY($this->tao(self::EMAIL, 'Người học thử'), true);

        foreach (self::CO_MAN_HINH as $co) {
            for ($i = 1; $i <= self::SO_TAI_KHOAN_HOC; $i++) {
                $user = $this->tao(self::emailHoc($co, $i), "Học thử {$co} {$i}");

                if (in_array($i, self::TAI_KHOAN_AI, true)) {
                    $this->datLaiAi($user);
                }

                if (in_array($i, self::TAI_KHOAN_AI_SAN, true)) {
                    $this->datLaiAi($user);
                    $user->forceFill(['birth_date' => gmmktime(0, 0, 0, 1, 1, 1990)])->saveQuietly();
                    DongYAi::ghi($user, true);
                    $this->goiPremium($user);
                }

                if (in_array($i, self::TAI_KHOAN_HO_TRO, true)) {
                    $this->datLaiHoTro($user);
                }

                if (in_array($i, self::TAI_KHOAN_TUAN_5, true)) {
                    foreach (['user_settings', 'card_progress', 'user_exercise_stats', 'user_daily_stats', 'review_logs', 'exercise_runs'] as $bang) {
                        DB::table($bang)->where('user_id', $user->id)->delete();
                    }
                }

                if (in_array($i, self::TAI_KHOAN_TUAN_7, true)) {
                    foreach (['user_settings', 'card_progress', 'user_daily_stats', 'review_logs', 'study_sessions', 'coin_transactions', 'user_achievements', 'push_subscriptions'] as $bang) {
                        DB::table($bang)->where('user_id', $user->id)->delete();
                    }

                    DB::table('user_stats')->where('user_id', $user->id)->delete();
                    DB::table('user_stats')->insert(['user_id' => $user->id, 'coins_balance' => self::XU_TUAN_7, 'coins_total' => self::XU_TUAN_7, 'updated_at' => time()]);
                }

                if (in_array($i, self::TAI_KHOAN_TUAN_9, true)) {
                    foreach (['user_settings', 'card_progress', 'user_card_notes', 'review_logs', 'study_sessions', 'user_daily_stats', 'exercise_runs', 'user_exercise_stats', 'user_lesson_progress', 'user_block_progress'] as $bang) {
                        DB::table($bang)->where('user_id', $user->id)->delete();
                    }
                }

                if (in_array($i, self::TAI_KHOAN_G5_TUAN_1, true)) {
                    XoaTaiKhoan::xoaBoVaTheRieng((int) $user->id);
                    foreach (['card_progress', 'review_logs', 'study_sessions', 'user_daily_stats'] as $bang) {
                        DB::table($bang)->where('user_id', $user->id)->delete();
                    }
                }

                if (in_array($i, self::TAI_KHOAN_G5_TUAN_4, true)) {
                    $this->datLaiAi($user);
                    $user->forceFill(['birth_date' => gmmktime(0, 0, 0, 1, 1, 1990)])->saveQuietly();
                    DongYAi::ghi($user, true);
                    $this->goiPremium($user);
                    XoaTaiKhoan::xoaBoVaTheRieng((int) $user->id);
                    DB::table('video_subtitles')->where('created_by', $user->id)->delete();
                }

                if (in_array($i, [...self::TAI_KHOAN_G5_TUAN_6, ...self::TAI_KHOAN_G5_TUAN_7, ...self::TAI_KHOAN_G5_TUAN_8, ...self::TAI_KHOAN_G5_TUAN_9], true)) {
                    $this->datLaiAi($user);
                    $user->forceFill(['birth_date' => gmmktime(0, 0, 0, 1, 1, 1990)])->saveQuietly();
                    DongYAi::ghi($user, true);
                    $this->goiPremium($user);
                    DB::table('writing_submissions')->where('user_id', $user->id)->delete();
                    DB::table('speaking_attempts')->where('user_id', $user->id)->delete();
                }

                if (in_array($i, [...self::TAI_KHOAN_G4_TUAN_3, ...self::TAI_KHOAN_G4_TUAN_4, ...self::TAI_KHOAN_CONG_MO_BAN], true)) {
                    DB::table('coupon_redemptions')->where('user_id', $user->id)->delete();
                    $don = DB::table('orders')->where('user_id', $user->id)->pluck('id')->all();
                    DB::table('payments')->whereIn('order_id', $don)->delete();
                    DB::table('subscriptions')->where('user_id', $user->id)->where('source', 'order')->delete();
                    DB::table('orders')->whereIn('id', $don)->delete();
                }

                if (in_array($i, self::TAI_KHOAN_G5_TUAN_9, true)) {
                    DB::table('user_lesson_progress')->where('user_id', $user->id)->delete();
                    DB::table('reading_progress')->where('user_id', $user->id)->delete();
                    DB::table('user_courses')->where('user_id', $user->id)->update(['track' => null]);
                }

                if (in_array($i, self::TAI_KHOAN_DOC_LERNWEB, true)) {
                    DB::table('reading_progress')->where('user_id', $user->id)->delete();
                }

                if (in_array($i, self::TAI_KHOAN_NOI_LERNWEB, true)) {
                    $this->datLaiAi($user);
                    $user->forceFill(['birth_date' => gmmktime(0, 0, 0, 1, 1, 1990)])->saveQuietly();
                    DongYAi::ghi($user, true);
                    $this->goiPremium($user);
                    foreach (['speaking_attempts', 'pronunciation_attempts', 'user_speaking_progress'] as $bang) {
                        DB::table($bang)->where('user_id', $user->id)->delete();
                    }
                }

                if (in_array($i, self::TAI_KHOAN_NGHE_KHOA_HOC, true)) {
                    $this->goiPremium($user);
                    foreach (['listening_progress', 'user_block_progress', 'exercise_runs'] as $bang) {
                        DB::table($bang)->where('user_id', $user->id)->delete();
                    }
                }

                if (in_array($i, self::TAI_KHOAN_DE_CHUNG_CHI, true)) {
                    $this->datLaiAi($user);
                    $user->forceFill(['birth_date' => gmmktime(0, 0, 0, 1, 1, 1990)])->saveQuietly();
                    DongYAi::ghi($user, true);
                    $this->goiPremium($user);
                    $luot = DB::table('exam_attempts')->where('user_id', $user->id)->pluck('id');
                    DB::table('exam_part_results')->whereIn('attempt_id', $luot)->delete();
                    foreach (['exam_attempts', 'writing_submissions', 'user_speaking_progress'] as $bang) {
                        DB::table($bang)->where('user_id', $user->id)->delete();
                    }
                }

                if (in_array($i, self::TAI_KHOAN_TU_CHAM_DE, true)) {
                    $this->goiPremium($user);
                    DB::table('exam_part_results')->where('user_id', $user->id)->delete();
                    DB::table('exam_attempts')->where('user_id', $user->id)->delete();
                }

                if (in_array($i, self::TAI_KHOAN_VIET_LERNWEB, true)) {
                    DB::table('writing_submissions')->where('user_id', $user->id)->delete();
                    $this->goiPremium($user);
                }

                if (in_array($i, self::TAI_KHOAN_LO_TRINH_HOC, true)) {
                    DB::table('user_block_progress')->where('user_id', $user->id)->delete();
                    DB::table('exercise_runs')->where('user_id', $user->id)->delete();
                    // Lộ trình học đợt 3: điểm đạt của bài tự kiểm tính trên thống kê từng câu
                    DB::table('user_exercise_stats')->where('user_id', $user->id)->delete();
                    DB::table('user_courses')->where('user_id', $user->id)->update(['placement_level' => null]);
                }

                if (in_array($i, self::TAI_KHOAN_KHOA_HOC, true)) {
                    DB::table('user_block_progress')->where('user_id', $user->id)->delete();
                    DB::table('exercise_runs')->where('user_id', $user->id)->delete();
                    DB::table('user_courses')->where('user_id', $user->id)->update(['placement_level' => null]);
                }

                if (in_array($i, self::TAI_KHOAN_TU_NGHE_DOC, true)) {
                    $this->goiPremium($user);
                    DB::table('reading_progress')->where('user_id', $user->id)->delete();
                    DB::table('listening_progress')->where('user_id', $user->id)->delete();
                }

                if (in_array($i, self::TAI_KHOAN_G5_TUAN_8, true)) {
                    DB::table('exam_attempts')->where('user_id', $user->id)->delete();
                    DB::table('exam_part_results')->where('user_id', $user->id)->delete();
                    DB::table('reading_progress')->where('user_id', $user->id)->delete();
                }

                if (in_array($i, self::TAI_KHOAN_G5_TUAN_5, true)) {
                    DB::table('reading_progress')->where('user_id', $user->id)->delete();
                    DB::table('user_card_notes')->where('user_id', $user->id)->delete();
                }

                if (in_array($i, [...self::TAI_KHOAN_G5_TUAN_3, ...self::TAI_KHOAN_G5_TUAN_4], true)) {
                    $nghe = DB::table('listening_clips')->where('owner_user_id', $user->id)->pluck('id');
                    DB::table('listening_segments')->whereIn('clip_id', $nghe)->delete();
                    DB::table('listening_clips')->whereIn('id', $nghe)->delete();
                    DB::table('listening_progress')->where('user_id', $user->id)->delete();
                }

                if (in_array($i, self::TAI_KHOAN_TIENG_ANH, true)) {
                    $user->forceFill(['ui_locale' => 'en'])->saveQuietly();
                }

                if (in_array($i, self::TAI_KHOAN_XOA, true)) {
                    $user->forceFill(['status' => 'active', 'deletion_requested_at' => null])->saveQuietly();
                    DB::table('data_requests')->where('user_id', $user->id)->delete();
                }

                $this->datDongY($user, ! in_array($i, self::TAI_KHOAN_CHUA_DONG_Y, true));
            }
        }

        // AI bật cho danh sách thử (AI giả trên máy dev và CI, AI_DRIVER=fake)
        // Trần hệ thống nới rộng: test trình duyệt chạy song song nhiều lượt hỏi AI giả
        // G5 tuần 4: bật AI chép lời thoại cho test trình duyệt (tests/e2e/g5-tuan4.spec.ts)
        CaiDatAi::luu(['enabled' => true, 'audience' => 'testers', 'rpm_cap' => 1000, 'rpd_cap' => 100000, 'transcribe_enabled' => true], null);

        // Nhân viên thử cho test trình duyệt trang quản trị (tests/e2e/quan-tri.spec.ts); vai trò có sau khi chạy seed.sql
        $quanTri = $this->tao(self::EMAIL_QUAN_TRI, 'Quản trị thử');
        $quanTri->forceFill(['is_staff' => true])->save();

        if (Role::query()->where('name', 'super_admin')->where('guard_name', 'web')->exists()) {
            $quanTri->syncRoles(['super_admin']);
        }
    }

    /** Email tài khoản học thử, vd hoc-may-tinh-1@lernbuch.test (tests/e2e/phien.ts ghép cùng cách). */
    public static function emailHoc(string $coManHinh, int $so): string
    {
        return "hoc-{$coManHinh}-{$so}@lernbuch.test";
    }

    /** Đồng ý điều khoản (G3 tuần 8): $co = true thì có đủ đồng ý phiên bản hiện tại (thêm nếu thiếu), false thì xoá đồng ý điều khoản. */
    private function datDongY(User $user, bool $co): void
    {
        if (! $co) {
            DB::table('consents')->where('user_id', $user->id)->whereIn('kind', DongY::LOAI)->delete();
        } elseif (! DongY::daDongY($user)) {
            DongY::ghi($user, DongY::LOAI, 'admin');
        }
    }

    /** Về lại lúc chưa khai ngày sinh, chưa đồng ý AI, chưa hỏi AI lần nào; vẫn trong danh sách thử. */
    private function datLaiAi(User $user): void
    {
        $user->forceFill(['birth_date' => null])->saveQuietly();
        DB::table('consents')->where('user_id', $user->id)->where('kind', DongYAi::LOAI)->delete();
        DB::table('ai_requests')->where('user_id', $user->id)->delete();
        $cuoc = DB::table('ai_conversations')->where('user_id', $user->id)->pluck('id');
        DB::table('ai_messages')->whereIn('conversation_id', $cuoc)->delete();
        DB::table('ai_conversations')->where('user_id', $user->id)->delete();
        DB::table('user_ai_lessons')->where('user_id', $user->id)->delete();
        DB::table('writing_submissions')->where('user_id', $user->id)->delete();
        DanhSachThu::dat($user, true);
    }

    /** Xoá lượt chấm phát âm, báo lỗi, yêu cầu Liên hệ (cả tin) và dấu đã đọc bài ngữ pháp. */
    private function datLaiHoTro(User $user): void
    {
        DB::table('pronunciation_attempts')->where('user_id', $user->id)->delete();
        DB::table('content_reports')->where('user_id', $user->id)->delete();
        $yeuCau = DB::table('support_tickets')->where('user_id', $user->id)->pluck('id');
        DB::table('support_messages')->whereIn('ticket_id', $yeuCau)->delete();
        DB::table('support_tickets')->whereIn('id', $yeuCau)->delete();
        DB::table('user_lesson_progress')->where('user_id', $user->id)->delete();
        DB::table('user_block_progress')->where('user_id', $user->id)->delete();
    }

    /** Gói Premium cấp tay (50 lượt AI mỗi ngày, gói free chỉ 3): test trình duyệt hỏi AI nhiều lượt. */
    private function goiPremium(User $user): void
    {
        $goi = DB::table('plans')->where('code', 'premium_12m')->value('id');

        if ($goi === null) {
            return;
        }

        DB::table('subscriptions')->updateOrInsert(
            ['user_id' => $user->id, 'source' => 'admin', 'note' => 'tài khoản thử AI'],
            ['plan_id' => (int) $goi, 'status' => 'active', 'starts_at' => now()->getTimestamp() - 60, 'ends_at' => null, 'created_at' => now()->getTimestamp()],
        );
    }

    private function tao(string $email, string $ten): User
    {
        $user = User::query()->firstOrNew(['email' => $email]);
        $user->forceFill([
            'name' => $ten,
            'password' => self::MAT_KHAU,
            'email_verified_at' => now(),
        ])->save();

        return $user;
    }
}
