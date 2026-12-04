<?php

use App\Models\User;
use App\Support\Hoc\BoThe;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G5 tuần 1, mục tự kiểm 1 đến 4: bộ thẻ của tôi (API bo-cua-toi).

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao();
});

it('tạo, sửa, xoá bộ; tên rỗng, tên quá 80 ký tự → 422; danh sách đúng số thẻ, đến hạn, chưa học, mới sửa trước; ?the= có has', function () {
    $this->actingAs(User::factory()->create());
    $this->postJson('/api/v1/bo-cua-toi', ['name' => '   '])->assertUnprocessable()->assertJsonValidationErrors('name');
    $this->postJson('/api/v1/bo-cua-toi', ['name' => str_repeat('a', 81)])->assertUnprocessable()->assertJsonValidationErrors('name');
    $this->postJson('/api/v1/bo-cua-toi', ['name' => "Bộ\u{0007}  một", 'description' => ' mô tả '])->assertCreated()
        ->assertJsonPath('data.name', 'Bộ một')->assertJsonPath('data.description', 'mô tả')->assertJsonPath('data.count', 0);

    $a = taoBo($this, 'Bộ A');
    $this->travel(5)->seconds();
    $b = taoBo($this, 'Bộ B');
    $this->travel(5)->seconds();
    $this->postJson("/api/v1/bo-cua-toi/{$a}/the", ['card_ids' => [$this->m->the['das Brot'], $this->m->the['das Mehl']]])->assertOk()
        ->assertJsonPath('data', ['added' => 2, 'skipped' => 0, 'count' => 2]);

    $r = $this->getJson('/api/v1/bo-cua-toi?the='.$this->m->the['das Brot'])->assertOk();
    $bo = collect($r->json('data'))->keyBy('id');
    expect($r->json('data.0.id'))->toBe($a)
        ->and($bo[$a])->toMatchArray(['slug' => 'bo-'.$a, 'name' => 'Bộ A', 'count' => 2, 'due' => 0, 'new' => 2, 'has' => true])
        ->and($bo[$b])->toMatchArray(['count' => 0, 'has' => false])
        ->and($r->json('meta'))->toMatchArray(['can_create' => true, 'own_cards' => 0]);

    $this->putJson("/api/v1/bo-cua-toi/{$b}", ['name' => 'Bộ B mới'])->assertOk()->assertJsonPath('data.name', 'Bộ B mới');
    $this->putJson("/api/v1/bo-cua-toi/{$b}", ['name' => ''])->assertUnprocessable();
    $this->deleteJson("/api/v1/bo-cua-toi/{$a}")->assertNoContent();
    $this->getJson("/api/v1/bo-cua-toi/{$a}")->assertNotFound();
    expect(DB::table('deck_cards')->where('deck_id', $a)->count())->toBe(0)
        ->and(DB::table('decks')->find($a)->deleted_at)->not->toBeNull()
        ->and(collect($this->getJson('/api/v1/bo-cua-toi')->json('data'))->pluck('id')->all())->not->toContain($a);
});

it('người A không đọc, không sửa, không xoá, không thêm bớt thẻ được ở bộ và thẻ tự viết của người B (404)', function () {
    $b = User::factory()->create();
    $this->actingAs($b);
    $boB = taoBo($this, 'Bộ của B');
    $this->postJson("/api/v1/bo-cua-toi/{$boB}/the", ['card_ids' => [$this->m->the['das Brot']]])->assertOk();
    $theB = (int) $this->postJson("/api/v1/bo-cua-toi/{$boB}/the-rieng", ['front' => 'die Brezel', 'meaning' => 'bánh xoắn'])->assertCreated()->json('data.id');
    $truoc = [DB::table('decks')->find($boB), DB::table('deck_cards')->where('deck_id', $boB)->get(), DB::table('cards')->find($theB)];

    $this->actingAs(User::factory()->create());
    $this->getJson("/api/v1/bo-cua-toi/{$boB}")->assertNotFound();
    $this->putJson("/api/v1/bo-cua-toi/{$boB}", ['name' => 'Của tôi'])->assertNotFound();
    $this->deleteJson("/api/v1/bo-cua-toi/{$boB}")->assertNotFound();
    $this->postJson("/api/v1/bo-cua-toi/{$boB}/the", ['card_ids' => [$this->m->the['das Mehl']]])->assertNotFound();
    $this->deleteJson("/api/v1/bo-cua-toi/{$boB}/the/".$this->m->the['das Brot'])->assertNotFound();
    $this->postJson("/api/v1/bo-cua-toi/{$boB}/the-rieng", ['front' => 'x', 'meaning' => 'y'])->assertNotFound();
    $this->putJson("/api/v1/the-rieng/{$theB}", ['meaning' => 'của A'])->assertNotFound();
    // Thẻ tự viết của B: A không xem, không thêm được vào bộ của A
    $this->getJson("/api/v1/the/{$theB}")->assertNotFound();
    $boA = taoBo($this, 'Bộ của A');
    $this->postJson("/api/v1/bo-cua-toi/{$boA}/the", ['card_ids' => [$theB]])->assertOk()->assertJsonPath('data', ['added' => 0, 'skipped' => 1, 'count' => 0]);
    $this->postJson('/api/v1/hoc/phien', ['topic' => 'bo-'.$boB])->assertNotFound();
    $this->getJson('/api/v1/hoc/tai/bo-'.$boB)->assertNotFound();

    expect([DB::table('decks')->find($boB), DB::table('deck_cards')->where('deck_id', $boB)->get(), DB::table('cards')->find($theB)])->toEqual($truoc);
});

it('số bộ theo gói: gói cho 1 bộ thì bộ thứ hai 422 bo_du_so, bộ đã có vẫn dùng được; không giới hạn thì tới 50; khách chỉ đọc danh sách rỗng', function () {
    datGoiMo(false);
    $this->actingAs($u = User::factory()->create());
    $a = taoBo($this);
    $this->postJson('/api/v1/bo-cua-toi', ['name' => 'Thứ hai'])->assertUnprocessable()->assertJson(['code' => 'bo_du_so', 'limit' => 1]);
    $this->getJson('/api/v1/bo-cua-toi')->assertJsonPath('meta.can_create', false)->assertJsonPath('meta.limit', 1);
    $this->postJson("/api/v1/bo-cua-toi/{$a}/the", ['card_ids' => [$this->m->the['das Brot']]])->assertOk();
    $this->postJson('/api/v1/hoc/phien', ['topic' => 'bo-'.$a])->assertCreated();

    datGoiMo(true);
    expect(BoThe::soBoDuocTao($u))->toBe(BoThe::BO_TOI_DA);
    for ($i = 2; $i <= BoThe::BO_TOI_DA; $i++) {
        taoBo($this, 'Bộ '.$i);
    }
    $this->postJson('/api/v1/bo-cua-toi', ['name' => 'Bộ 51'])->assertUnprocessable()->assertJson(['code' => 'bo_du_so', 'limit' => 50]);

    config(['app.xem_thu' => true]);
    $this->app['auth']->forgetGuards();
    $this->getJson('/api/v1/bo-cua-toi')->assertOk()->assertJsonPath('data', [])->assertJsonPath('meta.can_create', false);
    $this->postJson('/api/v1/bo-cua-toi', ['name' => 'Khách'])->assertForbidden()->assertJson(['code' => 'khach_khong_gui']);
    $this->putJson('/api/v1/the-rieng/1', ['meaning' => 'x'])->assertForbidden();
});

it('thêm thẻ: thẻ nháp, thẻ riêng của người khác, mã không có bị bỏ qua; không nhân đôi; quá 500 → 422 không thêm thẻ nào; quá 100 mã một lần → 422; bỏ thẻ không có → 404; card_count khớp', function () {
    $this->actingAs(User::factory()->create());
    $theNguoiKhac = (int) $this->postJson('/api/v1/bo-cua-toi/'.taoBo($this).'/the-rieng', ['front' => 'Brezel', 'meaning' => 'x'])->json('data.id');
    $this->actingAs(User::factory()->create());
    $bo = taoBo($this);
    $brot = $this->m->the['das Brot'];

    $this->postJson("/api/v1/bo-cua-toi/{$bo}/the", ['card_ids' => [$brot, $brot, $this->m->the['der Teig'], $theNguoiKhac, 999999]])->assertOk()
        ->assertJsonPath('data', ['added' => 1, 'skipped' => 3, 'count' => 1]);
    $this->postJson("/api/v1/bo-cua-toi/{$bo}/the", ['card_ids' => [$brot]])->assertOk()->assertJsonPath('data', ['added' => 0, 'skipped' => 1, 'count' => 1]);
    $this->postJson("/api/v1/bo-cua-toi/{$bo}/the", ['card_ids' => range(1, 101)])->assertUnprocessable()->assertJsonValidationErrors('card_ids');
    $this->postJson("/api/v1/bo-cua-toi/{$bo}/the", ['card_ids' => []])->assertUnprocessable();
    $this->deleteJson("/api/v1/bo-cua-toi/{$bo}/the/".$this->m->the['das Mehl'])->assertNotFound();

    // Đầy: 499 dòng giả + 1 thẻ thật = 500; thêm 1 thẻ nữa thì 422, không thêm gì
    DB::table('deck_cards')->insert(array_map(fn (int $i) => ['deck_id' => $bo, 'card_id' => 900000 + $i, 'sort' => $i + 1, 'added_at' => 1], range(1, 499)));
    $this->postJson("/api/v1/bo-cua-toi/{$bo}/the", ['card_ids' => [$this->m->the['das Mehl'], $this->m->the['backen']]])->assertUnprocessable()->assertJson(['code' => 'bo_day']);
    expect(DB::table('deck_cards')->where('deck_id', $bo)->count())->toBe(500);

    DB::table('deck_cards')->where('deck_id', $bo)->where('card_id', '>=', 900000)->delete();
    $this->deleteJson("/api/v1/bo-cua-toi/{$bo}/the/{$brot}")->assertOk()->assertJsonPath('data', ['deleted_card' => false, 'count' => 0]);
    expect((int) DB::table('decks')->find($bo)->card_count)->toBe(DB::table('deck_cards')->where('deck_id', $bo)->count());
});

it('trang một bộ: thẻ theo thứ tự thêm, phân trang 20, tiến độ; thẻ hệ thống bị gỡ xuất bản tự biến khỏi bộ', function () {
    $this->actingAs(User::factory()->create());
    $bo = taoBo($this);
    $ids = [$this->m->the['das Mehl'], $this->m->the['das Brot'], $this->m->the['backen']];
    $this->postJson("/api/v1/bo-cua-toi/{$bo}/the", ['card_ids' => $ids])->assertOk();

    $r = $this->getJson("/api/v1/bo-cua-toi/{$bo}")->assertOk();
    expect(array_column($r->json('data.cards'), 'id'))->toBe($ids)
        ->and($r->json('data.deck'))->toMatchArray(['slug' => 'bo-'.$bo, 'count' => 3])
        ->and($r->json('data.progress'))->toMatchArray(['due' => 0, 'new' => 3])
        ->and($r->json('meta'))->toMatchArray(['page' => 1, 'per_page' => 20, 'total' => 3, 'pages' => 1]);

    DB::table('cards')->where('id', $this->m->the['das Brot'])->update(['status' => 'archived']);
    expect(array_column($this->getJson("/api/v1/bo-cua-toi/{$bo}")->json('data.cards'), 'id'))->toBe([$ids[0], $ids[2]]);
});
