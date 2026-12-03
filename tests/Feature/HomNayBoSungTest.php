<?php

use App\Models\User;
use App\Models\UserSetting;
use App\Support\Hoc\LapLich;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G3 tuần 5, mục tự kiểm 5: Hôm nay biết ngày nghỉ, giới hạn ôn, câu sai, thẻ tạm ngưng, tiến độ tới cấp muốn đạt;
// phiên chỉ lấy số thẻ ôn còn lại. Người chưa đổi cài đặt: các khoá cũ y như trước.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao();
    $this->travelTo(lucHoc('2026-12-07 09:30:00'));   // thứ Hai ở Việt Nam
    $this->actingAs($this->u = User::factory()->create());
});

function theDenHan(int $user, int $the, int $box = 2): void
{
    DB::table('card_progress')->insert(['user_id' => $user, 'card_id' => $the, 'box' => $box, 'due_at' => lucHoc('2026-12-06 00:00:00')->getTimestamp(),
        'reps' => 2, 'lapses' => 0, 'last_rating' => 2, 'first_seen_at' => lucHoc('2026-12-01 09:00:00')->getTimestamp(), 'last_seen_at' => lucHoc('2026-12-03 09:00:00')->getTimestamp()]);
}

it('người chưa đổi gì: khoá mới ở giá trị trung tính, dải 14 ngày không có khoá rest', function () {
    $h = $this->getJson('/api/v1/hom-nay')->assertOk()->json('data');

    expect($h)->toMatchArray(['rest_day' => false, 'review_limit' => 0, 'review_left' => null, 'suspended' => 0, 'mistakes' => 0, 'target' => null])
        ->and(collect($h['days'])->every(fn ($d) => array_keys($d) === ['date', 'count', 'kind']))->toBeTrue();
});

it('ngày nghỉ theo múi giờ người học: cùng một lúc, Hà Nội đã sang thứ Hai, New York còn Chủ nhật', function () {
    UserSetting::luu($this->u, ['study_days' => [1, 2, 3, 4, 5, 6]]);   // nghỉ Chủ nhật
    expect($this->getJson('/api/v1/hom-nay')->json('data.rest_day'))->toBeFalse();

    $this->u->forceFill(['timezone' => 'America/New_York'])->save();
    $h = $this->getJson('/api/v1/hom-nay')->json('data');
    expect($h['rest_day'])->toBeTrue()
        ->and(collect($h['days'])->firstWhere('kind', 'today'))->toMatchArray(['date' => '2026-12-06', 'rest' => true])
        ->and(collect($h['days'])->where('rest', true)->pluck('date')->all())->toBe(['2026-11-29', '2026-12-06']);
});

it('giới hạn ôn: review_left giảm theo lượt ôn, từ mới không tính; phiên chỉ lấy số còn lại, hết thì chỉ còn từ mới', function () {
    $ds = array_values($this->m->the);
    foreach (array_slice($ds, 0, 4) as $id) {
        theDenHan($this->u->id, $id);
    }
    UserSetting::luu($this->u, ['review_limit' => 50]);
    DB::table('user_daily_stats')->insert(['user_id' => $this->u->id, 'day_start' => LapLich::dauNgay(now()->getTimestamp(), MUI_GIO_HOC),
        'reviews' => 48, 'new_cards' => 30, 'correct' => 0, 'coins' => 0, 'study_seconds' => 0, 'goal_met' => 1]);

    $h = $this->getJson('/api/v1/hom-nay')->json('data');
    expect($h['due'])->toBe(4)->and($h['review_limit'])->toBe(50)->and($h['review_left'])->toBe(2);

    $phien = collect($this->postJson('/api/v1/hoc/phien')->assertCreated()->json('data.cards'));
    expect($phien->where('box', '>', 0)->count())->toBe(2)
        ->and($this->getJson('/api/v1/hoc/con-lai')->json('data.review'))->toBe(2);

    DB::table('user_daily_stats')->where('user_id', $this->u->id)->update(['reviews' => 60]);
    expect($this->getJson('/api/v1/hom-nay')->json('data.review_left'))->toBe(0);
    $phien = collect($this->postJson('/api/v1/hoc/phien')->assertCreated()->json('data.cards'));
    expect($phien->where('box', '>', 0)->count())->toBe(0)->and($phien->where('box', 0)->count())->toBeGreaterThan(0);
    $this->postJson('/api/v1/hoc/phien', ['review_only' => true])->assertCreated()->assertJsonPath('data.cards', []);
});

it('tiến độ tới cấp muốn đạt: thẻ hệ thống cấp 1 tới cấp đó, đã học trừ thẻ tạm ngưng', function () {
    $this->putJson('/api/v1/toi/ho-so', ['target_level' => 1])->assertOk();
    $tong = DB::table('cards')->where('lang', 'de')->where('status', 'published')->whereNull('deleted_at')->whereNull('owner_user_id')->whereBetween('level', [1, 1])->count();
    $a1 = DB::table('cards')->where('status', 'published')->whereNull('owner_user_id')->where('level', 1)->orderBy('id')->limit(2)->pluck('id')->all();
    theDenHan($this->u->id, $a1[0]);
    theDenHan($this->u->id, $a1[1]);
    $this->putJson("/api/v1/the/{$a1[1]}/tam-ngung", ['suspended' => true])->assertOk();

    expect($tong)->toBeGreaterThan(1)
        ->and($this->getJson('/api/v1/hom-nay')->json('data.target'))->toBe(['level' => 1, 'learned' => 1, 'total' => $tong]);
});

it('câu sai và thẻ tạm ngưng hiện số ở Hôm nay', function () {
    $m = $this->m->taoLuyenTap();
    DB::table('user_exercise_stats')->insert(['user_id' => $this->u->id, 'exercise_id' => $m->cau['lb3:1'], 'correct_count' => 0, 'wrong_count' => 1,
        'correct_streak' => 0, 'last_correct' => 0, 'last_answer' => 'Die', 'last_at' => now()->getTimestamp()]);
    $this->putJson("/api/v1/the/{$this->m->the['eins']}/tam-ngung", ['suspended' => true])->assertOk();

    expect($this->getJson('/api/v1/hom-nay')->json('data'))->toMatchArray(['mistakes' => 1, 'suspended' => 1]);
});
