<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\Nghe\RutTu;
use Illuminate\Support\Facades\DB;

// G5 tuần 4, mục tự kiểm 15, 16 (AI giả): AI rút từ một bài nghe; lưu mục đã chọn vào bộ thẻ, nhãn "AI, chưa duyệt".

beforeEach(function () {
    $this->seed();
    datGoiMo(false);
    batAi();
    $this->u = nguoiHocAi();
    $this->bai = taoBaiNghe();
    $this->actingAs($this->u);
});

/** Mẫu AI trả cho loại extract, mỗi mục đủ trường. */
function mucRut(string $de, string $vd = '', string $loai = 'word', string $maoTu = ''): array
{
    return ['de' => $de, 'type' => $loai, 'article' => $maoTu, 'forms' => '', 'vi' => "nghĩa {$de}", 'example_de' => $vd, 'example_vi' => $vd === '' ? '' : 'dịch'];
}

it('gợi ý đúng khuôn; mục rỗng, mục trùng bị bỏ; câu ví dụ không có trong bài bị bỏ; have đúng; nhật ký không có lời thoại', function () {
    $this->postJson('/api/v1/bo-cua-toi', ['name' => 'Cũ'])->assertCreated();
    $bo = (int) DB::table('decks')->where('owner_id', $this->u->id)->value('id');
    $this->postJson("/api/v1/bo-cua-toi/{$bo}/the-rieng", ['front' => 'Morgen', 'meaning' => 'buổi sáng'])->assertCreated();
    aiGia()->kich([(string) json_encode(['items' => [
        mucRut('Kaffee', 'Ich hätte gern einen Kaffee.', 'word', 'der'), mucRut('  '), mucRut('kaffee'), mucRut('Morgen', 'Das steht nicht im Text.'),
        mucRut('danke schön', 'Danke   schön.', 'phrase'),
    ]], JSON_UNESCAPED_UNICODE)]);

    $r = $this->postJson("/api/v1/nghe/{$this->bai}/tu-vung")->assertOk();
    expect($r->json('data.items'))->toBe([
        ['i' => 0, 'de' => 'Kaffee', 'type' => 'word', 'article' => 'der', 'forms' => '', 'vi' => 'nghĩa Kaffee', 'example_de' => 'Ich hätte gern einen Kaffee.', 'example_vi' => 'dịch', 'have' => false],
        ['i' => 3, 'de' => 'Morgen', 'type' => 'word', 'article' => '', 'forms' => '', 'vi' => 'nghĩa Morgen', 'example_de' => '', 'example_vi' => '', 'have' => true],
        ['i' => 4, 'de' => 'danke schön', 'type' => 'phrase', 'article' => '', 'forms' => '', 'vi' => 'nghĩa danke schön', 'example_de' => 'Danke schön.', 'example_vi' => 'dịch', 'have' => false],
    ])->and($r->json('data.truncated'))->toBeFalse()->and($r->json('meta.used'))->toBe(1);

    $yc = aiGia()->daNhan[0];
    expect($yc->loai)->toBe('extract')->and($yc->nguoiDung)->toContain('<input>Guten Morgen. Ich hätte gern einen Kaffee. Danke schön.</input>');
    $dong = DB::table('ai_requests')->where('kind', 'extract')->sole();
    expect([$dong->input_excerpt, $dong->context_type, (int) $dong->context_id])->toBe(['bài nghe #'.$this->bai, 'listening_clip', $this->bai])
        ->and((string) $dong->input_excerpt)->not->toContain('Kaffee');

    // Lần hai lấy từ bộ nhớ AI, không trừ lượt
    $this->postJson("/api/v1/nghe/{$this->bai}/tu-vung")->assertOk()->assertJsonPath('meta.cached', true)->assertJsonPath('meta.used', 1);
    expect(aiGia()->daNhan)->toHaveCount(1);
});

it('văn bản cắt ở 6.000 ký tự và báo truncated; bài dưới 3 câu 422; bài nháp và bài riêng người khác 404; khách 403', function () {
    $dai = implode("\n", array_map(fn (int $i) => sprintf('%d:%02d ', intdiv($i, 60), $i % 60).str_repeat('Wort ', 30).'Ende.', range(0, 59)));
    $lon = taoBaiNghe([], $dai);
    [$chu, $cat] = RutTu::vanBan($lon);
    expect($cat)->toBeTrue()->and(mb_strlen($chu))->toBeLessThanOrEqual(RutTu::KY_TU_TOI_DA)->and($chu)->toEndWith('Ende.');
    $this->postJson("/api/v1/nghe/{$lon}/tu-vung")->assertOk()->assertJsonPath('data.truncated', true);

    $ngan = taoBaiNghe([], "0:00 Hallo.\n0:02 Tschüss.");
    $this->postJson("/api/v1/nghe/{$ngan}/tu-vung")->assertUnprocessable()->assertJsonPath('code', 'rut_tu_ngan');
    $nhap = taoBaiNghe(['status' => 'draft']);
    $this->postJson("/api/v1/nghe/{$nhap}/tu-vung")->assertNotFound();
    $rieng = taoBaiNghe(['owner_user_id' => User::factory()->create()->id]);
    $this->postJson("/api/v1/nghe/{$rieng}/tu-vung")->assertNotFound();
    $this->postJson("/api/v1/nghe/{$rieng}/tu-vung/luu", ['items' => [['i' => 0, 'de' => 'x']]])->assertNotFound();

    config(['app.xem_thu' => true]);
    $this->actingAs(KhachXemThu::khach());
    $this->postJson("/api/v1/nghe/{$this->bai}/tu-vung")->assertForbidden();
});

it('lưu vào bộ mới: thẻ có nghĩa, ví dụ, extra.origin ai, nhãn ai ở bộ; mục have bị bỏ qua và đếm', function () {
    datGoiMo(true);
    $this->postJson('/api/v1/bo-cua-toi', ['name' => 'Cũ'])->assertCreated();
    $cu = (int) DB::table('decks')->where('owner_id', $this->u->id)->value('id');
    $this->postJson("/api/v1/bo-cua-toi/{$cu}/the-rieng", ['front' => 'Guten Morgen', 'meaning' => 'chào'])->assertCreated();
    $this->postJson("/api/v1/nghe/{$this->bai}/tu-vung")->assertOk()->assertJsonPath('data.items.1.have', true);

    $r = $this->postJson("/api/v1/nghe/{$this->bai}/tu-vung/luu", ['items' => [['i' => 0, 'de' => 'Kaffee'], ['i' => 1, 'de' => 'Guten Morgen']]])->assertCreated();
    $bo = (int) $r->json('data.deck_id');
    expect($r->json('data'))->toBe(['deck_id' => $bo, 'slug' => "bo-{$bo}", 'saved' => 1, 'skipped' => 1])
        ->and(DB::table('decks')->where('id', $bo)->value('name'))->toBe('Bài nghe: Im Café');
    $the = DB::table('cards')->where('owner_user_id', $this->u->id)->where('front', 'der Kaffee')->sole();
    expect(json_decode((string) $the->extra, true))->toBe(['origin' => 'ai', 'clip_id' => $this->bai])
        ->and(DB::table('card_translations')->where('card_id', $the->id)->value('meaning'))->toBe('cà phê')
        ->and(DB::table('card_examples')->where('card_id', $the->id)->value('sentence'))->toBe('Ich hätte gern einen Kaffee.');

    $this->getJson("/api/v1/bo-cua-toi/{$bo}")->assertOk()->assertJsonPath('data.cards.0.ai', true)->assertJsonPath('data.cards.0.own', true);

    // Sửa thẻ thì hết nhãn
    $this->putJson("/api/v1/the-rieng/{$the->id}", ['meaning' => 'cà phê (đồ uống)'])->assertOk();
    expect(DB::table('cards')->where('id', $the->id)->value('extra'))->toBeNull();
    $this->getJson("/api/v1/bo-cua-toi/{$bo}")->assertJsonMissingPath('data.cards.0.ai');
});

it('lưu vào bộ có sẵn; de lệch gợi ý 409; chỉ số lạ 422; bộ của người khác 404; bộ đầy và hết lượt bộ không lưu gì', function () {
    $this->postJson('/api/v1/bo-cua-toi', ['name' => 'Của tôi'])->assertCreated();
    $bo = (int) DB::table('decks')->where('owner_id', $this->u->id)->value('id');

    $this->postJson("/api/v1/nghe/{$this->bai}/tu-vung/luu", ['items' => [['i' => 2, 'de' => 'ich hätte gern …']], 'deck_id' => $bo])->assertCreated()
        ->assertJsonPath('data.deck_id', $bo)->assertJsonPath('data.saved', 1);
    $this->postJson("/api/v1/nghe/{$this->bai}/tu-vung/luu", ['items' => [['i' => 0, 'de' => 'Tee']], 'deck_id' => $bo])->assertStatus(409)->assertJsonPath('code', 'rut_tu_doi');
    $this->postJson("/api/v1/nghe/{$this->bai}/tu-vung/luu", ['items' => [['i' => 9, 'de' => 'x']], 'deck_id' => $bo])->assertUnprocessable()->assertJsonValidationErrors(['items.0.i']);
    $this->postJson("/api/v1/nghe/{$this->bai}/tu-vung/luu", ['items' => []])->assertUnprocessable();

    $khac = nguoiHocAi();
    $boKhac = (int) DB::table('decks')->insertGetId(['owner_type' => 'user', 'owner_id' => $khac->id, 'lang' => 'de', 'name' => 'Khác', 'visibility' => 'private', 'card_count' => 0, 'created_at' => time()]);
    $this->postJson("/api/v1/nghe/{$this->bai}/tu-vung/luu", ['items' => [['i' => 0, 'de' => 'Kaffee']], 'deck_id' => $boKhac])->assertNotFound();

    // Gói miễn phí: 1 bộ; tạo bộ mới thì bo_du_so, không lưu thẻ nào
    $truoc = DB::table('cards')->where('owner_user_id', $this->u->id)->count();
    $this->postJson("/api/v1/nghe/{$this->bai}/tu-vung/luu", ['items' => [['i' => 0, 'de' => 'Kaffee']]])->assertUnprocessable()->assertJsonPath('code', 'bo_du_so');
    expect(DB::table('cards')->where('owner_user_id', $this->u->id)->count())->toBe($truoc);
});

it('file tải dữ liệu có origin ai ở thẻ AI chưa sửa', function () {
    $this->postJson("/api/v1/nghe/{$this->bai}/tu-vung/luu", ['items' => [['i' => 0, 'de' => 'Kaffee']]])->assertCreated();
    $id = (int) DB::table('cards')->where('owner_user_id', $this->u->id)->value('id');

    $json = json_decode((string) $this->get('/api/v1/toi/du-lieu')->streamedContent(), true);
    $the = collect($json['own_cards'] ?? [])->firstWhere('id', $id);
    expect($the['origin'] ?? null)->toBe('ai')->and($the)->not->toHaveKey('extra');
});
