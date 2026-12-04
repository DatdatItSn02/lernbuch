<?php

use App\Models\User;
use App\Support\Hoc\TheRieng;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G5 tuần 1, mục tự kiểm 5 và 7: thẻ tự viết; thẻ tự viết không dùng AI, báo lỗi, Viết câu.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao();
});

/** @param array<string, mixed> $doi */
function vietThe($t, int $bo, array $doi = []): int
{
    return (int) $t->postJson("/api/v1/bo-cua-toi/{$bo}/the-rieng", [
        'front' => 'Brezel', 'article' => 'die', 'forms' => 'die Brezeln', 'meaning' => 'bánh xoắn',
        'example' => 'Die Brezel ist salzig.', 'example_meaning' => 'Bánh xoắn mặn.', 'note' => 'món của Bayern', ...$doi,
    ])->assertCreated()->json('data.id');
}

it('viết thẻ: đủ ba bảng, đúng card_key, giống, search_text; ký tự điều khiển bị bỏ; chủ thẻ tra từ thấy, người khác không', function () {
    $this->actingAs($u = User::factory()->create());
    $bo = taoBo($this);
    $r = $this->postJson("/api/v1/bo-cua-toi/{$bo}/the-rieng", [
        'front' => "Bre\u{0007}zel  ", 'article' => 'die', 'forms' => 'die Brezeln', 'meaning' => 'bánh  xoắn',
        'example' => 'Die Brezel ist salzig.', 'example_meaning' => 'Bánh xoắn mặn.', 'note' => 'món của Bayern',
    ])->assertCreated();
    $id = (int) $r->json('data.id');

    expect($r->json('data'))->toMatchArray(['own' => true, 'article' => 'die'])
        ->and($r->json('data.meanings'))->toBe(['vi' => 'bánh xoắn']);
    $the = DB::table('cards')->find($id);
    expect($the->owner_user_id)->toBe($u->id)->and($the->front)->toBe('die Bre zel')->and($the->gender)->toBe('f')
        ->and($the->card_key)->toStartWith('u'.$u->id.'-')->and($the->topic_id)->toBeNull()->and($the->status)->toBe('published')
        ->and($the->search_text)->toContain('banh xoan')
        ->and(DB::table('card_examples')->where('card_id', $id)->first())->toMatchObject(['sort' => 0, 'sentence' => 'Die Brezel ist salzig.', 'is_manual' => 1])
        ->and(json_decode((string) DB::table('card_examples')->where('card_id', $id)->value('translations'), true))->toBe(['vi' => 'Bánh xoắn mặn.'])
        ->and(DB::table('deck_cards')->where('deck_id', $bo)->pluck('card_id')->all())->toBe([$id]);

    $this->getJson("/api/v1/the/{$id}")->assertOk()->assertJsonPath('data.own', true);
    expect(collect($this->getJson('/api/v1/tra-tu?q=xoan')->json('data'))->pluck('id')->all())->toContain($id);
    $this->actingAs(User::factory()->create());
    expect(collect($this->getJson('/api/v1/tra-tu?q=xoan')->json('data'))->pluck('id')->all())->not->toContain($id);
});

it('ô sai: mặt trước không có chữ cái, thiếu nghĩa, quá dài, mạo từ lạ, chỉ có ký tự điều khiển → 422; quá 1.000 thẻ → the_rieng_du_so', function () {
    $this->actingAs($u = User::factory()->create());
    $bo = taoBo($this);
    $sai = [
        ['front' => '123 !!', 'meaning' => 'x'],
        ['front' => 'Brot'],
        ['front' => str_repeat('a', 201), 'meaning' => 'x'],
        ['front' => 'Brot', 'meaning' => str_repeat('a', 301)],
        ['front' => 'Brot', 'meaning' => 'x', 'article' => 'den'],
        ['front' => 'Brot', 'meaning' => "\u{0001}\u{0002}"],
    ];
    foreach ($sai as $d) {
        $this->postJson("/api/v1/bo-cua-toi/{$bo}/the-rieng", $d)->assertUnprocessable();
    }
    expect(DB::table('cards')->where('owner_user_id', $u->id)->count())->toBe(0);

    $mau = (array) DB::table('cards')->where('id', $this->m->the['das Brot'])->first();
    unset($mau['id']);
    DB::table('cards')->insert(array_map(fn (int $i) => [...$mau, 'card_key' => 'u-gia-'.$i, 'owner_user_id' => $u->id], range(1, TheRieng::THE_RIENG_TOI_DA)));
    $this->postJson("/api/v1/bo-cua-toi/{$bo}/the-rieng", ['front' => 'Brot', 'meaning' => 'x'])->assertUnprocessable()->assertJson(['code' => 'the_rieng_du_so']);
});

it('sửa thẻ: chỉ ô gửi đổi, search_text tính lại, nghĩa theo tiếng của người sửa, câu ví dụ thay được', function () {
    $this->actingAs($u = User::factory()->create());
    $bo = taoBo($this);
    $id = vietThe($this, $bo);
    $this->putJson("/api/v1/the-rieng/{$id}", ['front' => 'Laugenbrezel', 'example' => null])->assertOk()->assertJsonPath('data.front', 'die Laugenbrezel')
        ->assertJsonPath('data.word', 'Laugenbrezel')->assertJsonPath('data.article', 'die');
    // Đổi mạo từ: mặt trước ghép lại theo mạo từ mới; bỏ mạo từ thì giữ chữ
    $this->putJson("/api/v1/the-rieng/{$id}", ['article' => 'das'])->assertOk()->assertJsonPath('data.front', 'das Laugenbrezel');
    $this->putJson("/api/v1/the-rieng/{$id}", ['article' => null])->assertOk()->assertJsonPath('data.front', 'Laugenbrezel');
    $this->putJson("/api/v1/the-rieng/{$id}", ['article' => 'die'])->assertOk();
    $the = DB::table('cards')->find($id);
    expect($the->note)->toBe('món của Bayern')->and($the->search_text)->toContain('laugenbrezel')->and($the->search_text)->toContain('banh xoan')
        ->and(DB::table('card_examples')->where('card_id', $id)->count())->toBe(0);

    $u->forceFill(['ui_locale' => 'en'])->save();
    $this->putJson("/api/v1/the-rieng/{$id}", ['meaning' => 'pretzel'])->assertOk();
    expect(DB::table('card_translations')->where('card_id', $id)->pluck('meaning', 'lang')->all())->toBe(['en' => 'pretzel', 'vi' => 'bánh xoắn'])
        ->and(DB::table('cards')->find($id)->search_text)->toContain('pretzel');
    $this->putJson("/api/v1/the-rieng/{$id}", ['front' => '  '])->assertUnprocessable();
    $this->putJson('/api/v1/the-rieng/'.$this->m->the['das Brot'], ['meaning' => 'x'])->assertNotFound();
});

it('bỏ khỏi bộ cuối thì thẻ bị xoá, còn ở bộ khác thì giữ; xoá bộ xoá thẻ chỉ nằm trong bộ đó; tiến độ và lịch sử học còn nguyên', function () {
    $this->actingAs($u = User::factory()->create());
    $a = taoBo($this, 'A');
    $b = taoBo($this, 'B');
    $chung = vietThe($this, $a, ['front' => 'Semmel']);
    $rieng = vietThe($this, $a, ['front' => 'Breze']);
    $this->postJson("/api/v1/bo-cua-toi/{$b}/the", ['card_ids' => [$chung]])->assertOk()->assertJsonPath('data.added', 1);
    DB::table('card_progress')->insert(['user_id' => $u->id, 'card_id' => $rieng, 'box' => 2, 'reps' => 1, 'lapses' => 0, 'due_at' => 1]);
    DB::table('review_logs')->insert(['user_id' => $u->id, 'card_id' => $rieng, 'rating' => 2, 'mode' => 'flashcard', 'box_before' => 0, 'box_after' => 2, 'reviewed_at' => now()->getTimestamp()]);

    $this->deleteJson("/api/v1/bo-cua-toi/{$a}/the/{$chung}")->assertOk()->assertJsonPath('data.deleted_card', false);
    expect(DB::table('cards')->find($chung)->deleted_at)->toBeNull();
    $this->deleteJson("/api/v1/bo-cua-toi/{$b}/the/{$chung}")->assertOk()->assertJsonPath('data', ['deleted_card' => true, 'count' => 0]);
    expect(DB::table('cards')->find($chung)->deleted_at)->not->toBeNull();
    $this->getJson("/api/v1/the/{$chung}")->assertNotFound();

    $this->deleteJson("/api/v1/bo-cua-toi/{$a}")->assertNoContent();
    expect(DB::table('cards')->find($rieng)->deleted_at)->not->toBeNull()
        ->and(DB::table('card_progress')->where('card_id', $rieng)->count())->toBe(1)
        ->and(DB::table('review_logs')->where('card_id', $rieng)->count())->toBe(1);
    $this->getJson('/api/v1/bo-cua-toi')->assertJsonPath('meta.own_cards', 0);
});

it('thẻ tự viết: AI (3 đường), báo lỗi nội dung → 404; Viết câu không lấy; thẻ hệ thống không có own', function () {
    batAi();
    $u = nguoiHocAi();
    $this->actingAs($u);
    $bo = taoBo($this);
    $id = vietThe($this, $bo);

    $this->postJson('/api/v1/ai/giai-thich-tu', ['card_id' => $id])->assertNotFound();
    $this->postJson('/api/v1/bao-loi', ['target_type' => 'card', 'target_id' => $id, 'reason' => 'wrong_meaning'])->assertNotFound();
    $this->postJson('/api/v1/bao-loi', ['target_type' => 'card', 'target_id' => $this->m->the['das Brot'], 'reason' => 'wrong_meaning'])->assertCreated();
    $this->getJson('/api/v1/the/'.$this->m->the['das Brot'])->assertOk()->assertJsonMissingPath('data.own');
    expect(collect($this->getJson('/api/v1/bai-tap/viet-cau?n=50')->json('data'))->pluck('id')->all())->not->toContain($id);
});
