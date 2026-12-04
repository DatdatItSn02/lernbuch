<?php

use App\Filament\Pages\TrangCongKhai;
use App\Filament\Resources\NguPhaps\Pages\EditNguPhap;
use App\Models\Role;
use App\Models\User;
use App\Support\CongKhai\CongKhai;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;

// G5 tuần 2, mục tự kiểm 8: trang quản trị "Trang công khai" và ô "Hiện đủ bài" ở bài ngữ pháp.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao()->taoLuyenTap();
});

it('chỉ quản trị cao nhất mở được trang; vai trò khác và người học 403', function () {
    $this->actingAs(nhanVien(Role::CAO_NHAT))->get('/admin/trang-cong-khai')->assertOk()->assertSee('data-trang-thai="tat"', false);
    $this->actingAs(nhanVien('admin'))->get('/admin/trang-cong-khai')->assertForbidden();
    $this->actingAs(nhanVien('content_editor'))->get('/admin/trang-cong-khai')->assertForbidden();
    $this->actingAs(User::factory()->create())->get('/admin/trang-cong-khai')->assertForbidden();
});

it('bật, tắt: ghi settings có người sửa và nhật ký; trang có hiệu lực ngay', function () {
    $cao = nhanVien(Role::CAO_NHAT, ['name' => 'Quản trị Đạt']);
    $this->actingAs($cao, 'web');
    $duong = '/vi/wort/'.CongKhai::khoaThe($this->m->the['das Brot'], 'das Brot');

    Livewire::test(TrangCongKhai::class)->assertActionHasLabel('doi', 'Bật trang công khai')->callAction('doi')->assertNotified('Đã bật trang công khai');
    expect(CongKhai::bat())->toBeTrue()
        ->and((int) DB::table('settings')->where('name', CongKhai::TEN)->value('updated_by'))->toBe($cao->id)
        ->and(CongKhai::lanSuaCuoi()['ten'] ?? null)->toBe('Quản trị Đạt');
    expect(json_decode((string) dongNhatKy('setting.update')['changes'], true))
        ->toEqual(['before' => [CongKhai::TEN => false], 'after' => [CongKhai::TEN => true]]);
    $this->get($duong)->assertOk();

    Livewire::test(TrangCongKhai::class)->assertActionHasLabel('doi', 'Tắt trang công khai')->callAction('doi')->assertNotified('Đã tắt trang công khai');
    expect(CongKhai::bat())->toBeFalse()->and(DB::table('audit_logs')->where('action', 'setting.update')->count())->toBe(2);
    $this->get($duong)->assertNotFound();
});

it('Mở đủ các bài A1: chỉ bài level 1, báo đúng số; bấm lần hai báo không còn bài; có nhật ký', function () {
    $cao = nhanVien(Role::CAO_NHAT);
    $this->actingAs($cao, 'web');
    $a1 = DB::table('grammar_lessons')->where('level', 1)->whereNull('deleted_at')->count();
    expect($a1)->toBeGreaterThan(0);

    Livewire::test(TrangCongKhai::class)->callAction('moA1')->assertNotified("Đã mở đủ {$a1} bài A1");
    expect(DB::table('grammar_lessons')->where('level', 1)->where('is_public', 0)->count())->toBe(0)
        ->and(DB::table('grammar_lessons')->where(fn ($q) => $q->whereNull('level')->orWhere('level', '>', 1))->where('is_public', 1)->count())->toBe(0)
        ->and(json_decode((string) dongNhatKy('cong_khai.mo_a1')['changes'], true)['after']['so_bai'] ?? null)->toBe($a1);

    Livewire::test(TrangCongKhai::class)->callAction('moA1')->assertNotified('Không có bài A1 nào cần mở');
});

it('lưu bằng người không phải quản trị cao nhất: ném lỗi, không ghi gì', function () {
    $admin = nhanVien('admin');
    $this->actingAs($admin, 'web');

    expect(fn () => CongKhai::luu(true, $admin))->toThrow(AuthorizationException::class)
        ->and(fn () => CongKhai::moA1($admin))->toThrow(AuthorizationException::class);
    expect(DB::table('settings')->where('name', CongKhai::TEN)->exists())->toBeFalse()
        ->and(DB::table('grammar_lessons')->where('is_public', 1)->count())->toBe(0);
});

it('số liệu trên trang: số trang từ theo từng tiếng, số bài hiện đủ trên tổng', function () {
    DB::table('grammar_lessons')->where('slug', 'g-A1-22')->update(['is_public' => 1]);
    $dem = CongKhai::dem();

    // Mọi thẻ hệ thống đã xuất bản của nội dung thử đều có nghĩa tiếng Việt và thuộc chủ đề đang xuất bản
    expect($dem['the']['vi'])->toBe(DB::table('cards')->where('status', 'published')->whereNull('owner_user_id')->count())
        ->and($dem['bai_du'])->toBe(1)->and($dem['bai'])->toBe(4);

    $this->actingAs(nhanVien(Role::CAO_NHAT))->get('/admin/trang-cong-khai')->assertOk()
        ->assertSee('data-so-the="vi"', false)->assertSee('1/4')->assertSee(url('/sitemap.xml'));
});

it('ô "Hiện đủ bài ở trang công khai" ở form bài ngữ pháp lưu được is_public', function () {
    $id = $this->m->bai['g-A1-23'];
    $this->actingAs(nhanVien('content_editor'));

    Livewire::test(EditNguPhap::class, ['record' => $id])->assertFormFieldExists('is_public')
        ->fillForm(['is_public' => true])->call('save')->assertHasNoFormErrors();
    expect((int) DB::table('grammar_lessons')->where('id', $id)->value('is_public'))->toBe(1);

    Livewire::test(EditNguPhap::class, ['record' => $id])->fillForm(['is_public' => false])->call('save')->assertHasNoFormErrors();
    expect((int) DB::table('grammar_lessons')->where('id', $id)->value('is_public'))->toBe(0);
});
