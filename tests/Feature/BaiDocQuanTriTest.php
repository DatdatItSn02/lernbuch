<?php

use App\Filament\Resources\BaiDocs\Pages\CreateBaiDoc;
use App\Filament\Resources\BaiDocs\Pages\EditBaiDoc;
use App\Filament\Resources\BaiDocs\Pages\ListBaiDocs;
use App\Filament\Resources\BaiDocs\RelationManagers\CauHoiRelationManager;
use App\Models\ReadingQuestion;
use App\Models\ReadingText;
use App\Models\User;
use App\Support\Doc\BaiDoc;
use Filament\Actions\DeleteAction;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;

// G5 tuần 5, mục tự kiểm 5, 6: trang quản trị "Bài đọc" (điều kiện xuất bản, chuẩn hoá nội dung) và bảng con câu hỏi.

beforeEach(function () {
    $this->seed();
    $this->nguon = nguonDuocDung();
    $this->actingAs(nhanVien('content_editor'));
});

const THAN_DAI = "Heute ist Samstag.   \r\nAnna geht in den Supermarkt.\r\n\r\n\r\n\r\nSie braucht Brot, Milch und Äpfel. Das Brot ist frisch und kostet zwei Euro. Die Milch findet Anna nicht. Sie fragt eine Verkäuferin, wo die Milch steht.\n\n";

it('tạo, sửa: nội dung chuẩn hoá, đếm từ; xuất bản đặt published_at; nhật ký', function () {
    $this->actingAs(nhanVien('content_reviewer'));
    Livewire::test(CreateBaiDoc::class)->fillForm(['title' => 'Im Supermarkt', 'kind' => 'story', 'level' => 1, 'source_id' => $this->nguon, 'body' => THAN_DAI, 'intro' => '  Ein Einkauf. '])
        ->call('create')->assertHasNoFormErrors();
    $bai = ReadingText::query()->sole();
    expect($bai->body)->toBe("Heute ist Samstag.\nAnna geht in den Supermarkt.\n\nSie braucht Brot, Milch und Äpfel. Das Brot ist frisch und kostet zwei Euro. Die Milch findet Anna nicht. Sie fragt eine Verkäuferin, wo die Milch steht.")
        ->and($bai->word_count)->toBe(BaiDoc::soTu($bai->body))->and($bai->word_count)->toBe(35)
        ->and($bai->intro)->toBe('Ein Einkauf.')->and($bai->status)->toBe('draft')->and($bai->published_at)->toBeNull();
    expect(dongNhatKy('reading_text.create')['subject_id'])->toBe($bai->id);

    Livewire::test(EditBaiDoc::class, ['record' => $bai->id])->fillForm(['status' => 'published'])->call('save')->assertHasNoFormErrors();
    expect($bai->refresh()->published_at)->not->toBeNull();
    Livewire::test(ListBaiDocs::class)->assertCanSeeTableRecords([$bai]);
});

it('xuất bản thiếu điều kiện báo đúng ô, không lưu', function (array $doi, string $o) {
    $this->actingAs(nhanVien('content_reviewer'));
    $khong = (int) DB::table('content_sources')->insertGetId(['code' => 'khong-ro', 'name' => 'Chưa rõ', 'license' => 'x', 'commercial_use' => 'unknown', 'created_at' => time()]);
    $cam = (int) DB::table('content_sources')->insertGetId(['code' => 'cam', 'name' => 'Cấm', 'license' => 'x', 'commercial_use' => 'forbidden', 'created_at' => time()]);
    $khongPhep = (int) DB::table('content_sources')->insertGetId(['code' => 'khong-gp', 'name' => 'Không giấy phép', 'license' => null, 'commercial_use' => 'allowed', 'created_at' => time()]);
    $nguon = ['khong' => $khong, 'cam' => $cam, 'khong_gp' => $khongPhep, 'tot' => $this->nguon];
    $data = ['title' => 'x', 'kind' => 'story', 'status' => 'published', 'source_id' => $this->nguon, 'body' => THAN_DAI, ...$doi];
    if (is_string($data['source_id'] ?? null)) {
        $data['source_id'] = $nguon[$data['source_id']];
    }

    Livewire::test(CreateBaiDoc::class)->fillForm($data)->call('create')->assertHasFormErrors([$o]);
    expect(ReadingText::query()->count())->toBe(0);
})->with([
    'thiếu nguồn' => [['source_id' => null], 'source_id'],
    'nguồn unknown' => [['source_id' => 'khong'], 'source_id'],
    'nguồn forbidden' => [['source_id' => 'cam'], 'source_id'],
    'nguồn không có giấy phép' => [['source_id' => 'khong_gp'], 'source_id'],
    'tin thiếu link' => [['kind' => 'news'], 'source_url'],
    'tin link http' => [['kind' => 'news', 'source_url' => 'http://example.org/a'], 'source_url'],
    'nội dung 199 ký tự' => [['body' => str_repeat('a', 199)], 'body'],
]);

it('xuất bản đủ điều kiện: tin có link https; nháp thì không cần nguồn', function () {
    $this->actingAs(nhanVien('content_reviewer'));
    Livewire::test(CreateBaiDoc::class)->fillForm(['title' => 'Tin', 'kind' => 'news', 'status' => 'published', 'source_id' => $this->nguon, 'source_url' => 'https://example.org/a', 'body' => str_repeat('a', 200)])
        ->call('create')->assertHasNoFormErrors();
    Livewire::test(CreateBaiDoc::class)->fillForm(['title' => 'Nháp', 'kind' => 'news', 'body' => 'kurz'])->call('create')->assertHasNoFormErrors();
    expect(ReadingText::query()->count())->toBe(2);
});

it('người không có quyền xuất bản không đổi được trạng thái; vai trò không có quyền nội dung 403', function () {
    Livewire::test(CreateBaiDoc::class)->fillForm(['title' => 'x', 'kind' => 'story', 'source_id' => $this->nguon, 'body' => THAN_DAI])
        ->assertFormFieldIsDisabled('status')->call('create')->assertHasNoFormErrors();
    expect(ReadingText::query()->sole()->status)->toBe('draft');

    $this->actingAs(User::factory()->create())->get('/admin/bai-doc')->assertForbidden();
    $this->actingAs(nhanVien('support'))->get('/admin/bai-doc')->assertForbidden();
});

it('xoá bài: xoá mềm, tiến độ của bài mất, bài khác giữ', function () {
    $bai = taoBaiDoc();
    $khac = taoBaiDoc();
    $u = User::factory()->create();
    DB::table('reading_progress')->insert([['user_id' => $u->id, 'text_id' => $bai, 'read_at' => time()], ['user_id' => $u->id, 'text_id' => $khac, 'read_at' => time()]]);

    Livewire::test(EditBaiDoc::class, ['record' => $bai])->callAction(DeleteAction::class);
    expect(ReadingText::withTrashed()->find($bai)->trashed())->toBeTrue()
        ->and(DB::table('reading_progress')->pluck('text_id')->all())->toBe([$khac]);
});

function bangCauHoi(int $bai)
{
    return Livewire::test(CauHoiRelationManager::class, ['ownerRecord' => ReadingText::query()->findOrFail($bai), 'pageClass' => EditBaiDoc::class]);
}

it('câu hỏi: tạo, sửa, xoá trong bảng con; xuất bản thì có người duyệt và lúc duyệt', function () {
    $bai = taoBaiDoc();
    $nguoi = nhanVien('content_reviewer');
    $this->actingAs($nguoi);

    bangCauHoi($bai)->callTableAction('create', data: ['kind' => 'main', 'question' => 'Worum geht es?', 'answer' => 'Einkauf', 'distractors' => ['Reise', 'Fest'], 'sort' => 1])
        ->assertHasNoTableActionErrors();
    $q = ReadingQuestion::query()->sole();
    expect([$q->origin, $q->status, $q->distractors, $q->reviewed_at])->toBe(['manual', 'draft', ['Reise', 'Fest'], null]);

    bangCauHoi($bai)->callTableAction('edit', $q, data: ['status' => 'published', 'answer' => 'Ein Einkauf'])->assertHasNoTableActionErrors();
    $q->refresh();
    expect([$q->status, $q->answer, $q->reviewed_by])->toBe(['published', 'Ein Einkauf', $nguoi->id])->and($q->reviewed_at)->not->toBeNull();

    bangCauHoi($bai)->callTableAction('edit', $q, data: ['status' => 'archived'])->assertHasNoTableActionErrors();
    expect($q->refresh()->reviewed_by)->toBe($nguoi->id);

    bangCauHoi($bai)->callTableAction('delete', $q);
    expect(ReadingQuestion::query()->count())->toBe(0)->and(ReadingQuestion::withTrashed()->count())->toBe(1);
});

it('câu hỏi: lựa chọn sai trùng nhau, trùng đáp án, 0 cái, 4 cái đều báo lỗi', function (array $sai) {
    bangCauHoi(taoBaiDoc())->callTableAction('create', data: ['kind' => 'detail', 'question' => 'Was kauft Anna?', 'answer' => 'Brot', 'distractors' => $sai, 'sort' => 1])
        ->assertHasTableActionErrors(['distractors']);
    expect(ReadingQuestion::query()->count())->toBe(0);
})->with([
    'trùng nhau' => [['Milch', ' milch ']],
    'trùng đáp án' => [['BROT', 'Milch']],
    'không có' => [[]],
    'bốn cái' => [['a', 'b', 'c', 'd']],
]);

it('câu hỏi thứ 21 bị từ chối (câu đã xoá không tính); câu AI chưa duyệt có nhãn', function () {
    $bai = taoBaiDoc();
    foreach (range(1, 20) as $i) {
        taoCauHoiDoc($bai, ['question' => "Frage {$i}?", 'sort' => $i, 'deleted_at' => $i === 1 ? time() : null]);
    }

    bangCauHoi($bai)->callTableAction('create', data: ['kind' => 'detail', 'question' => 'Frage 21?', 'answer' => 'a', 'distractors' => ['b'], 'sort' => 21])
        ->assertHasNoTableActionErrors();
    bangCauHoi($bai)->callTableAction('create', data: ['kind' => 'detail', 'question' => 'Frage 22?', 'answer' => 'a', 'distractors' => ['b'], 'sort' => 22])
        ->assertNotified('Mỗi bài tối đa 20 câu hỏi.');
    expect(ReadingQuestion::query()->where('text_id', $bai)->count())->toBe(20);

    $ai = taoCauHoiDoc(taoBaiDoc(), ['origin' => 'ai', 'status' => 'draft', 'question' => 'KI-Frage?']);
    bangCauHoi((int) DB::table('reading_questions')->where('id', $ai)->value('text_id'))->assertSee('AI, chưa duyệt');
});

// Việc từ, nghe, đọc B6: ba loại câu hỏi mới ở bảng con
it('câu hỏi: tạo tfn, order, gap qua form; sửa order hiện lại các câu; cột Loại', function () {
    $bai = taoBaiDoc();
    $this->actingAs(nhanVien('content_reviewer'));
    bangCauHoi($bai)->callTableAction('create', data: ['type' => 'tfn', 'kind' => 'detail', 'question' => 'Anna kauft Milch.', 'answer_tfn' => 'nicht', 'sort' => 1])
        ->assertHasNoTableActionErrors();
    bangCauHoi($bai)->callTableAction('create', data: ['type' => 'order', 'kind' => 'main', 'question' => CauHoiRelationManager::LOI_DAN_ORDER,
        'items_order' => "Satz eins.\n\n Satz zwei. \nSatz drei.", 'sort' => 2])->assertHasNoTableActionErrors();
    bangCauHoi($bai)->callTableAction('create', data: ['type' => 'gap', 'kind' => 'detail', 'question' => 'Anna kauft ___ .', 'answer' => 'Brot',
        'items_gap' => ['ein Brot'], 'sort' => 3])->assertHasNoTableActionErrors();

    $q = ReadingQuestion::query()->orderBy('sort')->get();
    expect($q->map->only(['type', 'answer', 'distractors', 'items'])->all())->toEqual([
        ['type' => 'tfn', 'answer' => 'nicht', 'distractors' => [], 'items' => null],
        ['type' => 'order', 'answer' => '', 'distractors' => [], 'items' => ['Satz eins.', 'Satz zwei.', 'Satz drei.']],
        ['type' => 'gap', 'answer' => 'Brot', 'distractors' => [], 'items' => ['ein Brot']],
    ]);

    bangCauHoi($bai)->mountTableAction('edit', $q[1])->assertTableActionDataSet(['items_order' => "Satz eins.\nSatz zwei.\nSatz drei.", 'type' => 'order']);
    bangCauHoi($bai)->callTableAction('edit', $q[1], data: ['items_order' => "Satz zwei.\nSatz eins.\nSatz drei."])->assertHasNoTableActionErrors();
    expect($q[1]->refresh()->items)->toBe(['Satz zwei.', 'Satz eins.', 'Satz drei.']);
    bangCauHoi($bai)->assertTableColumnExists('type')->assertSee('Sắp xếp câu');
});

it('câu hỏi: lỗi theo loại báo đúng ô, không lưu', function (array $data, string $o) {
    bangCauHoi(taoBaiDoc())->callTableAction('create', data: ['kind' => 'detail', 'sort' => 1, ...$data])->assertHasTableActionErrors([$o]);
    expect(ReadingQuestion::query()->count())->toBe(0);
})->with([
    'order 2 câu' => [['type' => 'order', 'question' => 'Ordnen', 'items_order' => "a\nb"], 'items_order'],
    'order trùng' => [['type' => 'order', 'question' => 'Ordnen', 'items_order' => "a\nb\na"], 'items_order'],
    'gap không có ___' => [['type' => 'gap', 'question' => 'Anna kauft Brot.', 'answer' => 'Brot'], 'question'],
    'gap 6 đáp án khác' => [['type' => 'gap', 'question' => 'Anna kauft ___ .', 'answer' => 'Brot', 'items_gap' => ['a', 'b', 'c', 'd', 'e', 'f']], 'items_gap'],
    'tạo câu ghép bằng tay' => [['type' => 'match', 'question' => 'Ordnen Sie zu.'], 'type'],
    'tfn chưa chọn' => [['type' => 'tfn', 'question' => 'Anna kauft Milch.'], 'answer_tfn'],
]);

it('Đức–Anh đợt 4: sửa trạng thái câu ghép thì extra còn nguyên, ô Loại khoá; form bài đọc có mục tiêu, thời lượng', function () {
    $this->actingAs(nhanVien('content_reviewer'));
    $bai = taoBaiDoc(['code' => 'lesen-t-01', 'glossary' => json_encode([['de' => 'a', 'en' => 'b']])]);
    $cap = ['pairs' => [['Anna', 'kauft Brot'], ['Ben', 'kocht']], 'ev' => [null, null]];
    $id = taoCauHoiDoc($bai, ['type' => 'match', 'question' => 'Ordnen Sie zu.', 'answer' => '', 'distractors' => '[]', 'evidence' => null,
        'status' => 'draft', 'extra' => json_encode($cap)]);
    $q = ReadingQuestion::query()->findOrFail($id);

    bangCauHoi($bai)->mountTableAction('edit', $q)->assertTableActionDataSet(['type' => 'match']);
    bangCauHoi($bai)->callTableAction('edit', $q, data: ['status' => 'published'])->assertHasNoTableActionErrors();

    expect($q->refresh()->status)->toBe('published')->and($q->extra)->toEqual($cap)->and($q->extra['ev'])->toBe([null, null])->and($q->type)->toBe('match');

    Livewire::test(EditBaiDoc::class, ['record' => $bai])->assertSee('1 mục')
        ->fillForm(['objective' => 'Understand a shopping trip.', 'minutes' => 25])->call('save')->assertHasNoFormErrors();
    expect(ReadingText::query()->findOrFail($bai)->only(['objective', 'minutes']))->toBe(['objective' => 'Understand a shopping trip.', 'minutes' => 25]);
});
