<?php

use App\Models\User;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// Giao diện L, đợt 5c: GET /api/v1/tien-do và /tien-do/chang/{muc} (trang Tiến độ theo chặng leo núi).

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao();
    $this->travelTo(lucHoc('2026-11-27 09:00:00'));
    $this->u = User::factory()->create(['timezone' => MUI_GIO_HOC]);
});

function tienDo(int $user, int $the, int $box, int $hanSau): void
{
    DB::table('card_progress')->insert(['user_id' => $user, 'card_id' => $the, 'box' => $box, 'due_at' => now()->getTimestamp() + $hanSau, 'reps' => 1,
        'last_rating' => 2, 'first_seen_at' => now()->getTimestamp() - 86400, 'last_seen_at' => now()->getTimestamp() - 3600]);
}

function nhatKy(int $user, int $the, int $truoc, int $sau, int $luc): void
{
    DB::table('review_logs')->insert(['user_id' => $user, 'card_id' => $the, 'mode' => 'flashcard', 'rating' => 2, 'box_before' => $truoc, 'box_after' => $sau, 'reviewed_at' => $luc]);
}

it('chưa đăng nhập 401; mức ngoài 0–5 hay mức chữ: 404', function () {
    $this->getJson('/api/v1/tien-do')->assertUnauthorized();
    $this->getJson('/api/v1/tien-do/chang/2')->assertUnauthorized();
    $this->actingAs($this->u)->getJson('/api/v1/tien-do/chang/6')->assertNotFound();
    $this->actingAs($this->u)->getJson('/api/v1/tien-do/chang/hai')->assertNotFound();
});

it('total của mỗi mức bằng levels của /hom-nay; cards không quá 12; mức ≥ 1 xếp theo hạn gần nhất; due đúng', function () {
    $ids = array_values($this->m->the);
    sort($ids);
    // 2 thẻ ở mức 2 (một quá hạn), phần còn lại ở mức 5 với hạn giảm dần
    tienDo($this->u->id, $ids[0], 2, -3600);
    tienDo($this->u->id, $ids[1], 2, 5 * 86400);
    foreach (array_slice($ids, 2) as $i => $id) {
        tienDo($this->u->id, $id, 5, (100 - $i) * 86400);
    }

    $this->actingAs($this->u);
    $levels = $this->getJson('/api/v1/hom-nay')->json('data.levels');
    foreach ([0, 2, 5] as $muc) {
        $d = $this->getJson("/api/v1/tien-do/chang/{$muc}")->assertOk()->json('data');
        expect($d['level'])->toBe($muc)->and($d['total'])->toBe($levels[$muc])->and(count($d['cards']))->toBe(min(12, $levels[$muc]));
    }

    $hai = $this->getJson('/api/v1/tien-do/chang/2')->json('data');
    expect($hai['due'])->toBe(1)->and(array_column($hai['cards'], 'id'))->toBe([$ids[0], $ids[1]]);
    $nam = $this->getJson('/api/v1/tien-do/chang/5')->json('data');
    expect($nam['cards'][0]['id'])->toBe(end($ids));
});

it('thẻ tạm ngưng và thẻ ở chủ đề khoá theo gói không có trong cards', function () {
    $b = $this->m->the['das Brötchen'];
    $brot = $this->m->the['das Brot'];
    tienDo($this->u->id, $b, 3, 86400);
    tienDo($this->u->id, $brot, 3, 86400);
    DB::table('card_progress')->where('user_id', $this->u->id)->where('card_id', $brot)->update(['suspended_at' => now()->getTimestamp()]);

    $d = $this->actingAs($this->u)->getJson('/api/v1/tien-do/chang/3')->json('data');
    expect(array_column($d['cards'], 'id'))->toBe([$b])->and($d['total'])->toBe(1);

    $free = nguoiFree();
    tienDo($free->id, $b, 3, 86400);
    $d = $this->actingAs($free)->getJson('/api/v1/tien-do/chang/3')->json('data');
    expect($d['cards'])->toBe([]);
});

it('moved_up_today: đếm thẻ khác nhau lên mức trong hôm nay; xuống mức, hôm qua, người khác thì không', function () {
    $a = $this->m->the['das Brötchen'];
    $b = $this->m->the['das Brot'];
    $c = $this->m->the['das Mehl'];
    $khac = User::factory()->create();
    // "Hôm nay" theo now() (đã travelTo), không theo time()
    nhatKy($this->u->id, $a, 1, 2, now()->getTimestamp() - 600);
    nhatKy($this->u->id, $a, 2, 3, now()->getTimestamp() - 60);
    nhatKy($this->u->id, $b, 3, 1, now()->getTimestamp() - 60);
    nhatKy($this->u->id, $c, 1, 2, now()->getTimestamp() - 86400);
    nhatKy($khac->id, $b, 1, 2, now()->getTimestamp() - 60);

    $this->actingAs($this->u)->getJson('/api/v1/tien-do')->assertOk()->assertExactJson(['data' => ['moved_up_today' => 1]]);
});
