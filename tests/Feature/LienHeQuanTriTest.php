<?php

use App\Filament\Resources\HoTros\Pages\ListHoTros;
use App\Filament\Resources\HoTros\Pages\ViewHoTro;
use App\Models\SupportTicket;
use App\Models\User;
use App\Notifications\TraLoiHoTro;
use App\Support\HoTro\LienHe;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Livewire\Livewire;

// Yêu cầu hỗ trợ trong trang quản trị: quyền tickets.handle, trả lời (gửi email), xong, đóng, mở lại, nhật ký không chứa thư.

beforeEach(function () {
    $this->seed();
    $this->nguoiHoc = User::factory()->create(['email' => 'hoc-vien@example.com']);
    // Tạo thẳng, không qua API: gọi API làm guard mặc định thành sanctum, actingAs sau đó không đổi người của guard web (nhật ký đọc guard web)
    $this->id = LienHe::gui($this->nguoiHoc, ['subject' => 'Quên cách đổi mật khẩu', 'category' => 'account', 'body' => 'Đổi mật khẩu ở đâu?'])->id;
});

it('thiếu tickets.handle thì 403; support và admin vào được', function () {
    foreach (['/admin/ho-tro', '/admin/ho-tro/'.$this->id] as $trang) {
        $this->actingAs(User::factory()->create())->get($trang)->assertForbidden();
        $this->actingAs(nhanVien('content_editor'))->get($trang)->assertForbidden();
        $this->actingAs(nhanVien('support'))->get($trang)->assertOk();
        $this->actingAs(nhanVien('admin'))->get($trang)->assertOk()->assertSee($trang === '/admin/ho-tro' ? 'Quên cách đổi mật khẩu' : 'Đổi mật khẩu ở đâu?');
    }
});

it('Trả lời: ghi tin của nhân viên, chờ người học, gửi đúng một thư tới đúng địa chỉ, người học thấy câu trả lời', function () {
    Notification::fake();
    $nv = nhanVien('support', ['name' => 'Tên Nhân Viên Bí Mật']);
    $this->actingAs($nv);

    Livewire::test(ViewHoTro::class, ['record' => $this->id])->callAction('tra-loi', data: ['noi_dung' => "Vào Cài đặt, mục Tài khoản.\nCảm ơn bạn."]);

    $t = SupportTicket::query()->findOrFail($this->id);
    expect($t->status)->toBe('pending')->and($t->last_reply_at)->not->toBeNull()
        ->and(DB::table('support_messages')->where('ticket_id', $this->id)->where('is_staff', 1)->value('author_id'))->toBe($nv->id);

    Notification::assertSentTo($this->nguoiHoc, TraLoiHoTro::class, function (TraLoiHoTro $n) {
        $thu = $n->toMail($this->nguoiHoc);

        return str_contains(implode("\n", $thu->introLines), 'Vào Cài đặt, mục Tài khoản.')
            && $thu->actionUrl === url('/app/lien-he/'.$this->id)
            && str_contains((string) $thu->subject, 'Quên cách đổi mật khẩu');
    });
    Notification::assertSentTimes(TraLoiHoTro::class, 1);

    $this->actingAs($this->nguoiHoc);
    $tra = $this->getJson('/api/v1/lien-he/'.$this->id)->assertOk()->assertJsonPath('data.status', 'pending')
        ->assertJsonPath('data.messages.1.is_staff', true)->assertJsonPath('data.messages.1.body', "Vào Cài đặt, mục Tài khoản.\nCảm ơn bạn.");
    expect($tra->getContent())->not->toContain('Tên Nhân Viên Bí Mật')->not->toContain('author_id');

    $nk = dongNhatKy('ho_tro.tra_loi');
    expect((string) $nk['changes'])->not->toContain('Cài đặt');
});

it('Trả lời rỗng báo lỗi ở ô; Đã xong, Đóng, Mở lại đổi trạng thái và ghi nhật ký', function () {
    Notification::fake();
    $this->actingAs(nhanVien('support'));

    Livewire::test(ViewHoTro::class, ['record' => $this->id])->callAction('tra-loi', data: ['noi_dung' => ''])->assertHasActionErrors(['noi_dung']);
    Notification::assertNothingSent();

    Livewire::test(ViewHoTro::class, ['record' => $this->id])->callAction('xong');
    expect(SupportTicket::query()->find($this->id)?->status)->toBe('solved');
    dongNhatKy('ho_tro.xong');

    Livewire::test(ViewHoTro::class, ['record' => $this->id])->callAction('dong');
    expect(SupportTicket::query()->find($this->id)?->status)->toBe('closed');
    dongNhatKy('ho_tro.dong');

    Livewire::test(ViewHoTro::class, ['record' => $this->id])->assertActionHidden('tra-loi')->callAction('mo-lai');
    expect(SupportTicket::query()->find($this->id)?->status)->toBe('open');
    dongNhatKy('ho_tro.mo_lai');
});

it('bảng mặc định hiện yêu cầu đang mở và chờ người học, không hiện đã đóng', function () {
    $dong = SupportTicket::query()->create(['user_id' => $this->nguoiHoc->id, 'email' => 'a@example.com', 'subject' => 'Cũ', 'status' => 'closed']);
    $this->actingAs(nhanVien('support'));

    Livewire::test(ListHoTros::class)->assertCanSeeTableRecords([SupportTicket::query()->find($this->id)])->assertCanNotSeeTableRecords([$dong]);
});
