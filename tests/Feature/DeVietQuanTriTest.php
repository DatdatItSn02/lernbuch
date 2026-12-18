<?php

use App\Filament\Resources\DeViets\Pages\CreateDeViet;
use App\Filament\Resources\DeViets\Pages\EditDeViet;
use App\Filament\Resources\DeViets\Pages\ListDeViets;
use App\Models\User;
use App\Models\WritingTask;
use App\Support\Viet\DeViet;
use Filament\Actions\DeleteAction;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;

// G5 tuần 6, mục tự kiểm 2: trang quản trị "Đề viết" (tiêu chí và các ý nhập bằng chữ, điều kiện xuất bản, quyền).

beforeEach(function () {
    $this->seed();
    $this->nguon = nguonDuocDung();
    $this->actingAs(nhanVien('content_editor'));
});

function deDu(array $doi = []): array
{
    return ['title' => '  E-Mail  ', 'level' => 1, 'source_id' => nguonDuocDung(), 'min_words' => 30, 'sort' => 0,
        'prompt' => "Schreiben Sie eine E-Mail.   \r\n\r\n\r\nAn Lena.", 'prompt_note' => '  ', 'points' => "Warum?\n\n  Wann?  ",
        'criteria' => DeViet::TIEU_CHI_MAC_DINH, 'sample' => '', ...$doi];
}

it('tạo, sửa: tiêu chí và các ý lưu thành mảng, mở lại form thấy đúng chữ; xuất bản đặt published_at; nhật ký', function () {
    $this->actingAs(nhanVien('content_reviewer'));
    Livewire::test(CreateDeViet::class)->assertFormSet(['criteria' => DeViet::TIEU_CHI_MAC_DINH])
        ->fillForm(deDu())->call('create')->assertHasNoFormErrors();
    $de = WritingTask::query()->sole();
    expect($de->title)->toBe('E-Mail')->and($de->prompt)->toBe("Schreiben Sie eine E-Mail.\n\nAn Lena.")
        ->and($de->prompt_note)->toBeNull()->and($de->sample)->toBeNull()
        ->and($de->points)->toBe(['Warum?', 'Wann?'])
        ->and(array_column($de->criteria, 'code'))->toBe(['task', 'coherence', 'vocab', 'grammar'])
        ->and($de->status)->toBe('draft');
    expect(dongNhatKy('writing_task.create')['subject_id'])->toBe($de->id);

    Livewire::test(EditDeViet::class, ['record' => $de->id])
        ->assertFormSet(['points' => "Warum?\nWann?", 'criteria' => DeViet::vietTieuChi($de->criteria)])
        ->fillForm(['status' => 'published', 'points' => '', 'criteria' => 'task | Aufgabe | 10'])->call('save')->assertHasNoFormErrors();
    $de->refresh();
    expect($de->published_at)->not->toBeNull()->and($de->points)->toBeNull()
        ->and($de->criteria)->toEqual([['code' => 'task', 'name' => 'Aufgabe', 'max' => 10, 'desc' => '']]);
    Livewire::test(ListDeViets::class)->assertCanSeeTableRecords([$de]);
});

it('tiêu chí sai, các ý sai báo đúng ô, không lưu', function (array $doi, string $o) {
    Livewire::test(CreateDeViet::class)->fillForm(deDu($doi))->call('create')->assertHasFormErrors([$o]);
    expect(WritingTask::query()->count())->toBe(0);
})->with([
    'tiêu chí trống' => [['criteria' => ''], 'criteria'],
    'tiêu chí sai dòng' => [['criteria' => "task | A | 5\nTASK | B | 5"], 'criteria'],
    'bảy ý' => [['points' => implode("\n", range(1, 7))], 'points'],
    'đề trống' => [['prompt' => ''], 'prompt'],
    'số từ 9' => [['min_words' => 9], 'min_words'],
]);

it('xuất bản thiếu nguồn, nguồn unknown, nguồn không giấy phép báo ở source_id; nháp không cần nguồn', function (?string $loai) {
    $this->actingAs(nhanVien('content_reviewer'));
    $nguon = $loai === null ? null : (int) DB::table('content_sources')->insertGetId([
        'code' => 'n-'.$loai, 'name' => $loai, 'license' => $loai === 'khong_gp' ? null : 'x',
        'commercial_use' => $loai === 'unknown' ? 'unknown' : 'allowed', 'created_at' => time(),
    ]);

    Livewire::test(CreateDeViet::class)->fillForm(deDu(['status' => 'published', 'source_id' => $nguon]))->call('create')->assertHasFormErrors(['source_id']);
    expect(WritingTask::query()->count())->toBe(0);
    Livewire::test(CreateDeViet::class)->fillForm(deDu(['source_id' => $nguon]))->call('create')->assertHasNoFormErrors();
    expect(WritingTask::query()->count())->toBe(1);
})->with(['thiếu nguồn' => [null], 'unknown' => ['unknown'], 'không giấy phép' => ['khong_gp']]);

it('người không có quyền xuất bản không đổi được trạng thái; vai trò không có quyền nội dung 403', function () {
    Livewire::test(CreateDeViet::class)->fillForm(deDu())->assertFormFieldIsDisabled('status')->call('create')->assertHasNoFormErrors();
    expect(WritingTask::query()->sole()->status)->toBe('draft');

    $this->actingAs(User::factory()->create())->get('/admin/de-viet')->assertForbidden();
    $this->actingAs(nhanVien('support'))->get('/admin/de-viet')->assertForbidden();
});

it('xoá đề: xoá mềm, bài nộp của người học giữ nguyên', function () {
    $de = taoDeViet();
    DB::table('writing_submissions')->insert(['user_id' => User::factory()->create()->id, 'kind' => 'exam_writing', 'content' => 'x', 'task_id' => $de, 'attempt' => 1, 'created_at' => time()]);

    Livewire::test(EditDeViet::class, ['record' => $de])->callAction(DeleteAction::class);
    expect(WritingTask::withTrashed()->find($de)->trashed())->toBeTrue()
        ->and(DB::table('writing_submissions')->count())->toBe(1);
});

it('Đức–Anh đợt 5: đề có bảng tiêu chí của kỳ thi không cần ô tiêu chí; số từ tối đa; ô biểu mẫu chỉ xem; cột kiểu; lọc kiểu', function () {
    $bang = DB::table('rubrics')->insertGetId(['code' => 'G-B1-P1', 'skill' => 'write', 'certificate' => 'Goethe B1', 'part' => 1,
        'criteria' => json_encode([['code' => 'fulfillment', 'name' => 'Erfüllung', 'levels' => [['band' => 'A', 'points' => 10, 'desc' => '']]]]),
        'max_points' => 10, 'multiplier' => 1, 'created_at' => time(), 'updated_at' => time()]);

    Livewire::test(CreateDeViet::class)->fillForm(deDu(['rubric_id' => $bang, 'criteria' => '', 'max_words' => 80]))->call('create')->assertHasNoFormErrors();
    $de = WritingTask::query()->sole();
    expect($de->rubric_id)->toBe($bang)->and($de->max_words)->toBe(80)->and($de->criteria)->toBe([])->and($de->kind)->toBe('free');

    Livewire::test(CreateDeViet::class)->fillForm(deDu(['max_words' => 20]))->call('create')->assertHasFormErrors(['max_words']);
    Livewire::test(CreateDeViet::class)->fillForm(deDu(['level' => 6, 'criteria' => '']))->call('create')->assertHasFormErrors(['criteria']);

    $form = DB::table('writing_tasks')->insertGetId(['code' => 'schreiben-x', 'kind' => 'form', 'lang' => 'de', 'title' => 'Formular', 'prompt' => 'Füllen Sie aus.',
        'min_words' => 10, 'criteria' => '[]', 'items' => json_encode([['id' => '1', 'label' => 'Vorname', 'key' => 'Peter']]), 'level' => 1,
        'status' => 'draft', 'sort' => 0, 'created_at' => time(), 'updated_at' => time()]);
    Livewire::test(EditDeViet::class, ['record' => $form])->assertFormFieldIsDisabled('kind')->assertFormFieldIsDisabled('items')
        ->assertFormSet(['kind' => 'form'])->fillForm(['title' => 'Formular 2'])->call('save')->assertHasNoFormErrors();
    expect(DB::table('writing_tasks')->where('id', $form)->first())->toMatchObject(['title' => 'Formular 2', 'kind' => 'form'])
        ->and(json_decode((string) DB::table('writing_tasks')->where('id', $form)->value('items'), true)[0]['key'])->toBe('Peter');

    Livewire::test(ListDeViets::class)->assertTableColumnFormattedStateSet('kind', 'Điền biểu mẫu', $form)
        ->filterTable('kind', 'form')->assertCanSeeTableRecords([WritingTask::query()->find($form)])->assertCanNotSeeTableRecords([$de]);
});
