<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Testing\TestResponse;

// Mục tự kiểm 15: trang Liên hệ: gửi yêu cầu, xem, gửi thêm tin; yêu cầu của người khác 404; tối đa 5 mỗi ngày; khách không gửi.

beforeEach(function () {
    $this->seed();
    $this->user = User::factory()->create(['timezone' => 'Asia/Ho_Chi_Minh']);
    $this->actingAs($this->user);
});

function guiYeuCau(array $doi = []): TestResponse
{
    return test()->postJson('/api/v1/lien-he', $doi + ['subject' => 'Không nghe được audio', 'category' => 'bug', 'body' => "Bấm nút nghe không ra tiếng.\nMáy Android."]);
}

it('gửi yêu cầu: lưu yêu cầu và tin đầu tiên, email của người gửi; danh sách và trang xem', function () {
    $id = guiYeuCau()->assertCreated()->assertJsonPath('data.status', 'open')->assertJsonPath('data.messages.0.is_staff', false)->json('data.id');

    expect(DB::table('support_tickets')->where('id', $id)->first(['user_id', 'email', 'subject', 'category', 'status']))
        ->toEqual((object) ['user_id' => $this->user->id, 'email' => $this->user->email, 'subject' => 'Không nghe được audio', 'category' => 'bug', 'status' => 'open'])
        ->and(DB::table('support_messages')->where('ticket_id', $id)->value('body'))->toBe("Bấm nút nghe không ra tiếng.\nMáy Android.");

    $this->getJson('/api/v1/lien-he')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $id);
    $this->getJson('/api/v1/lien-he/'.$id)->assertOk()->assertJsonPath('data.subject', 'Không nghe được audio')->assertJsonCount(1, 'data.messages');
});

it('gửi thêm tin: thêm vào luồng, trạng thái về đang mở; yêu cầu đã đóng thì không gửi được', function () {
    $id = guiYeuCau()->json('data.id');
    DB::table('support_tickets')->where('id', $id)->update(['status' => 'pending']);

    $this->postJson("/api/v1/lien-he/{$id}/tin", ['body' => 'Đã thử lại, vẫn lỗi.'])->assertCreated()
        ->assertJsonPath('data.status', 'open')->assertJsonCount(2, 'data.messages');

    DB::table('support_tickets')->where('id', $id)->update(['status' => 'closed']);
    $this->postJson("/api/v1/lien-he/{$id}/tin", ['body' => 'Còn đó không?'])->assertUnprocessable()->assertJsonPath('code', 'lien_he_da_dong');
});

it('yêu cầu của người khác, mã không có: 404 ở cả ba đường; không thấy trong danh sách', function () {
    $this->actingAs(User::factory()->create());
    $id = guiYeuCau()->json('data.id');
    $this->actingAs($this->user);

    $this->getJson('/api/v1/lien-he/'.$id)->assertNotFound();
    $this->postJson("/api/v1/lien-he/{$id}/tin", ['body' => 'Chen vào'])->assertNotFound();
    $this->getJson('/api/v1/lien-he/999999')->assertNotFound();
    $this->getJson('/api/v1/lien-he')->assertOk()->assertJsonCount(0, 'data');
});

it('yêu cầu thứ 6 trong ngày bị chặn; sang ngày mới gửi được', function () {
    $this->travelTo(lucHoc('2026-12-01 22:00'));

    for ($i = 0; $i < 5; $i++) {
        guiYeuCau()->assertCreated();
    }

    guiYeuCau()->assertStatus(429)->assertJsonPath('code', 'lien_he_het_luot');
    $this->travelTo(lucHoc('2026-12-02 06:00'));
    guiYeuCau()->assertCreated();
});

it('chữ quá dài, toàn ký hiệu, loại lạ, thiếu chủ đề: 422, không ghi gì', function (array $doi) {
    guiYeuCau($doi)->assertUnprocessable();
    expect(DB::table('support_tickets')->count())->toBe(0);
})->with([
    'chủ đề dài' => [['subject' => str_repeat('a', 201)]],
    'nội dung dài' => [['body' => str_repeat('a', 2001)]],
    'toàn ký hiệu' => [['body' => '?!… 123 🙂']],
    'loại lạ' => [['category' => 'payment_x']],
    'thiếu chủ đề' => [['subject' => '   ']],
]);

it('khách xem thử: không gửi được, danh sách rỗng', function () {
    $this->actingAs(KhachXemThu::khach());

    guiYeuCau()->assertForbidden()->assertJsonPath('code', 'khach_khong_gui');
    $this->getJson('/api/v1/lien-he')->assertOk()->assertJsonCount(0, 'data');
});
