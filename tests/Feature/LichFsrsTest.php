<?php

use App\Models\User;
use App\Support\Hoc\Fsrs;
use App\Support\Hoc\LapLich;
use App\Support\Hoc\LichOn;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G3 tuần 4, mục tự kiểm 3 đến 6 và 8: công tắc lịch ôn. Tắt: như trước tuần 4 (không có khoá fsrs, S, D là NULL).
// Bật: lượt từ mốc bật trở đi tính bằng FSRS-6; thẻ mức cũ tự đổi ở lượt đầu; lượt tới trễ vắt qua mốc bật vẫn ra một kết quả.
// Số mong đợi lấy từ tests/chung/fsrs.json (bản tham chiếu Python) hoặc tính bằng Fsrs::cham (đã kiểm ở FsrsTest).

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao();
    $this->travelTo(lucHoc('2026-12-07 09:30:00'));
    $this->actingAs($this->u = User::factory()->create());
});

function batFsrs(string $gio = '2026-12-07 00:00:00'): int
{
    return LichOn::bat(lucHoc($gio)->getTimestamp(), null);
}

function tienDoThe(int $user, int $the): stdClass
{
    return DB::table('card_progress')->where('user_id', $user)->where('card_id', $the)->first();
}

/** Thẻ đã học theo 6 mức (dữ liệu trước tuần 4): S, D NULL. */
function theMucCu(int $user, int $the, int $box, int $lapses, string $gioCuoi): void
{
    $cuoi = lucHoc($gioCuoi)->getTimestamp();
    DB::table('card_progress')->insert(['user_id' => $user, 'card_id' => $the, 'box' => $box, 'due_at' => $cuoi + 86400 * LapLich::NGAY_THEO_MUC[$box],
        'reps' => $box + $lapses, 'lapses' => $lapses, 'last_rating' => 2, 'first_seen_at' => $cuoi - 86400 * 30, 'last_seen_at' => $cuoi]);
}

it('tắt (mặc định): lượt chấm tính theo 6 mức, S và D là NULL, API không có khoá fsrs', function () {
    expect(LichOn::fsrsTu())->toBeNull();
    $zahl = $this->m->the['die Zahl'];

    $r = $this->postJson('/api/v1/hoc/luot-cham', ['reviews' => [luot($zahl, 2, lucHoc('2026-12-07 09:00:00'))]])->assertOk();
    $p = tienDoThe($this->u->id, $zahl);

    expect($p->box)->toBe(2)->and($p->stability)->toBeNull()->and($p->difficulty)->toBeNull()
        ->and(gioHoc($p->due_at))->toBe(gioHoc(LapLich::cham(0, 2, lucHoc('2026-12-07 09:00:00')->getTimestamp(), MUI_GIO_HOC)['han']))
        ->and($r->json('data.cards.0'))->toBe(['id' => $zahl, 'box' => 2, 'due_at' => $p->due_at]);

    $phien = $this->postJson('/api/v1/hoc/phien')->assertCreated()->json('data.cards');
    expect(collect($phien)->every(fn ($c) => ! array_key_exists('fsrs', $c)))->toBeTrue();
    $goi = $this->getJson('/api/v1/hoc/tai/so-dem-tu-vung')->assertOk()->json('data.cards');
    expect(collect($goi)->every(fn ($c) => ! array_key_exists('fsrs', $c)))->toBeTrue();
});

it('bật: thẻ mới chấm Tốt, Dễ, Quên ra đúng S, D, mức, hạn ôn; Quên rồi ôn lại cùng ngày; kết quả lô có fsrs', function () {
    $tu = batFsrs();
    $zahl = $this->m->the['die Zahl'];
    $eins = $this->m->the['eins'];
    $zwei = $this->m->the['zwei'];

    $r = $this->postJson('/api/v1/hoc/luot-cham', ['reviews' => [
        luot($zahl, 2, lucHoc('2026-12-07 09:00:00')),
        luot($eins, 3, lucHoc('2026-12-07 09:00:05')),
        luot($zwei, 0, lucHoc('2026-12-07 09:00:10')),
    ]])->assertOk();

    $a = tienDoThe($this->u->id, $zahl);
    $b = tienDoThe($this->u->id, $eins);
    $c = tienDoThe($this->u->id, $zwei);
    expect([$a->box, round((float) $a->stability, 2), round((float) $a->difficulty, 2), gioHoc($a->due_at)])->toBe([2, 2.31, 2.12, '2026-12-09 00:00:00'])
        ->and([$b->box, round((float) $b->stability, 2), round((float) $b->difficulty, 2), gioHoc($b->due_at)])->toBe([3, 8.3, 1.0, '2026-12-15 00:00:00'])
        ->and([$c->box, round((float) $c->stability, 2), round((float) $c->difficulty, 2), gioHoc($c->due_at), $c->lapses])->toBe([1, 0.21, 6.41, '2026-12-07 09:10:10', 0])
        ->and(collect($r->json('data.cards'))->keyBy('id')[$zahl])->toEqual(['id' => $zahl, 'box' => 2, 'due_at' => $a->due_at,
            'fsrs' => ['s' => 2.31, 'd' => 2.12, 'last' => lucHoc('2026-12-07 09:00:00')->getTimestamp()]]);

    // Ôn lại thẻ vừa quên 10 phút sau (cùng ngày): công thức trong ngày, như dòng thời gian của bảng chung
    $this->travelTo(lucHoc('2026-12-07 09:20:00'));
    $this->postJson('/api/v1/hoc/luot-cham', ['reviews' => [luot($zwei, 2, lucHoc('2026-12-07 09:10:10'))]])->assertOk();
    $c = tienDoThe($this->u->id, $zwei);
    expect([$c->box, round((float) $c->stability, 2), round((float) $c->difficulty, 2), gioHoc($c->due_at), $c->reps])->toBe([1, 0.24, 6.4, '2026-12-08 00:00:00', 2])
        ->and($tu)->toBe(LichOn::fsrsTu());

    // Mức luôn suy từ S
    foreach (DB::table('card_progress')->where('user_id', $this->u->id)->get() as $p) {
        expect($p->box)->toBe(Fsrs::muc(round((float) $p->stability, 2)));
    }
});

it('bật: thẻ mức cũ (S NULL) tự đổi ở lượt đầu; quên thì cộng lapses; API gửi giá trị đổi từ mức', function () {
    batFsrs();
    $zahl = $this->m->the['die Zahl'];
    $eins = $this->m->the['eins'];
    theMucCu($this->u->id, $zahl, 3, 1, '2026-11-30 09:00:00');
    theMucCu($this->u->id, $eins, 5, 0, '2026-11-07 09:00:00');

    $this->travelTo(lucHoc('2026-12-07 08:00:00'));
    $goi = collect($this->getJson('/api/v1/hoc/tai/so-dem-tu-vung')->assertOk()->json('data.cards'))->keyBy('id');
    expect($goi[$zahl]['fsrs'])->toEqual(['s' => 7.0, 'd' => 7.4, 'last' => lucHoc('2026-11-30 09:00:00')->getTimestamp()])
        ->and($goi[$this->m->the['zwei']]['fsrs'])->toBe(['s' => null, 'd' => null, 'last' => null]);

    $this->travelTo(lucHoc('2026-12-07 09:30:00'));
    $this->postJson('/api/v1/hoc/luot-cham', ['reviews' => [luot($zahl, 2, lucHoc('2026-12-07 09:00:00')), luot($eins, 0, lucHoc('2026-12-07 09:00:05'))]])->assertOk();

    // "chuyển từ mức 3 đã quên 1 lần": S 16,82, D 7,39, 17 ngày, mức 4; "chuyển từ mức 5, chấm Quên": S 2,45, mức 2, một lần quên
    $a = tienDoThe($this->u->id, $zahl);
    $b = tienDoThe($this->u->id, $eins);
    expect([$a->box, round((float) $a->stability, 2), round((float) $a->difficulty, 2), gioHoc($a->due_at), $a->lapses])->toBe([4, 16.82, 7.39, '2026-12-24 00:00:00', 1])
        ->and([$b->box, round((float) $b->stability, 2), round((float) $b->difficulty, 2), gioHoc($b->due_at), $b->lapses])->toBe([2, 2.45, 7.4, '2026-12-07 09:10:05', 1])
        ->and(DB::table('review_logs')->where('card_id', $zahl)->first(['box_before', 'box_after']))->toEqual((object) ['box_before' => 3, 'box_after' => 4]);
});

it('lượt tới trễ vắt qua mốc bật: lô tới theo thứ tự nào cũng ra một kết quả, bằng tính lần lượt (6 mức rồi FSRS)', function () {
    $tu = batFsrs();
    $zahl = $this->m->the['die Zahl'];
    $truoc = luot($zahl, 2, lucHoc('2026-12-05 09:00:00'), uid: '01KC0000000000000000000AAA');
    $sau = luot($zahl, 2, lucHoc('2026-12-07 09:00:00'), uid: '01KC0000000000000000000AAB');
    $chay = function (array ...$cacLo): array {
        $this->actingAs($u = User::factory()->create());
        foreach ($cacLo as $lo) {
            $this->postJson('/api/v1/hoc/luot-cham', ['reviews' => $lo])->assertOk();
        }

        return [
            (array) DB::table('card_progress')->where('user_id', $u->id)->first(['box', 'due_at', 'reps', 'lapses', 'stability', 'difficulty', 'last_seen_at']),
            DB::table('review_logs')->where('user_id', $u->id)->orderBy('reviewed_at')->get(['box_before', 'box_after'])->map(fn ($x) => (array) $x)->all(),
        ];
    };

    $dungThuTu = $chay([$truoc], [$sau]);
    $nguoc = $chay([$sau], [$truoc]);

    $luc1 = lucHoc('2026-12-05 09:00:00')->getTimestamp();
    $luc2 = lucHoc('2026-12-07 09:00:00')->getTimestamp();
    expect($luc1)->toBeLessThan($tu)->and($luc2)->toBeGreaterThanOrEqual($tu);
    $mot = LapLich::cham(0, 2, $luc1, MUI_GIO_HOC);
    $hai = Fsrs::cham(['box' => $mot['muc'], 'stability' => null, 'difficulty' => null, 'lapses' => 0, 'last_seen_at' => $luc1], 2, $luc2, MUI_GIO_HOC);

    expect($nguoc)->toEqual($dungThuTu)
        ->and($dungThuTu[0])->toMatchArray(['box' => $hai['muc'], 'due_at' => $hai['han'], 'reps' => 2, 'lapses' => 0, 'last_seen_at' => $luc2])
        ->and(round((float) $dungThuTu[0]['stability'], 2))->toBe($hai['stability'])
        ->and($dungThuTu[1])->toBe([['box_before' => 0, 'box_after' => $mot['muc']], ['box_before' => $mot['muc'], 'box_after' => $hai['muc']]]);
});

it('tắt rồi chấm: về 6 mức, S và D về NULL; bật lại thì mốc mới, lượt sau mốc tính FSRS từ mức', function () {
    batFsrs();
    $zahl = $this->m->the['die Zahl'];
    $this->postJson('/api/v1/hoc/luot-cham', ['reviews' => [luot($zahl, 2, lucHoc('2026-12-07 09:00:00'))]])->assertOk();
    expect(round((float) tienDoThe($this->u->id, $zahl)->stability, 2))->toBe(2.31);

    LichOn::tat(null);
    expect(LichOn::fsrsTu())->toBeNull();
    $this->travelTo(lucHoc('2026-12-09 09:30:00'));
    $this->postJson('/api/v1/hoc/luot-cham', ['reviews' => [luot($zahl, 2, lucHoc('2026-12-09 09:00:00'))]])->assertOk();
    $p = tienDoThe($this->u->id, $zahl);
    expect($p->box)->toBe(3)->and($p->stability)->toBeNull()->and($p->difficulty)->toBeNull();

    $moc = batFsrs('2026-12-09 12:00:00');
    expect($moc)->toBe(lucHoc('2026-12-09 12:00:00')->getTimestamp())->and(batFsrs('2026-12-10 00:00:00'))->toBe($moc);
    $this->travelTo(lucHoc('2026-12-16 09:30:00'));
    $this->postJson('/api/v1/hoc/luot-cham', ['reviews' => [luot($zahl, 2, lucHoc('2026-12-16 09:00:00'))]])->assertOk();
    $kq = Fsrs::cham(['box' => 3, 'stability' => null, 'difficulty' => null, 'lapses' => 0, 'last_seen_at' => lucHoc('2026-12-09 09:00:00')->getTimestamp()],
        2, lucHoc('2026-12-16 09:00:00')->getTimestamp(), MUI_GIO_HOC);
    $p = tienDoThe($this->u->id, $zahl);
    expect([$p->box, round((float) $p->stability, 2), round((float) $p->difficulty, 2)])->toBe([$kq['muc'], $kq['stability'], $kq['difficulty']]);
});

it('phiên học khi bật: thẻ mới có fsrs null, thẻ đã có S, D gửi đúng giá trị đã lưu', function () {
    batFsrs();
    $this->travelTo(lucHoc('2026-12-08 09:30:00'));
    $zahl = $this->m->the['die Zahl'];
    DB::table('card_progress')->insert(['user_id' => $this->u->id, 'card_id' => $zahl, 'box' => 2, 'due_at' => lucHoc('2026-12-08 00:00:00')->getTimestamp(),
        'reps' => 1, 'lapses' => 2, 'last_rating' => 2, 'stability' => 4.56, 'difficulty' => 6.78,
        'first_seen_at' => lucHoc('2026-12-03 09:00:00')->getTimestamp(), 'last_seen_at' => lucHoc('2026-12-03 09:00:00')->getTimestamp()]);

    $the = collect($this->postJson('/api/v1/hoc/phien')->assertCreated()->json('data.cards'))->keyBy('id');
    expect($the[$zahl]['fsrs'])->toEqual(['s' => 4.56, 'd' => 6.78, 'last' => lucHoc('2026-12-03 09:00:00')->getTimestamp()])
        ->and($the->except([$zahl])->pluck('fsrs')->unique()->values()->all())->toBe([['s' => null, 'd' => null, 'last' => null]]);
});
