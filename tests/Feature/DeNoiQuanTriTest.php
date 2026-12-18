<?php

use App\Filament\Resources\DeNois\Pages\CreateDeNoi;
use App\Filament\Resources\DeNois\Pages\EditDeNoi;
use App\Filament\Resources\DeNois\Pages\ListDeNois;
use App\Models\SpeakingTask;
use App\Models\User;
use Filament\Actions\DeleteAction;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;

// G5 tuần 7, mục tự kiểm 2: trang quản trị "Đề nói" (các ý nhập bằng chữ, số giây, điều kiện xuất bản, quyền).

beforeEach(function () {
    $this->seed();
    $this->nguon = nguonDuocDung();
    $this->actingAs(nhanVien('content_editor'));
});

function deNoiDu(array $doi = []): array
{
    return ['title' => '  E-Mail  ', 'level' => 1, 'source_id' => nguonDuocDung(), 'sort' => 0,
        'prompt' => "Stellen Sie sich vor.   \r\n\r\n\r\nBitte.", 'prompt_note' => '  ', 'points' => "Warum?\n\n  Wann?  ",
        'max_seconds' => 30, ...$doi];
}

it('tạo, sửa: các ý lưu thành mảng, mở lại form thấy đúng chữ; xuất bản đặt published_at; nhật ký', function () {
    $this->actingAs(nhanVien('content_reviewer'));
    Livewire::test(CreateDeNoi::class)->assertFormSet(['max_seconds' => 30])
        ->fillForm(deNoiDu())->call('create')->assertHasNoFormErrors();
    $de = SpeakingTask::query()->sole();
    expect($de->title)->toBe('E-Mail')->and($de->prompt)->toBe("Stellen Sie sich vor.\n\nBitte.")
        ->and($de->prompt_note)->toBeNull()->and($de->max_seconds)->toBe(30)
        ->and($de->points)->toBe(['Warum?', 'Wann?'])
        ->and($de->status)->toBe('draft');
    expect(dongNhatKy('speaking_task.create')['subject_id'])->toBe($de->id);

    Livewire::test(EditDeNoi::class, ['record' => $de->id])
        ->assertFormSet(['points' => "Warum?\nWann?"])
        ->fillForm(['status' => 'published', 'points' => '', 'max_seconds' => 15])->call('save')->assertHasNoFormErrors();
    $de->refresh();
    expect($de->published_at)->not->toBeNull()->and($de->points)->toBeNull()->and($de->max_seconds)->toBe(15);
    Livewire::test(ListDeNois::class)->assertCanSeeTableRecords([$de]);
});

it('các ý sai, số giây sai, đề trống báo đúng ô, không lưu', function (array $doi, string $o) {
    Livewire::test(CreateDeNoi::class)->fillForm(deNoiDu($doi))->call('create')->assertHasFormErrors([$o]);
    expect(SpeakingTask::query()->count())->toBe(0);
})->with([
    'bảy ý' => [['points' => implode("\n", range(1, 7))], 'points'],
    'đề trống' => [['prompt' => ''], 'prompt'],
    'số giây 9' => [['max_seconds' => 9], 'max_seconds'],
    'số giây 31' => [['max_seconds' => 31], 'max_seconds'],
]);

it('xuất bản thiếu nguồn, nguồn unknown, nguồn không giấy phép báo ở source_id; nháp không cần nguồn', function (?string $loai) {
    $this->actingAs(nhanVien('content_reviewer'));
    $nguon = $loai === null ? null : (int) DB::table('content_sources')->insertGetId([
        'code' => 'n-'.$loai, 'name' => $loai, 'license' => $loai === 'khong_gp' ? null : 'x',
        'commercial_use' => $loai === 'unknown' ? 'unknown' : 'allowed', 'created_at' => time(),
    ]);

    Livewire::test(CreateDeNoi::class)->fillForm(deNoiDu(['status' => 'published', 'source_id' => $nguon]))->call('create')->assertHasFormErrors(['source_id']);
    expect(SpeakingTask::query()->count())->toBe(0);
    Livewire::test(CreateDeNoi::class)->fillForm(deNoiDu(['source_id' => $nguon]))->call('create')->assertHasNoFormErrors();
    expect(SpeakingTask::query()->count())->toBe(1);
})->with(['thiếu nguồn' => [null], 'unknown' => ['unknown'], 'không giấy phép' => ['khong_gp']]);

it('người không có quyền xuất bản không đổi được trạng thái; vai trò không có quyền nội dung 403', function () {
    Livewire::test(CreateDeNoi::class)->fillForm(deNoiDu())->assertFormFieldIsDisabled('status')->call('create')->assertHasNoFormErrors();
    expect(SpeakingTask::query()->sole()->status)->toBe('draft');

    $this->actingAs(User::factory()->create())->get('/admin/de-noi')->assertForbidden();
    $this->actingAs(nhanVien('support'))->get('/admin/de-noi')->assertForbidden();
});

it('xoá đề: xoá mềm, lượt nói của người học giữ nguyên', function () {
    $de = taoDeNoi();
    DB::table('speaking_attempts')->insert(['user_id' => User::factory()->create()->id, 'task_id' => $de, 'provider' => 'azure', 'status' => 'ok', 'created_at' => time()]);

    Livewire::test(EditDeNoi::class, ['record' => $de])->callAction(DeleteAction::class);
    expect(SpeakingTask::withTrashed()->find($de)->trashed())->toBeTrue()
        ->and(DB::table('speaking_attempts')->count())->toBe(1);
});

it('Đức–Anh đợt 6: đề tạo tay là short; đề dài sửa được bài mẫu, số từ, giữ kind, code, rubric; cột và lọc Kiểu', function () {
    Livewire::test(CreateDeNoi::class)->fillForm(deNoiDu(['level' => 6]))->call('create')->assertHasNoFormErrors();
    $ngan = SpeakingTask::query()->sole();
    expect($ngan->kind)->toBe('short')->and($ngan->level)->toBe(6);

    $dai = DB::table('speaking_tasks')->insertGetId(['code' => 'sprechen-x', 'kind' => 'long', 'lang' => 'de', 'title' => 'Mein Tag', 'prompt' => 'Erzählen Sie.',
        'max_seconds' => 30, 'min_seconds' => 20, 'long_seconds' => 45, 'min_words' => 12, 'sample' => 'Ich stehe auf.', 'rubric_id' => 7, 'level' => 1,
        'status' => 'draft', 'sort' => 1001, 'created_at' => time(), 'updated_at' => time()]);
    Livewire::test(EditDeNoi::class, ['record' => $dai])->assertFormFieldIsDisabled('kind')->assertFormSet(['kind' => 'long', 'sample' => 'Ich stehe auf.'])
        ->assertFormFieldIsVisible('min_words')
        ->fillForm(['sample' => 'Ich stehe früh auf.', 'min_words' => 15])->call('save')->assertHasNoFormErrors();
    expect(DB::table('speaking_tasks')->where('id', $dai)->first())->toMatchObject(['kind' => 'long', 'code' => 'sprechen-x', 'rubric_id' => 7,
        'sample' => 'Ich stehe früh auf.', 'min_words' => 15]);

    Livewire::test(EditDeNoi::class, ['record' => $dai])->fillForm(['long_seconds' => 10])->call('save')->assertHasFormErrors(['long_seconds']);
    Livewire::test(EditDeNoi::class, ['record' => $ngan->id])->assertFormFieldIsHidden('sample');

    Livewire::test(ListDeNois::class)->assertTableColumnFormattedStateSet('kind', 'Nói dài', $dai)
        ->filterTable('kind', 'long')->assertCanSeeTableRecords([SpeakingTask::query()->find($dai)])->assertCanNotSeeTableRecords([$ngan]);
});
