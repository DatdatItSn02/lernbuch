<?php

use App\Filament\Resources\DeLuyens\Pages\CreateDeLuyen;
use App\Filament\Resources\DeLuyens\Pages\EditDeLuyen;
use App\Filament\Resources\DeLuyens\Pages\ListDeLuyens;
use App\Filament\Resources\DeLuyens\RelationManagers\PhanRelationManager;
use App\Models\ExamPart;
use App\Models\ExamSet;
use App\Models\User;
use Filament\Actions\DeleteAction;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;

// G5 tuần 8, mục tự kiểm 7: trang quản trị "Đề luyện" (thời gian, mức đạt, điều kiện xuất bản, quyền) và bảng con các phần.

beforeEach(function () {
    $this->seed();
    $this->actingAs(nhanVien('content_editor'));
});

function deLuyenDu(array $doi = []): array
{
    return ['title' => '  Übungstest A1  ', 'level' => 1, 'minutes' => 20, 'pass_percent' => 60, 'sort' => 0, 'intro' => '  ', ...$doi];
}

function bangPhan(int $de)
{
    return Livewire::test(PhanRelationManager::class, ['ownerRecord' => ExamSet::query()->findOrFail($de), 'pageClass' => EditDeLuyen::class]);
}

it('tạo, sửa: chuẩn hoá; chưa có phần thì không xuất bản được, có phần thì được; published_at; nhật ký', function () {
    $this->actingAs(nhanVien('content_reviewer'));
    Livewire::test(CreateDeLuyen::class)->assertFormSet(['minutes' => 60, 'pass_percent' => 60])
        ->fillForm(deLuyenDu(['status' => 'published']))->call('create')->assertHasFormErrors(['status']);
    expect(ExamSet::query()->count())->toBe(0);

    Livewire::test(CreateDeLuyen::class)->fillForm(deLuyenDu())->call('create')->assertHasNoFormErrors();
    $de = ExamSet::query()->sole();
    expect([$de->title, $de->intro, $de->status, $de->minutes])->toBe(['Übungstest A1', null, 'draft', 20]);
    expect(dongNhatKy('exam_set.create')['subject_id'])->toBe($de->id);

    Livewire::test(EditDeLuyen::class, ['record' => $de->id])->fillForm(['status' => 'published'])->call('save')->assertHasFormErrors(['status']);

    $bai = taoBaiDoc();
    bangPhan($de->id)->callTableAction('create', data: ['skill' => 'read', 'content_id' => $bai, 'points' => 25, 'sort' => 1])->assertHasNoTableActionErrors();
    Livewire::test(EditDeLuyen::class, ['record' => $de->id])->fillForm(['status' => 'published'])->call('save')->assertHasNoFormErrors();
    expect($de->refresh()->published_at)->not->toBeNull();
    Livewire::test(ListDeLuyens::class)->assertCanSeeTableRecords([$de]);
});

it('phút, mức đạt sai báo đúng ô, không lưu', function (array $doi, string $o) {
    Livewire::test(CreateDeLuyen::class)->fillForm(deLuyenDu($doi))->call('create')->assertHasFormErrors([$o]);
    expect(ExamSet::query()->count())->toBe(0);
})->with([
    'phút 4' => [['minutes' => 4], 'minutes'],
    'phút 241' => [['minutes' => 241], 'minutes'],
    'mức đạt 0' => [['pass_percent' => 0], 'pass_percent'],
    'mức đạt 101' => [['pass_percent' => 101], 'pass_percent'],
    'tên trống' => [['title' => ''], 'title'],
]);

it('bảng con: thêm phần đủ bốn kỹ năng; sai kỹ năng, trùng nội dung, nội dung nháp, bài nghe không có câu hỏi báo lỗi', function () {
    $de = taoDeLuyen([['read', taoBaiDoc(['title' => 'Erster'])]], ['status' => 'draft']);
    $doc = taoBaiDoc();
    $nghe = taoBaiNghe();
    taoCauHoiNghe($nghe);
    $ngheKhong = taoBaiNghe(['title' => 'Ohne Fragen']);
    $viet = taoDeViet();
    $noi = taoDeNoi();

    foreach ([['read', $doc], ['listen', $nghe], ['write', $viet], ['speak', $noi]] as $i => [$k, $id]) {
        bangPhan($de)->callTableAction('create', data: ['skill' => $k, 'content_id' => $id, 'points' => 25, 'sort' => $i + 2])->assertHasNoTableActionErrors();
    }

    expect(ExamPart::query()->where('set_id', $de)->pluck('skill')->all())->toBe(['read', 'read', 'listen', 'write', 'speak']);

    bangPhan($de)->callTableAction('create', data: ['skill' => 'read', 'content_id' => $doc, 'points' => 25, 'sort' => 9])->assertHasTableActionErrors(['content_id']);
    bangPhan($de)->callTableAction('create', data: ['skill' => 'listen', 'content_id' => $ngheKhong, 'points' => 25, 'sort' => 9])->assertHasTableActionErrors(['content_id']);
    bangPhan($de)->callTableAction('create', data: ['skill' => 'write', 'content_id' => taoDeViet(['status' => 'draft']), 'points' => 25, 'sort' => 9])->assertHasTableActionErrors(['content_id']);
    bangPhan($de)->callTableAction('create', data: ['skill' => 'speak', 'content_id' => $viet, 'points' => 25, 'sort' => 9])->assertHasTableActionErrors(['content_id']);
    expect(ExamPart::query()->where('set_id', $de)->count())->toBe(5);

    // Sửa phần giữ nguyên nội dung của chính nó thì không báo trùng
    $p = ExamPart::query()->where('set_id', $de)->where('skill', 'write')->sole();
    bangPhan($de)->callTableAction('edit', $p, data: ['points' => 30, 'title' => '  Teil 3  '])->assertHasNoTableActionErrors();
    expect([$p->refresh()->points, $p->title])->toBe([30, 'Teil 3']);
});

it('bảng con: điểm 0 và 101 báo lỗi; phần thứ 17 bị từ chối; xoá phần', function () {
    $doc = taoBaiDoc();
    $de = taoDeLuyen([['read', $doc]], ['status' => 'draft']);
    bangPhan($de)->callTableAction('create', data: ['skill' => 'read', 'content_id' => taoBaiDoc(['title' => 'X']), 'points' => 0, 'sort' => 1])->assertHasTableActionErrors(['points']);
    bangPhan($de)->callTableAction('create', data: ['skill' => 'read', 'content_id' => taoBaiDoc(['title' => 'Y']), 'points' => 101, 'sort' => 1])->assertHasTableActionErrors(['points']);

    foreach (range(2, 16) as $i) {
        DB::table('exam_parts')->insert(['set_id' => $de, 'sort' => $i, 'skill' => 'read', 'content_id' => taoBaiDoc(['title' => "T{$i}"]), 'points' => 5]);
    }

    bangPhan($de)->callTableAction('create', data: ['skill' => 'read', 'content_id' => taoBaiDoc(['title' => 'Z']), 'points' => 5, 'sort' => 17])
        ->assertNotified('Mỗi đề tối đa 16 phần.');
    expect(ExamPart::query()->where('set_id', $de)->count())->toBe(16);

    bangPhan($de)->callTableAction('delete', ExamPart::query()->where('set_id', $de)->orderBy('id')->first());
    expect(ExamPart::query()->where('set_id', $de)->count())->toBe(15);
});

it('bảng con: nội dung bị ẩn hiện chữ "không còn dùng được"', function () {
    $doc = taoBaiDoc();
    $de = taoDeLuyen([['read', $doc]]);
    DB::table('reading_texts')->where('id', $doc)->update(['status' => 'archived']);
    bangPhan($de)->assertSee('không còn dùng được');
});

it('người không có quyền xuất bản không đổi được trạng thái; vai trò không có quyền nội dung 403', function () {
    Livewire::test(CreateDeLuyen::class)->fillForm(deLuyenDu())->assertFormFieldIsDisabled('status')->call('create')->assertHasNoFormErrors();
    expect(ExamSet::query()->sole()->status)->toBe('draft');

    $this->actingAs(User::factory()->create())->get('/admin/de-luyen')->assertForbidden();
    $this->actingAs(nhanVien('support'))->get('/admin/de-luyen')->assertForbidden();
});

it('xoá đề: xoá mềm, lượt làm của người học giữ nguyên; bảng hiện số lượt', function () {
    $de = taoDeLuyen();
    DB::table('exam_attempts')->insert(['user_id' => User::factory()->create()->id, 'set_id' => $de, 'status' => 'done', 'started_at' => time(),
        'deadline_at' => time() + 60, 'created_at' => time()]);
    Livewire::test(ListDeLuyens::class)->assertTableColumnStateSet('so_luot', 1, ExamSet::query()->find($de));

    Livewire::test(EditDeLuyen::class, ['record' => $de])->callAction(DeleteAction::class);
    expect(ExamSet::withTrashed()->find($de)->trashed())->toBeTrue()
        ->and(DB::table('exam_attempts')->count())->toBe(1);
});

it('Đức–Anh đợt 8: đề nhập theo chứng chỉ: sửa tên giữ nguyên mã, chứng chỉ, thang; cấp C2 lưu được; mã, chứng chỉ chỉ xem', function () {
    $id = DB::table('exam_sets')->insertGetId(['code' => 'schreiben-thu-c2-01', 'certificate' => 'Thử C2', 'title' => 'Thử C2 · Schreiben 01',
        'level' => 6, 'minutes' => 60, 'pass_percent' => 60, 'scoring' => json_encode(['raw_max' => 20, 'scaled_max' => 100, 'factor' => 5, 'pass_points' => 60]),
        'status' => 'draft', 'sort' => 0, 'created_at' => time(), 'updated_at' => time()]);

    Livewire::test(EditDeLuyen::class, ['record' => $id])
        ->assertFormSet(['level' => 6, 'code' => 'schreiben-thu-c2-01', 'certificate' => 'Thử C2'])
        ->assertFormFieldIsDisabled('code')->assertFormFieldIsDisabled('certificate')
        ->fillForm(['title' => 'Thử C2 · Schreiben 01 (sửa)', 'code' => 'khac', 'certificate' => 'khac'])->call('save')->assertHasNoFormErrors();

    $de = ExamSet::query()->findOrFail($id);
    expect([$de->title, $de->code, $de->certificate, $de->level, $de->scoring['scaled_max']])
        ->toBe(['Thử C2 · Schreiben 01 (sửa)', 'schreiben-thu-c2-01', 'Thử C2', 6, 100]);

    Livewire::test(CreateDeLuyen::class)->assertFormFieldIsHidden('code')->assertFormFieldIsHidden('certificate');
    Livewire::test(ListDeLuyens::class)->assertCanSeeTableRecords([$de])->assertTableColumnExists('certificate');
});
