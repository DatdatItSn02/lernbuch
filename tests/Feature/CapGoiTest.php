<?php

use App\Filament\Resources\NguoiHocs\Pages\ViewNguoiHoc;
use App\Http\Middleware\KhachXemThu;
use App\Models\Plan;
use App\Models\Subscription;
use App\Support\Goi\CapGoi;
use App\Support\Goi\Goi;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Livewire\Livewire;

// G4 tuần 1 (docs/viec-g4-tuan-1.md 1.6 c, mục tự kiểm 11): cấp và thu hồi gói bằng tay.

beforeEach(function () {
    $this->seed();
    $this->hoc = nguoiFree();
    $this->goi = fn (string $ma) => (int) Plan::query()->where('code', $ma)->value('id');
});

it('cấp 30 ngày ra dòng đúng; lần hai nối tiếp hạn cũ; trọn đời không có hạn; có nhật ký; route khoá mở ra', function () {
    $doc = taoBaiDoc(['level' => 3]);
    $this->actingAs($this->hoc)->getJson("/api/v1/doc/{$doc}")->assertForbidden();

    // Gọi API ở trên làm guard mặc định thành sanctum: ghi rõ guard web cho trang quản trị
    $this->actingAs($nv = nhanVien('support'), 'web');
    Livewire::test(ViewNguoiHoc::class, ['record' => $this->hoc->public_id])
        ->assertSee('Gói đang tính')
        ->callAction('cap-goi', data: ['goi' => ($this->goi)('premium_1m'), 'so_ngay' => 30, 'ghi_chu' => 'Tặng người beta'])
        ->assertHasNoActionErrors()->assertNotified('Đã cấp gói');

    $s = Subscription::query()->where('user_id', $this->hoc->id)->firstOrFail();
    expect($s->status)->toBe('active')->and($s->source)->toBe('admin')->and((int) $s->getAttribute('created_by'))->toBe($nv->id)
        ->and($s->ends_at - time())->toBeGreaterThan(30 * 86400 - 60)->toBeLessThanOrEqual(30 * 86400)
        ->and(dongNhatKy('subscription.grant')['actor_id'])->toBe($nv->id);

    $hai = CapGoi::cap($this->hoc, ($this->goi)('premium_12m'), 10, 'Thêm', $nv->id);
    expect($hai->ends_at)->toBe($s->ends_at + 10 * 86400);
    $tron = CapGoi::cap($this->hoc, ($this->goi)('lifetime'), null, 'Trọn đời', $nv->id);
    expect($tron->ends_at)->toBeNull()->and(Goi::cua($this->hoc)['code'])->toBe('lifetime');

    $this->actingAs($this->hoc)->getJson("/api/v1/doc/{$doc}")->assertOk();
});

it('lỗi khi cấp: thiếu ghi chú, số ngày 0, gói free, chỗ học trung tâm; nhân viên và khách xem thử không cấp được', function () {
    $nv = nhanVien('admin');
    $loi = fn (Closure $f) => expect($f)->toThrow(ValidationException::class);
    $loi(fn () => CapGoi::cap($this->hoc, ($this->goi)('premium_1m'), 30, '  ', $nv->id));
    $loi(fn () => CapGoi::cap($this->hoc, ($this->goi)('premium_1m'), 0, 'x', $nv->id));
    $loi(fn () => CapGoi::cap($this->hoc, ($this->goi)('premium_1m'), 3661, 'x', $nv->id));
    $loi(fn () => CapGoi::cap($this->hoc, ($this->goi)('free'), 30, 'x', $nv->id));
    $loi(fn () => CapGoi::cap($this->hoc, ($this->goi)('seat_12m'), 30, 'x', $nv->id));
    $loi(fn () => CapGoi::cap($nv, ($this->goi)('premium_1m'), 30, 'x', $nv->id));
    $loi(fn () => CapGoi::cap(KhachXemThu::khach(), ($this->goi)('premium_1m'), 30, 'x', $nv->id));
    expect(DB::table('subscriptions')->count())->toBe(0)->and(DB::table('audit_logs')->where('action', 'subscription.grant')->count())->toBe(0);
});

it('thu hồi: status revoked, canceled_at, lý do vào ghi chú, nhật ký; route lại 403; thiếu lý do báo lỗi', function () {
    $doc = taoBaiDoc(['level' => 3]);
    $id = capGoi($this->hoc, 'premium_1m', 30, ['note' => 'Tặng']);

    $this->actingAs(nhanVien('support'), 'web');
    Livewire::test(ViewNguoiHoc::class, ['record' => $this->hoc->public_id])
        ->callAction('thu-hoi-goi', data: ['dong' => $id, 'ly_do' => ''])->assertHasActionErrors(['ly_do']);
    Livewire::test(ViewNguoiHoc::class, ['record' => $this->hoc->public_id])
        ->callAction('thu-hoi-goi', data: ['dong' => $id, 'ly_do' => 'Cấp nhầm'])->assertHasNoActionErrors();

    $s = Subscription::query()->findOrFail($id);
    expect($s->status)->toBe('revoked')->and($s->canceled_at)->not->toBeNull()->and($s->note)->toBe('Tặng · Thu hồi: Cấp nhầm')
        ->and(dongNhatKy('subscription.revoke'))->not->toBeNull();
    $this->actingAs($this->hoc)->getJson("/api/v1/doc/{$doc}")->assertForbidden();
    expect(fn () => CapGoi::thuHoi($s, 'lần nữa', 1))->toThrow(ValidationException::class);
});

it('quyền: content_editor không vào được trang người học; support thấy nút cấp, chưa có gói thì không có nút thu hồi', function () {
    $this->actingAs(nhanVien('content_editor'))->get('/admin/nguoi-hoc/'.$this->hoc->public_id)->assertForbidden();

    $this->actingAs(nhanVien('support'));
    Livewire::test(ViewNguoiHoc::class, ['record' => $this->hoc->public_id])->assertActionVisible('cap-goi')->assertActionHidden('thu-hoi-goi');
});
