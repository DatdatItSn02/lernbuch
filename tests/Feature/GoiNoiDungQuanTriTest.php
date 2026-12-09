<?php

use App\Filament\QuyenNoiDung;
use App\Filament\Resources\BaiDocs\Pages\EditBaiDoc;
use App\Filament\Resources\BaiDocs\Pages\ListBaiDocs;
use App\Filament\Resources\ChuDes\Pages\ListChuDes;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;

// G4 tuần 1 (docs/viec-g4-tuan-1.md 1.6 d, mục tự kiểm 12): đặt Free hay Premium cho nội dung.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao();
});

it('ô, cột, bộ lọc, hành động hàng loạt có ở cả 9 trang nội dung; động từ thì không', function () {
    foreach (['ChuDes', 'NguPhaps', 'BoBaiTaps', 'BaiDocs', 'BaiNghes', 'DeViets', 'DeNois', 'DeLuyens', 'LoTrinhs'] as $r) {
        $nd = (string) file_get_contents(glob(app_path("Filament/Resources/{$r}/*Resource.php"))[0]);
        expect($nd)->toContain('QuyenNoiDung::oGoi()')->toContain('QuyenNoiDung::cotGoi()')->toContain('QuyenNoiDung::locGoi()')
            ->toContain('QuyenNoiDung::datGoiHangLoat(');
    }

    expect((string) file_get_contents(app_path('Filament/Resources/DongTus/DongTuResource.php')))->not->toContain('datGoiHangLoat');
});

it('sửa một bài đọc thành Free; bộ lọc Free; đặt hàng loạt đổi đúng các dòng, một dòng nhật ký', function () {
    $a = taoBaiDoc(['title' => 'A']);
    $b = taoBaiDoc(['title' => 'B']);
    $c = taoBaiDoc(['title' => 'C']);
    $this->actingAs($nv = nhanVien('content_editor'));

    Livewire::test(EditBaiDoc::class, ['record' => $a])->assertFormSet(['access_tier' => 2])->fillForm(['access_tier' => 1])->call('save')->assertHasNoFormErrors();
    expect((int) DB::table('reading_texts')->where('id', $a)->value('access_tier'))->toBe(1);

    Livewire::test(ListBaiDocs::class)->filterTable('access_tier', 1)->assertCanSeeTableRecords([$a])->assertCanNotSeeTableRecords([$b, $c]);
    Livewire::test(ListBaiDocs::class)->callTableBulkAction('dat-goi', [$b, $c], data: ['access_tier' => 1]);
    expect(DB::table('reading_texts')->whereIn('id', [$a, $b, $c])->pluck('access_tier')->map(fn ($v) => (int) $v)->all())->toBe([1, 1, 1]);
    $nk = dongNhatKy('content.access_tier');
    expect($nk['actor_id'])->toBe($nv->id)->and(json_decode((string) $nk['changes'], true)['after'])->toEqual(['bang' => 'reading_texts', 'access_tier' => 1, 'ids' => [$b, $c]])
        ->and(DB::table('audit_logs')->where('action', 'content.access_tier')->count())->toBe(1);
});

it('chủ đề: đặt Free cho nhóm lớn kéo theo mọi chủ đề con; người không có quyền nội dung không vào được', function () {
    $this->actingAs(nhanVien('content_editor'));
    $nhom = $this->m->chuDe['g1'];
    Livewire::test(ListChuDes::class)->callTableBulkAction('dat-goi', [$nhom], data: ['access_tier' => 1]);
    $con = [$this->m->chuDe['p1'], $this->m->chuDe['t-banh.v'], $this->m->chuDe['t-banh.c']];
    expect(DB::table('topics')->whereIn('id', [$nhom, ...$con])->pluck('access_tier')->map(fn ($v) => (int) $v)->unique()->values()->all())->toBe([1])
        ->and((int) DB::table('topics')->where('id', $this->m->chuDe['t-so.v'])->value('access_tier'))->toBe(2)
        ->and(QuyenNoiDung::datGoi('topics', [], 1))->toBe(0);

    $this->actingAs(nhanVien('support'))->get('/admin/chu-de')->assertForbidden();
});
