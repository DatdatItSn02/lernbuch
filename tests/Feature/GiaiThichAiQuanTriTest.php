<?php

use App\Filament\Resources\GiaiThichAis\Pages\EditGiaiThichAi;
use App\Filament\Resources\GiaiThichAis\Pages\ListGiaiThichAis;
use App\Models\CardAiExplanation;
use App\Models\User;
use App\Support\Ai\GiaiThichTu;
use Database\Seeders\NoiDungThuSeeder;
use Filament\Forms\Components\Repeater;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;

// Trang quản trị "Lời giải thích AI" (26/12/2026, docs/viec-giai-thich-chung.md): đọc, tìm, sửa, duyệt, xoá. Sửa chữ thì tính là đã duyệt;
// xoá thì xoá cả bộ nhớ đệm của câu trả lời đó để lần bấm sau AI viết bản mới.

beforeEach(function () {
    $this->seed();
    (new NoiDungThuSeeder)->tao();
    batAi();
    $this->bienTap = nhanVien('content_editor');
    $this->brot = giaiThichDaLuu('das Brot', 'bánh mì');
    $this->mehl = giaiThichDaLuu('das Mehl', 'bột mì', ['reviewed_at' => time() - 100]);
    $this->en = giaiThichDaLuu('das Brot', 'bread', ['lang' => 'en']);
    $this->hoanTac = Repeater::fake();
});

afterEach(fn () => ($this->hoanTac)());

/** @param array<string, mixed> $doi */
function giaiThichDaLuu(string $tu, string $nghia, array $doi = []): CardAiExplanation
{
    $id = DB::table('card_ai_explanations')->insertGetId($doi + [
        'card_id' => theMau($tu), 'lang' => 'vi', 'src_hash' => GiaiThichTu::khoaNguon($tu, $nghia), 'model' => 'gemini-3.1-flash-lite',
        'content' => json_encode(['meaning' => "Nghĩa của {$tu}.", 'usage' => 'Cách dùng.', 'examples' => [['de' => 'Ich backe.', 'vi' => 'Tôi nướng bánh.']], 'common_mistakes' => ['Quên mạo từ.']], JSON_UNESCAPED_UNICODE),
        'created_at' => time(), 'updated_at' => time(),
    ]);

    return CardAiExplanation::query()->findOrFail($id);
}

it('trang cần content.edit: biên tập viên xem được, nhân viên hỗ trợ và người học thì 403; không có nút tạo', function () {
    $this->actingAs($this->bienTap)->get('/admin/giai-thich-ai')->assertOk()
        ->assertSee('Lời giải thích AI')->assertSee('das Brot')->assertSee('Nghĩa của das Mehl.')->assertSee('Chưa duyệt')->assertSee('Đã duyệt');
    $this->get('/admin/giai-thich-ai/create')->assertNotFound();

    foreach ([nhanVien('support'), User::factory()->create()] as $nguoi) {
        $this->actingAs($nguoi)->get('/admin/giai-thich-ai')->assertForbidden();
        $this->actingAs($nguoi)->get('/admin/giai-thich-ai/'.$this->brot->id.'/edit')->assertForbidden();
    }
});

it('lọc theo trạng thái, theo tiếng; tìm theo từ của thẻ', function () {
    $this->actingAs($this->bienTap);

    Livewire::test(ListGiaiThichAis::class)->filterTable('trang_thai', 'chua')->assertCanSeeTableRecords([$this->brot, $this->en])->assertCanNotSeeTableRecords([$this->mehl]);
    Livewire::test(ListGiaiThichAis::class)->filterTable('trang_thai', 'da')->assertCanSeeTableRecords([$this->mehl])->assertCountTableRecords(1);
    Livewire::test(ListGiaiThichAis::class)->filterTable('lang', 'en')->assertCanSeeTableRecords([$this->en])->assertCountTableRecords(1);
    Livewire::test(ListGiaiThichAis::class)->searchTable('Mehl')->assertCanSeeTableRecords([$this->mehl])->assertCountTableRecords(1);
    Livewire::test(ListGiaiThichAis::class)->searchTable('100%')->assertCountTableRecords(0);
});

it('sửa: đổi chữ thì lưu cả ba phần, thành đã duyệt, có nhật ký, người học thấy ngay; không đổi chữ thì giữ nguyên; câu ví dụ của bản lưu cũ không có ô sửa và không mất', function () {
    $this->actingAs($this->bienTap);

    Livewire::test(EditGiaiThichAi::class, ['record' => $this->brot->id])->assertFormSet(['meaning' => 'Nghĩa của das Brot.', 'usage' => 'Cách dùng.'])
        ->assertFormFieldDoesNotExist('examples')->call('save')->assertHasNoFormErrors();
    expect($this->brot->fresh()->reviewed_at)->toBeNull()->and($this->brot->fresh()->content)->toEqual($this->brot->content);

    Livewire::test(EditGiaiThichAi::class, ['record' => $this->brot->id])->fillForm([
        'meaning' => '  Bánh mì nói chung.  ', 'usage' => '',
        // Ô lặp một cột: trong form mỗi dòng là một mảng có khoá là tên ô
        'common_mistakes' => [['chu' => ' Nói "ein Brot" khi muốn nói một lát bánh. ']],
    ])->call('save')->assertHasNoFormErrors();
    $d = $this->brot->fresh();
    expect($d->content)->toEqual([
        'meaning' => 'Bánh mì nói chung.', 'usage' => '',
        'common_mistakes' => ['Nói "ein Brot" khi muốn nói một lát bánh.'],
        'examples' => [['de' => 'Ich backe.', 'vi' => 'Tôi nướng bánh.']],
    ])->and($d->reviewed_at)->toBeInt()->toBeGreaterThan(0)->and($d->reviewed_by)->toBe($this->bienTap->id)->and($d->updated_by)->toBe($this->bienTap->id)
        ->and(dongNhatKy('card_ai_explanation.update')['subject_id'])->toBe($d->id);

    $this->actingAs(User::factory()->create(['ui_locale' => 'vi']));
    $this->getJson('/api/v1/the/'.$d->card_id)->assertJsonPath('data.ai_explain.meaning', 'Bánh mì nói chung.')->assertJsonPath('data.ai_explain.reviewed', true)
        ->assertJsonPath('data.ai_explain.examples', []);

    // Bản AI viết từ 01/01/2027 không có câu ví dụ: sửa xong vẫn không có
    $moi = giaiThichDaLuu('backen', 'nướng (bánh)', ['content' => json_encode(['meaning' => 'Nướng bánh.', 'usage' => '', 'common_mistakes' => []], JSON_UNESCAPED_UNICODE)]);
    $this->actingAs($this->bienTap);
    Livewire::test(EditGiaiThichAi::class, ['record' => $moi->id])->fillForm(['usage' => 'Nói về bánh trong lò.'])->call('save')->assertHasNoFormErrors();
    expect($moi->fresh()->content)->toEqual(['meaning' => 'Nướng bánh.', 'usage' => 'Nói về bánh trong lò.', 'common_mistakes' => []]);
});

it('sửa hỏng: nghĩa trống, dài quá, lỗi hay gặp trống, quá năm lỗi thì báo lỗi ở ô, không lưu gì', function () {
    $this->actingAs($this->bienTap);
    $sua = fn (array $o) => Livewire::test(EditGiaiThichAi::class, ['record' => $this->brot->id])->fillForm($o)->call('save');

    $sua(['meaning' => ''])->assertHasFormErrors(['meaning' => 'required']);
    $sua(['meaning' => str_repeat('a', 601)])->assertHasFormErrors(['meaning' => 'max']);
    $sua(['usage' => str_repeat('a', 801)])->assertHasFormErrors(['usage' => 'max']);
    $sua(['common_mistakes' => array_fill(0, 6, ['chu' => 'a'])])->assertHasFormErrors(['common_mistakes']);
    $sua(['common_mistakes' => [['chu' => '']]])->assertHasFormErrors();
    expect($this->brot->fresh()->only(['content', 'reviewed_at']))->toEqual($this->brot->only(['content', 'reviewed_at']));
});

it('duyệt từng dòng, hàng loạt và ở trang sửa: không đổi chữ; dòng đã duyệt không có nút Duyệt', function () {
    $this->actingAs($this->bienTap);

    Livewire::test(ListGiaiThichAis::class)->assertTableActionHidden('duyet', $this->mehl)->callTableAction('duyet', $this->brot);
    expect($this->brot->fresh()->reviewed_by)->toBe($this->bienTap->id)->and($this->brot->fresh()->content)->toEqual($this->brot->content);

    $luc = $this->mehl->reviewed_at;
    Livewire::test(ListGiaiThichAis::class)->callTableBulkAction('duyet-nhieu', [$this->mehl, $this->en]);
    expect($this->en->fresh()->reviewed_at)->not->toBeNull()->and($this->mehl->fresh()->reviewed_at)->toBe($luc);

    $backen = giaiThichDaLuu('backen', 'nướng (bánh)');
    Livewire::test(EditGiaiThichAi::class, ['record' => $backen->id])->callAction('duyet');
    expect($backen->fresh()->reviewed_at)->not->toBeNull();
});

it('xoá: mất cả mục nhớ đệm của câu trả lời đó, người bấm sau nhận bản AI viết mới', function () {
    $hoc = nguoiHocAi();
    $this->actingAs($hoc);
    $cu = giaiThich(theMau('backen'))->assertOk()->json('data.id');
    DB::table('ai_cache')->insert(['hash' => str_repeat('b', 64), 'kind' => 'word', 'response' => '{}', 'created_at' => time()]);

    $this->actingAs($this->bienTap, 'web');
    Livewire::test(ListGiaiThichAis::class)->callTableAction('delete', CardAiExplanation::query()->findOrFail($cu));
    expect(CardAiExplanation::query()->find($cu))->toBeNull()
        ->and(DB::table('ai_cache')->pluck('hash')->all())->toBe([str_repeat('b', 64)])
        ->and(dongNhatKy('card_ai_explanation.delete')['subject_id'])->toBe($cu);

    $this->actingAs($hoc);
    giaiThich(theMau('backen'))->assertOk()->assertJsonPath('meta.cached', false);
    expect(aiGia()->daNhan)->toHaveCount(2);

    // Dòng không có mục nhớ đệm (người tạo tay trong database): xoá vẫn được
    $this->actingAs($this->bienTap, 'web');
    Livewire::test(EditGiaiThichAi::class, ['record' => $this->mehl->id])->callAction('delete');
    expect(CardAiExplanation::query()->find($this->mehl->id))->toBeNull();
});

it('thẻ của lời giải thích đã bị xoá: danh sách và trang sửa vẫn mở được', function () {
    DB::table('cards')->where('id', $this->brot->card_id)->delete();
    $this->actingAs($this->bienTap)->get('/admin/giai-thich-ai')->assertOk()->assertSee('(thẻ đã xoá)');
    $this->get('/admin/giai-thich-ai/'.$this->brot->id.'/edit')->assertOk()->assertSee('(thẻ đã xoá)');
});
