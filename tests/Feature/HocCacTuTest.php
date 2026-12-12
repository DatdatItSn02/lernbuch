<?php

use App\Models\User;
use App\Support\Hoc\PhienHoc;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// Giao diện L, đợt 4: POST /hoc/phien với cards (nút "Học N từ này" của ảnh mỗi ngày).

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao();
    $this->travelTo(lucHoc('2026-11-27 09:00:00'));
});

it('hai thẻ, một đã học (chưa tới hạn) một chưa: 1 ôn 1 mới, giữ thứ tự, phiên không có chủ đề, chủ đề đang học không đổi', function () {
    $this->actingAs($u = User::factory()->create());
    $hoc = $this->m->the['das Brötchen'];
    $moi = $this->m->the['das Mehl'];
    DB::table('card_progress')->insert(['user_id' => $u->id, 'card_id' => $hoc, 'box' => 3, 'due_at' => time() + 5 * 86400, 'reps' => 2,
        'last_rating' => 3, 'first_seen_at' => time() - 3 * 86400, 'last_seen_at' => time() - 86400]);
    $truoc = PhienHoc::chuDeDangHoc($u)?->slug;

    $p = $this->postJson('/api/v1/hoc/phien', ['cards' => [$moi, $hoc]])->assertCreated()->json('data');

    expect($p['counts'])->toBe(['review' => 1, 'new' => 1])
        ->and(array_column($p['cards'], 'id'))->toEqualCanonicalizing([$moi, $hoc])
        ->and($p['topic'])->toBeNull()
        ->and(DB::table('study_sessions')->where('id', $p['id'])->value('topic_id'))->toBeNull()
        ->and(PhienHoc::chuDeDangHoc($u)?->slug)->toBe($truoc);

    // Chấm một thẻ của phiên như phiên thường
    $this->postJson('/api/v1/hoc/luot-cham', ['reviews' => [luot($moi, 3, lucHoc('2026-11-27 09:00:05'), $p['id'])]])->assertOk();
    expect(DB::table('card_progress')->where('user_id', $u->id)->where('card_id', $moi)->exists())->toBeTrue();
});

it('thẻ nháp, thẻ riêng của người khác, mã không có: bị bỏ, không lỗi', function () {
    $this->actingAs(User::factory()->create());
    $nhap = $this->m->the['das Mehl'];
    DB::table('cards')->where('id', $nhap)->update(['status' => 'draft']);
    $m = new NoiDungThuSeeder;
    $m->chuDe = $this->m->chuDe;
    $m->the = $this->m->the;
    $m->themThe('t-banh.v', 'der Hefezopf', 'noun', 'die Hefezöpfe', 2, 2, 2, ['vi' => 'bánh mì bện'], [], 'der', chu: User::factory()->create()->id);
    $rieng = theMau('der Hefezopf');

    $p = $this->postJson('/api/v1/hoc/phien', ['cards' => [$nhap, $rieng, 999999]])->assertCreated()->json('data');
    expect($p['cards'])->toBe([])->and($p['counts'])->toBe(['review' => 0, 'new' => 0]);

    $p = $this->postJson('/api/v1/hoc/phien', ['cards' => [$nhap, $this->m->the['das Brötchen']]])->assertCreated()->json('data');
    expect(array_column($p['cards'], 'front'))->toBe(['das Brötchen']);
});

it('13 mã, mã trùng, đi cùng chủ đề hay chỉ ôn: 422; 12 mã được (đợt 5c)', function () {
    $this->actingAs(User::factory()->create());
    $b = $this->m->the['das Brötchen'];
    $this->postJson('/api/v1/hoc/phien', ['cards' => range(1, 13)])->assertUnprocessable();
    $this->postJson('/api/v1/hoc/phien', ['cards' => range(1, 12)])->assertCreated();
    $this->postJson('/api/v1/hoc/phien', ['cards' => [$b, $b]])->assertUnprocessable();
    $this->postJson('/api/v1/hoc/phien', ['cards' => []])->assertUnprocessable();
    $this->postJson('/api/v1/hoc/phien', ['cards' => [$b], 'topic' => 'banh-mi-tu-vung'])->assertUnprocessable();
    $this->postJson('/api/v1/hoc/phien', ['cards' => [$b], 'review_only' => true])->assertUnprocessable();
    $this->postJson('/api/v1/hoc/phien', ['cards' => ['x']])->assertUnprocessable();
});

it('theo gói: chế độ ngoài gói 403 can_goi; thẻ ở chủ đề khoá bị bỏ', function () {
    $this->actingAs(nguoiFree());
    $b = $this->m->the['das Brötchen'];
    $this->postJson('/api/v1/hoc/phien', ['cards' => [$b], 'mode' => 'listening'])->assertForbidden()->assertJson(['code' => 'can_goi', 'kind' => 'mode']);

    // Chủ đề mẫu mặc định là Premium: người Free không học được thẻ ở đó
    expect($this->postJson('/api/v1/hoc/phien', ['cards' => [$b]])->assertCreated()->json('data.cards'))->toBe([]);

    $chuDe = DB::table('cards')->where('id', $b)->value('topic_id');
    DB::table('topics')->where('id', $chuDe)->update(['access_tier' => 1]);
    expect(array_column($this->postJson('/api/v1/hoc/phien', ['cards' => [$b]])->assertCreated()->json('data.cards'), 'id'))->toBe([$b]);
});
