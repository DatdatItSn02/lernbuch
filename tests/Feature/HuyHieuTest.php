<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\Hoc\HuyHieu;
use App\Support\Hoc\LapLich;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

// G3 tuần 7, mục tự kiểm 4 và 5: huy hiệu (phpunit.xml tắt công tắc; test này tự bật), trang Thành tích, Hôm nay.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao()->taoLuyenTap();
    config(['hoc.huy_hieu' => true]);
    $this->travelTo(lucHoc('2026-12-07 09:00:00'));
    $this->u = User::factory()->create();
});

function soLieu(User $u, array $doi): void
{
    DB::table('user_stats')->updateOrInsert(['user_id' => $u->id], $doi);
}

function maHuyHieu(array $ds): array
{
    return array_column($ds, 'code');
}

it('mỗi loại luật: dưới ngưỡng chưa nhận, đủ ngưỡng thì nhận và được thưởng xu một lần', function () {
    $u = $this->u;
    soLieu($u, ['streak_longest' => 6, 'cards_mastered' => 99, 'cards_seen' => 99]);
    expect(HuyHieu::xet($u))->toBe([]);

    soLieu($u, ['streak_longest' => 7, 'cards_mastered' => 100, 'cards_seen' => 100]);
    DB::table('study_sessions')->insert(['user_id' => $u->id, 'mode' => 'flashcard', 'done_new' => 1, 'started_at' => time()]);
    for ($i = 0; $i < 7; $i++) {
        DB::table('user_daily_stats')->insert(['user_id' => $u->id, 'day_start' => 1_700_000_000 + $i * 86400, 'goal_met' => 1]);
    }
    DB::table('exercise_runs')->insert(['user_id' => $u->id, 'client_uid' => (string) Str::ulid(), 'mode' => 'set', 'grading' => 'instant', 'total' => 100,
        'correct' => 100, 'coins' => 0, 'started_at' => time(), 'finished_at' => time()]);

    $moi = HuyHieu::xet($u);
    expect(maHuyHieu($moi))->toBe(['first_session', 'streak_7', 'mastered_100', 'seen_100', 'goal_7', 'exercises_100'])
        ->and(array_sum(array_column($moi, 'coins')))->toBe(20 + 50 + 100 + 50 + 50 + 50)
        ->and(DB::table('user_stats')->where('user_id', $u->id)->value('coins_balance'))->toBe(320)
        ->and(DB::table('coin_transactions')->where('user_id', $u->id)->where('reason', 'achievement')->count())->toBe(6)
        ->and(HuyHieu::xet($u))->toBe([])
        ->and(DB::table('user_stats')->where('user_id', $u->id)->value('coins_total'))->toBe(320);
});

it('công tắc tắt, khách xem thử, huy hiệu ngưng dùng, luật lạ: không nhận gì, không lỗi', function () {
    soLieu($this->u, ['streak_longest' => 40]);
    DB::table('achievements')->where('code', 'streak_30')->update(['is_active' => 0]);
    DB::table('achievements')->insert(['code' => 'la', 'name_vi' => 'Lạ', 'rule' => '{"type":"bay","value":1}', 'coins_reward' => 9, 'sort' => 99]);
    DB::table('achievements')->insert(['code' => 'hong', 'name_vi' => 'Hỏng', 'rule' => '{"type":"streak"}', 'coins_reward' => 9, 'sort' => 99]);

    config(['hoc.huy_hieu' => false]);
    expect(HuyHieu::xet($this->u))->toBe([]);
    config(['hoc.huy_hieu' => true]);
    expect(maHuyHieu(HuyHieu::xet($this->u)))->toBe(['streak_7']);

    $khach = KhachXemThu::khach();
    soLieu($khach, ['streak_longest' => 40]);
    expect(HuyHieu::xet($khach))->toBe([]);
});

it('chấm thẻ và làm bài tập: kết quả có achievements chỉ khi có huy hiệu mới', function () {
    $this->actingAs($this->u);
    $phien = $this->postJson('/api/v1/hoc/phien')->assertCreated()->json('data');
    $the = $phien['cards'][0]['id'];
    $this->travelTo(lucHoc('2026-12-07 09:05:00'));

    $r = $this->postJson('/api/v1/hoc/luot-cham', ['reviews' => [luot($the, 2, lucHoc('2026-12-07 09:00:30'), $phien['id'])]])->assertOk();
    expect($r->json('data.achievements'))->toBe([['code' => 'first_session', 'coins' => 20]])
        ->and($r->json('data.today.coins'))->toBe(25);
    $r = $this->postJson('/api/v1/hoc/luot-cham', ['reviews' => [luot($phien['cards'][1]['id'], 2, lucHoc('2026-12-07 09:01:00'), $phien['id'])]])->assertOk();
    expect($r->json('data'))->not->toHaveKey('achievements');

    DB::table('exercise_runs')->insert(['user_id' => $this->u->id, 'client_uid' => (string) Str::ulid(), 'mode' => 'set', 'grading' => 'instant', 'total' => 99,
        'correct' => 99, 'coins' => 0, 'started_at' => time(), 'finished_at' => time()]);
    $xong = (int) now()->getTimestampMs();
    $bai = fn () => $this->postJson('/api/v1/bai-tap/ket-qua', ['uid' => (string) Str::ulid(), 'mode' => 'set', 'grading' => 'instant', 'set' => 'bt-LB3',
        'started_at_ms' => $xong - 60_000, 'finished_at_ms' => $xong, 'items' => [['id' => $this->m->cau['lb3:1'], 'answer' => 'Der']]])->assertOk()->json('data');
    expect($bai()['achievements'])->toBe([['code' => 'exercises_100', 'coins' => 50]])
        ->and($bai())->not->toHaveKey('achievements');
});

it('trang Thành tích: xu, chuỗi, mọi huy hiệu kèm tiến độ (không vượt ngưỡng), 10 dòng sổ xu mới nhất; Hôm nay có badges_today', function () {
    $this->actingAs($this->u);
    $h = $this->getJson('/api/v1/hom-nay')->json('data');
    expect($h)->not->toHaveKey('badges_today')->not->toHaveKey('freezes');

    soLieu($this->u, ['cards_seen' => 140, 'streak_longest' => 3, 'freezes_available' => 1, 'coins_balance' => 10, 'coins_total' => 10]);
    for ($i = 1; $i <= 12; $i++) {
        DB::table('coin_transactions')->insert(['user_id' => $this->u->id, 'amount' => $i, 'reason' => 'study', 'balance_after' => $i, 'created_at' => 1_700_000_000 + $i]);
    }
    $khac = User::factory()->create();
    DB::table('coin_transactions')->insert(['user_id' => $khac->id, 'amount' => 999, 'reason' => 'study', 'balance_after' => 999, 'created_at' => 1_800_000_000]);

    $d = $this->getJson('/api/v1/thanh-tich')->assertOk()->json('data');
    $theoMa = collect($d['badges'])->keyBy('code');
    expect($d['coins'])->toBe(['balance' => 60, 'total' => 60])   // seen_100 vừa nhận: +50
        ->and($d['streak'])->toBe(['current' => 0, 'longest' => 3, 'freezes' => 1, 'freeze_max' => 2, 'freeze_price' => 300])
        ->and($d['badges'])->toHaveCount(10)
        ->and($theoMa['seen_100'])->toMatchArray(['have' => 100, 'need' => 100, 'coins' => 50, 'icon' => 'seed', 'name' => 'Trăm bước đầu'])
        ->and($theoMa['seen_100']['earned_at'])->toBeInt()
        ->and($theoMa['seen_500'])->toMatchArray(['have' => 140, 'need' => 500, 'earned_at' => null])
        ->and($theoMa['streak_7'])->toMatchArray(['have' => 3, 'need' => 7])
        ->and($d['coin_log'])->toHaveCount(10)
        ->and($d['coin_log'][0])->toBe(['amount' => 50, 'reason' => 'achievement', 'at' => now()->getTimestamp()])
        ->and(collect($d['coin_log'])->pluck('amount')->contains(999))->toBeFalse();

    $h = $this->getJson('/api/v1/hom-nay')->json('data');
    expect($h['badges_today'])->toBe(['seen_100'])->and($h['freezes'])->toBe(1);
});

it('Hôm nay: ngày đóng băng trong dải 14 ngày có frozen; ngày khác không có khoá này', function () {
    $this->actingAs($this->u);
    $homQua = LapLich::dauNgay(lucHoc('2026-12-06 12:00:00')->getTimestamp(), MUI_GIO_HOC);
    DB::table('user_daily_stats')->insert(['user_id' => $this->u->id, 'day_start' => $homQua, 'streak_frozen' => 1]);

    $ngay = collect($this->getJson('/api/v1/hom-nay')->json('data.days'));
    expect($ngay->where('frozen', true)->pluck('date')->all())->toBe(['2026-12-06'])
        ->and($ngay->filter(fn ($d) => array_key_exists('frozen', $d))->count())->toBe(1);
});

// Giao diện L, đợt 10 (docs/viec-giao-dien-l-dot-10.md 1.2): tên huy hiệu theo leo núi; migration đổi được cả hai chiều
it('migration đổi tên huy hiệu sang leo núi, không còn chữ trồng cây; down trả tên cũ', function () {
    $mig = require database_path('migrations/2027_06_15_000001_ten_huy_hieu_leo_nui.php');
    $ten = fn () => DB::table('achievements')->pluck('name_vi', 'code')->all();

    $mig->down();
    expect($ten()['first_session'])->toBe('Gieo hạt')
        ->and(DB::table('achievements')->where('code', 'mastered_100')->value('description_vi'))->toBe('100 thẻ đạt mức Thành thạo');

    $mig->up();
    $moi = $ten();
    expect($moi['first_session'])->toBe('Bước đầu tiên')
        ->and($moi['streak_7'])->toBe('Một tuần trên đường')
        ->and($moi['mastered_100'])->toBe('Trăm từ lên đỉnh')
        ->and(DB::table('achievements')->where('code', 'mastered_100')->value('description_vi'))->toBe('100 thẻ lên tới Đỉnh núi');

    foreach ($moi as $ma => $t) {
        expect(mb_strtolower((string) $t))->not->toMatch('/hạt|cây|vườn|tưới|mầm|gặt|luống/u', (string) $ma);
    }
});

