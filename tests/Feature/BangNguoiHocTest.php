<?php

use App\Models\User;
use App\Support\TaiKhoan\XoaTaiKhoan;
use App\Support\TaiKhoan\XuatDuLieu;
use Illuminate\Support\Facades\DB;

// Cổng G5 (docs/viec-cong-g5.md 1.7): mọi bảng có cột người học (user_id, owner_user_id) đều được xoá tài khoản xử lý và
// có mặt trong file tải dữ liệu, hoặc nằm trong danh sách ngoại lệ có lý do dưới đây. Bảng mới mà quên thì test này hỏng.

/** Bảng xoá tài khoản xử lý riêng (không qua BANG_XOA): lý do. */
const XOA_RIENG = [
    'cards' => 'thẻ tự viết (owner_user_id) xoá cùng nghĩa, câu ví dụ và chỗ trong bộ thẻ (xoaTheRieng)',
    'listening_clips' => 'đường dẫn nghe riêng (owner_user_id) xoá cùng câu và kết quả chép của mọi người trên bài đó',
    'listening_progress' => 'xoá theo user_id cùng lúc với đường dẫn riêng',
];

/** Bảng không có trong file tải dữ liệu: lý do. */
const KHONG_XUAT = [
    'data_requests' => 'sổ yêu cầu tải, xoá dữ liệu: việc của nhân viên, file tải chính là kết quả của nó',
    'ai_requests' => 'nhật ký gọi AI cho hạn mức và chi phí; đoạn trích bị xoá sau 30 ngày; câu hỏi và trả lời nằm ở ai_conversations, user_ai_lessons',
    'coupon_redemptions' => 'chưa dùng (G4); sổ sách đơn hàng',
    'leaderboard_weeks' => 'chưa dùng (G6)',
    'content_imports' => 'lượt nhập nội dung của nhân viên',
    'organization_members' => 'chưa dùng (lớp học, sau G4)',
    'classroom_members' => 'chưa dùng (lớp học, sau G4)',
    'assignment_progress' => 'chưa dùng (lớp học, sau G4)',
    'sessions' => 'phiên đăng nhập của Laravel, không phải dữ liệu học',
];

/** Phần của file tải dữ liệu viết riêng (không nằm trong XuatDuLieu::BANG): bảng → khoá trong JSON. */
const XUAT_RIENG = [
    'cards' => 'own_cards', 'listening_clips' => 'listening_links', 'listening_progress' => 'listening_progress', 'reading_progress' => 'reading_progress',
    'social_accounts' => 'social_accounts', 'support_tickets' => 'support_tickets', 'push_subscriptions' => 'push_devices', 'ai_conversations' => 'ai_conversations',
];

/** @return list<string> bảng có cột user_id hay owner_user_id, đọc từ database đang chạy */
function bangCoNguoiHoc(): array
{
    $driver = DB::connection()->getDriverName();

    if ($driver === 'sqlite') {
        return collect(DB::select("SELECT name FROM sqlite_master WHERE type = 'table'"))->pluck('name')
            ->filter(fn ($t) => collect(DB::select("PRAGMA table_info({$t})"))->pluck('name')->intersect(['user_id', 'owner_user_id'])->isNotEmpty())
            ->sort()->values()->all();
    }

    return DB::table('information_schema.columns')->where('table_schema', DB::connection()->getDatabaseName())
        ->whereIn('column_name', ['user_id', 'owner_user_id'])->selectRaw('table_name AS ten')->distinct()->pluck('ten')->sort()->values()->all();
}

it('mọi bảng có cột người học được xoá tài khoản xử lý (BANG_XOA, BANG_GIU hay xử lý riêng có lý do)', function () {
    $bang = bangCoNguoiHoc();
    $daXuLy = [...XoaTaiKhoan::BANG_XOA, ...XoaTaiKhoan::BANG_GIU, ...array_keys(XOA_RIENG)];

    expect($bang)->toContain('card_progress', 'exam_attempts')
        ->and(array_values(array_diff($bang, $daXuLy)))->toBe([]);
});

it('mọi bảng có cột người học có trong file tải dữ liệu, trừ danh sách không xuất có lý do', function () {
    $bang = bangCoNguoiHoc();
    $daXuat = [...array_keys(XuatDuLieu::BANG), ...array_keys(XUAT_RIENG)];

    expect(array_values(array_diff($bang, $daXuat, array_keys(KHONG_XUAT))))->toBe([]);
});

it('danh sách ngoại lệ không cũ: bảng nào ghi ở đây cũng còn và còn cột người học', function () {
    $bang = bangCoNguoiHoc();

    expect(array_values(array_diff([...array_keys(XOA_RIENG), ...array_keys(KHONG_XUAT), ...array_keys(XUAT_RIENG)], $bang)))->toBe([]);
});

it('file tải dữ liệu có đủ phần G5: bộ thẻ, thẻ tự viết, đường dẫn nghe, tiến độ nghe, đọc, bài viết, lượt nói, lượt làm đề, nhánh lộ trình', function () {
    $this->seed();
    $u = User::factory()->create();
    DB::table('user_courses')->insert(['user_id' => $u->id, 'course_id' => (int) DB::table('courses')->value('id'), 'track' => 'work', 'enrolled_at' => time()]);
    $this->actingAs($u);

    $json = $this->get('/api/v1/toi/du-lieu')->assertOk()->streamedContent();
    $d = json_decode($json, true);

    expect($d)->toHaveKeys(['decks', 'own_cards', 'listening_links', 'listening_progress', 'reading_progress', 'writing_submissions', 'speaking_attempts', 'exam_attempts', 'exam_part_results', 'user_courses'])
        ->and($d['user_courses'][0]['track'] ?? null)->toBe('work');
});
