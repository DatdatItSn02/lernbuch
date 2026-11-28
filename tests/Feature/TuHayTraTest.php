<?php

use App\Filament\Pages\TrangTuHayTra;
use App\Filament\Resources\Thes\Pages\EditThe;
use App\Models\User;
use App\Support\QuanTri\TuHayTra;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;

// Từ hay được tra bằng AI: gộp kết quả Tra từ AI theo từ gốc, tạo thẻ nháp (AI không tự đưa gì vào kho thẻ).

beforeEach(fn () => $this->seed());

/** Một kết quả Tra từ AI trong cache. */
function traAi(string $lemma, int $hits, array $doi = [], ?int $hetHan = null, ?string $hash = null): string
{
    $hash ??= hash('sha256', $lemma.'|'.$hits.'|'.json_encode($doi));
    DB::table('ai_cache')->insert([
        'hash' => $hash, 'kind' => 'lookup', 'hits' => $hits, 'created_at' => now()->getTimestamp() - 100, 'last_hit_at' => now()->getTimestamp() - $hits,
        'expires_at' => $hetHan ?? now()->getTimestamp() + 86400,
        'response' => json_encode($doi + [
            'lemma' => $lemma, 'pos' => 'Nomen', 'gender' => 'n', 'plural' => 'die Fernwehs', 'forms' => [],
            'meanings_vi' => ['nỗi nhớ những nơi xa', 'khao khát đi xa'], 'examples' => [['de' => 'Ich habe Fernweh.', 'vi' => 'Tôi muốn đi xa.']],
            'collocations' => [], 'level' => 'B2',
        ], JSON_UNESCAPED_UNICODE),
    ]);

    return $hash;
}

it('gộp theo từ gốc: số lần là tổng; Essen và essen là hai dòng; bản hết hạn, bản hỏng bị bỏ; từ đã có thẻ ghi rõ', function () {
    (new NoiDungThuSeeder)->tao();
    traAi('Fernweh', 4);
    traAi('Fernweh', 1, ['level' => 'C1']);
    traAi('Essen', 2);
    traAi('essen', 0, ['gender' => '', 'pos' => 'Verb']);
    traAi('Altes', 50, [], now()->getTimestamp() - 10);
    DB::table('ai_cache')->insert(['hash' => str_repeat('a', 64), 'kind' => 'lookup', 'hits' => 9, 'response' => '{"x": 1}', 'created_at' => 1]);
    traAi('Brötchen', 3);

    $ds = collect(TuHayTra::danhSach())->keyBy('lemma');

    expect($ds->keys()->all())->toBe(['Fernweh', 'Brötchen', 'Essen', 'essen'])
        ->and($ds['Fernweh']['so_lan'])->toBe(7)
        ->and($ds['Fernweh']['tu'])->toBe('das Fernweh')
        ->and($ds['Fernweh']['nghia'])->toBe('nỗi nhớ những nơi xa')
        ->and($ds['Fernweh']['co_the'])->toBeFalse()
        ->and($ds['Brötchen']['co_the'])->toBeTrue()
        ->and($ds['essen']['tu'])->toBe('essen');
});

it('Tạo thẻ nháp: đúng mạo từ, nghĩa, câu ví dụ, nguồn AI soạn người duyệt; bấm lần hai không tạo thêm; người học không thấy', function () {
    $nv = nhanVien('content_editor');
    $this->actingAs($nv);
    $hash = traAi('Fernweh', 4);

    $the = TuHayTra::taoThe($hash, $nv);
    expect($the->status)->toBe('draft')
        ->and($the->front)->toBe('das Fernweh')->and($the->article)->toBe('das')->and($the->gender)->toBe('n')->and($the->pos)->toBe('noun')
        ->and($the->level)->toBe(4)->and($the->topic_id)->toBeNull()
        ->and((int) $the->source_id)->toBe((int) DB::table('content_sources')->where('code', 'ai_reviewed')->value('id'))
        ->and(DB::table('card_translations')->where('card_id', $the->id)->value('meaning'))->toBe('nỗi nhớ những nơi xa; khao khát đi xa')
        ->and(DB::table('card_examples')->where('card_id', $the->id)->value('sentence'))->toBe('Ich habe Fernweh.')
        ->and(dongNhatKy('the.tao_tu_ai')['actor_id'])->toBe($nv->id)
        ->and(TuHayTra::taoThe($hash, $nv)->id)->toBe($the->id)
        ->and(DB::table('cards')->where('card_key', 'ai-fernweh')->count())->toBe(1);

    $this->actingAs(User::factory()->create())->getJson('/api/v1/the/'.$the->id)->assertNotFound();
});

it('trang: thiếu content.edit thì 403; bấm Tạo thẻ nháp chuyển tới trang sửa thẻ; lưu xuất bản khi chưa có chủ đề thì báo lỗi ở ô chủ đề', function () {
    $hash = traAi('Fernweh', 4);
    $this->actingAs(nhanVien('support'))->get('/admin/tu-hay-tra')->assertForbidden();

    $nv = nhanVien('content_reviewer');
    $this->actingAs($nv)->get('/admin/tu-hay-tra')->assertOk()->assertSee('das Fernweh')->assertSee('Tạo thẻ nháp');
    Livewire::test(TrangTuHayTra::class)->call('taoThe', $hash)->assertRedirectContains('/admin/the/');

    $id = (int) DB::table('cards')->where('card_key', 'ai-fernweh')->value('id');
    Livewire::test(EditThe::class, ['record' => $id])->fillForm(['status' => 'published'])->call('save')->assertHasFormErrors(['topic_id']);
    expect(DB::table('cards')->where('id', $id)->value('status'))->toBe('draft');
});

it('chưa có lượt Tra từ AI nào: trang báo chưa có, không lỗi', function () {
    $this->actingAs(nhanVien('content_editor'))->get('/admin/tu-hay-tra')->assertOk()->assertSee('Chưa có lượt Tra từ AI nào.');
});
