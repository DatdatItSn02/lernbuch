<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\Hoc\PhienHoc;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G3 tuần 5, mục tự kiểm 3: tạm ngưng một thẻ. Thẻ ngưng không đến hạn, không là từ mới, không vào phiên, Hôm nay, chủ đề,
// Điền câu; gói tải về có cờ suspended. Học lại: thẻ chưa học lại là từ mới, thẻ đã học giữ mức và hạn ôn.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao();
    $this->travelTo(lucHoc('2026-12-07 09:30:00'));
    $this->actingAs($this->u = User::factory()->create());
});

function daHocThe(int $user, int $the, int $box = 2, string $han = '2026-12-07 00:00:00'): void
{
    DB::table('card_progress')->insert(['user_id' => $user, 'card_id' => $the, 'box' => $box, 'due_at' => lucHoc($han)->getTimestamp(),
        'reps' => 3, 'lapses' => 0, 'last_rating' => 2, 'first_seen_at' => lucHoc('2026-12-01 09:00:00')->getTimestamp(), 'last_seen_at' => lucHoc('2026-12-04 09:00:00')->getTimestamp()]);
}

it('ngưng thẻ đã học: không đến hạn, không trong phiên, không tính ở Hôm nay; học lại thì giữ mức và hạn', function () {
    $zahl = $this->m->the['die Zahl'];
    $eins = $this->m->the['eins'];
    daHocThe($this->u->id, $zahl);
    daHocThe($this->u->id, $eins);

    expect($this->getJson('/api/v1/hom-nay')->json('data.due'))->toBe(2);
    $this->putJson("/api/v1/the/{$zahl}/tam-ngung", ['suspended' => true])->assertOk()->assertExactJson(['data' => ['suspended' => true]]);

    $h = $this->getJson('/api/v1/hom-nay')->assertOk()->json('data');
    expect($h['due'])->toBe(1)->and($h['suspended'])->toBe(1)->and($h['levels'][2])->toBe(1)
        ->and(collect($this->postJson('/api/v1/hoc/phien', ['review_only' => true])->assertCreated()->json('data.cards'))->pluck('id')->all())->toBe([$eins])
        ->and($this->getJson("/api/v1/the/{$zahl}")->json('data.suspended'))->toBeTrue()
        ->and($this->getJson("/api/v1/the/{$eins}")->json('data.suspended'))->toBeFalse();

    $this->putJson("/api/v1/the/{$zahl}/tam-ngung", ['suspended' => false])->assertOk()->assertExactJson(['data' => ['suspended' => false]]);
    $p = DB::table('card_progress')->where('user_id', $this->u->id)->where('card_id', $zahl)->first();
    expect($p->box)->toBe(2)->and(gioHoc($p->due_at))->toBe('2026-12-07 00:00:00')->and($p->suspended_at)->toBeNull()
        ->and($this->getJson('/api/v1/hom-nay')->json('data.due'))->toBe(2);
});

it('ngưng thẻ chưa học: không là từ mới; học lại thì dòng bị xoá và thẻ lại là từ mới', function () {
    $zahl = $this->m->the['die Zahl'];
    $moi = fn () => collect($this->postJson('/api/v1/hoc/phien')->assertCreated()->json('data.cards'))->pluck('id')->all();
    expect($moi())->toContain($zahl);

    $this->putJson("/api/v1/the/{$zahl}/tam-ngung", ['suspended' => true])->assertOk();
    expect($moi())->not->toContain($zahl)
        ->and(DB::table('card_progress')->where('user_id', $this->u->id)->where('card_id', $zahl)->first(['box', 'reps']))->toEqual((object) ['box' => 0, 'reps' => 0])
        ->and(PhienHoc::chuaHoc($this->u)->where('cards.id', $zahl)->exists())->toBeFalse();

    // Ngưng lần hai không đổi giờ ngưng
    $luc = DB::table('card_progress')->where('user_id', $this->u->id)->where('card_id', $zahl)->value('suspended_at');
    $this->travel(5)->minutes();
    $this->putJson("/api/v1/the/{$zahl}/tam-ngung", ['suspended' => true])->assertOk();
    expect(DB::table('card_progress')->where('user_id', $this->u->id)->where('card_id', $zahl)->value('suspended_at'))->toBe($luc);

    $this->putJson("/api/v1/the/{$zahl}/tam-ngung", ['suspended' => false])->assertOk();
    expect(DB::table('card_progress')->where('user_id', $this->u->id)->where('card_id', $zahl)->exists())->toBeFalse()
        ->and(PhienHoc::chuaHoc($this->u)->where('cards.id', $zahl)->exists())->toBeTrue();
});

it('gói tải về có cờ suspended; Điền câu không lấy thẻ ngưng; người khác không bị ảnh hưởng', function () {
    $zahl = $this->m->the['die Zahl'];
    $this->putJson("/api/v1/the/{$zahl}/tam-ngung", ['suspended' => true])->assertOk();

    $goi = collect($this->getJson('/api/v1/hoc/tai/so-dem-tu-vung')->assertOk()->json('data.cards'))->keyBy('id');
    expect($goi[$zahl]['suspended'])->toBeTrue()
        ->and($goi->except([$zahl])->every(fn ($c) => ! array_key_exists('suspended', $c)))->toBeTrue();

    $cloze = DB::table('cards')->whereNotNull('cloze')->where('cloze', '<>', '')->where('status', 'published')->value('id');
    if ($cloze !== null) {
        $this->putJson("/api/v1/the/{$cloze}/tam-ngung", ['suspended' => true])->assertOk();
        $ids = collect($this->getJson('/api/v1/bai-tap/dien-cau?n=60')->assertOk()->json('data'))->pluck('id')->all();
        expect($ids)->not->toContain($cloze);
    }

    $this->actingAs(User::factory()->create());
    expect(collect($this->postJson('/api/v1/hoc/phien')->assertCreated()->json('data.cards'))->pluck('id')->all())->toContain($zahl)
        ->and($this->getJson("/api/v1/the/{$zahl}")->json('data.suspended'))->toBeFalse();
});

it('lượt chấm tới trễ của thẻ đang ngưng vẫn ghi nhưng không gỡ tạm ngưng', function () {
    $zahl = $this->m->the['die Zahl'];
    daHocThe($this->u->id, $zahl);
    $this->putJson("/api/v1/the/{$zahl}/tam-ngung", ['suspended' => true])->assertOk();

    $this->postJson('/api/v1/hoc/luot-cham', ['reviews' => [luot($zahl, 2, lucHoc('2026-12-07 09:00:00'))]])->assertOk();
    $p = DB::table('card_progress')->where('user_id', $this->u->id)->where('card_id', $zahl)->first();
    expect($p->reps)->toBe(4)->and($p->suspended_at)->not->toBeNull();
});

it('lỗi: thẻ không xem được 404, thiếu hoặc sai suspended 422, khách xem thử 403', function () {
    $nhap = DB::table('cards')->where('status', 'draft')->value('id');
    $this->putJson("/api/v1/the/{$nhap}/tam-ngung", ['suspended' => true])->assertNotFound();
    $this->putJson('/api/v1/the/99999999/tam-ngung', ['suspended' => true])->assertNotFound();
    $this->putJson("/api/v1/the/{$this->m->the['eins']}/tam-ngung", [])->assertStatus(422)->assertJsonValidationErrors('suspended');
    $this->putJson("/api/v1/the/{$this->m->the['eins']}/tam-ngung", ['suspended' => 'x'])->assertStatus(422);

    $this->actingAs($k = KhachXemThu::khach());
    $this->putJson("/api/v1/the/{$this->m->the['eins']}/tam-ngung", ['suspended' => true])->assertForbidden()->assertJsonPath('code', 'khach_khong_gui');
    expect(DB::table('card_progress')->where('user_id', $k->id)->exists())->toBeFalse();
});
