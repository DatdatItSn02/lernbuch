<?php

use App\Filament\Resources\BaoLois\Pages\ListBaoLois;
use App\Filament\Resources\BaoLois\Pages\ViewBaoLoi;
use App\Models\ContentReport;
use App\Models\User;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;

// Hàng chờ báo lỗi trong trang quản trị: quyền reports.handle, lọc mặc định, bốn nút đổi trạng thái có nhật ký.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao()->taoLuyenTap();
    $this->nguoiHoc = User::factory()->create(['email' => 'nguoi-bao@example.com']);
});

function taoBaoLoi(int $userId, array $doi = []): ContentReport
{
    return ContentReport::query()->create($doi + [
        'user_id' => $userId, 'target_type' => 'card', 'target_id' => theMau('das Brötchen'), 'reason' => 'typo', 'message' => 'Sai chính tả', 'status' => 'open',
    ]);
}

it('thiếu reports.handle thì 403; content_editor và admin vào được', function () {
    $r = taoBaoLoi($this->nguoiHoc->id);

    foreach (['/admin/bao-loi', '/admin/bao-loi/'.$r->id] as $trang) {
        $this->actingAs(User::factory()->create())->get($trang)->assertForbidden();
        $this->actingAs(nhanVien('support'))->get($trang)->assertForbidden();
        $this->actingAs(nhanVien('content_editor'))->get($trang)->assertOk();
        $this->actingAs(nhanVien('admin'))->get($trang)->assertOk()->assertSee('das Brötchen');
    }
});

it('bảng mặc định chỉ hiện báo lỗi đang mở và đã nhận', function () {
    $mo = taoBaoLoi($this->nguoiHoc->id);
    $nhan = taoBaoLoi($this->nguoiHoc->id, ['status' => 'accepted']);
    $xong = taoBaoLoi($this->nguoiHoc->id, ['status' => 'fixed']);
    $this->actingAs(nhanVien('admin'));

    Livewire::test(ListBaoLois::class)->assertCanSeeTableRecords([$mo, $nhan])->assertCanNotSeeTableRecords([$xong]);
});

it('Nhận, Đã sửa, Mở lại, Từ chối: đúng trạng thái, người nhận, giờ xử lý, nhật ký', function () {
    $r = taoBaoLoi($this->nguoiHoc->id);
    $nv = nhanVien('content_editor');
    $this->actingAs($nv);

    Livewire::test(ViewBaoLoi::class, ['record' => $r->id])->callAction('nhan');
    expect($r->refresh()->only(['status', 'assigned_to']))->toBe(['status' => 'accepted', 'assigned_to' => $nv->id])
        ->and(dongNhatKy('bao_loi.nhan')['actor_id'])->toBe($nv->id);

    Livewire::test(ViewBaoLoi::class, ['record' => $r->id])->callAction('da-sua', data: ['ghi_chu' => 'Đã sửa chính tả']);
    expect($r->refresh()->status)->toBe('fixed')->and($r->resolution)->toBe('Đã sửa chính tả')->and($r->handled_at)->not->toBeNull();
    dongNhatKy('bao_loi.da_sua');

    Livewire::test(ViewBaoLoi::class, ['record' => $r->id])->callAction('mo-lai');
    expect($r->refresh()->status)->toBe('open')->and($r->handled_at)->toBeNull();
    dongNhatKy('bao_loi.mo_lai');

    Livewire::test(ViewBaoLoi::class, ['record' => $r->id])->callAction('tu-choi', data: ['ghi_chu' => 'Không phải lỗi']);
    expect($r->refresh()->status)->toBe('rejected')->and($r->resolution)->toBe('Không phải lỗi');
    dongNhatKy('bao_loi.tu_choi');
});

it('Từ chối thiếu ghi chú thì báo lỗi ở ô, không đổi gì', function () {
    $r = taoBaoLoi($this->nguoiHoc->id);
    $this->actingAs(nhanVien('admin'));

    Livewire::test(ViewBaoLoi::class, ['record' => $r->id])->callAction('tu-choi', data: ['ghi_chu' => ''])->assertHasActionErrors(['ghi_chu']);
    expect($r->refresh()->status)->toBe('open');
});

it('mục đã bị xoá vẫn mở được trang xem, hiện "(không còn)", không có nút mở mục', function () {
    $r = taoBaoLoi($this->nguoiHoc->id, ['target_type' => 'card_example', 'target_id' => viDuMau('das Brötchen')]);
    DB::table('card_examples')->where('id', viDuMau('das Brötchen'))->delete();
    $this->actingAs(nhanVien('admin'));

    $this->get('/admin/bao-loi/'.$r->id)->assertOk()->assertSee('(không còn)');
    Livewire::test(ViewBaoLoi::class, ['record' => $r->id])->assertActionHidden('mo-muc');
});

it('nút mở mục dẫn tới trang sửa đúng chỗ: câu ví dụ mở thẻ của nó, câu bài tập mở bộ bài của nó', function () {
    $this->actingAs(nhanVien('admin'));
    $vd = taoBaoLoi($this->nguoiHoc->id, ['target_type' => 'card_example', 'target_id' => viDuMau('das Brötchen')]);
    $cau = taoBaoLoi($this->nguoiHoc->id, ['target_type' => 'exercise', 'target_id' => $this->m->cau['lb3:4']]);
    $bo = (int) DB::table('exercises')->where('id', $this->m->cau['lb3:4'])->value('set_id');

    Livewire::test(ViewBaoLoi::class, ['record' => $vd->id])->assertActionHasUrl('mo-muc', url('/admin/the/'.theMau('das Brötchen').'/edit'));
    Livewire::test(ViewBaoLoi::class, ['record' => $cau->id])->assertActionHasUrl('mo-muc', url('/admin/bai-tap/'.$bo.'/edit'));
});

it('báo lỗi lời giải thích AI: hiện từ của thẻ, nút mở mục tới trang sửa lời giải thích; xoá lời giải thích rồi thì "(không còn)"', function () {
    $this->actingAs(nhanVien('admin'));
    $ai = DB::table('card_ai_explanations')->insertGetId([
        'card_id' => theMau('das Brötchen'), 'lang' => 'vi', 'content' => json_encode(['meaning' => 'x', 'usage' => '', 'examples' => [], 'common_mistakes' => []]),
        'src_hash' => str_repeat('a', 64), 'created_at' => time(), 'updated_at' => time(),
    ]);
    $r = taoBaoLoi($this->nguoiHoc->id, ['target_type' => 'card_ai', 'target_id' => $ai]);

    $this->get('/admin/bao-loi/'.$r->id)->assertOk()->assertSee('Lời giải thích AI')->assertSee('das Brötchen');
    Livewire::test(ViewBaoLoi::class, ['record' => $r->id])->assertActionHasUrl('mo-muc', url('/admin/giai-thich-ai/'.$ai.'/edit'));

    DB::table('card_ai_explanations')->delete();
    $this->get('/admin/bao-loi/'.$r->id)->assertOk()->assertSee('(không còn)');
    Livewire::test(ViewBaoLoi::class, ['record' => $r->id])->assertActionHidden('mo-muc');
});
