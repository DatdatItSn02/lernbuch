<?php

use App\Models\User;
use App\Support\Goi\Goi;
use App\Support\QuyenLoi;
use Illuminate\Support\Facades\DB;

// G4 tuần 1 (docs/viec-g4-tuan-1.md 1.2): gói của một người và quyền lợi đã gộp.

beforeEach(function () {
    $this->seed();
});

it('không có gói thì free; có gói đang chạy thì đúng mã, hạn; gói hết hạn, chưa bắt đầu, bị thu hồi thì không tính', function () {
    $u = nguoiFree();
    $g = Goi::cua($u);
    expect($g['code'])->toBe('free')->and($g['tier'])->toBe(1)->and($g['ends_at'])->toBeNull()->and($g['open_access'])->toBeFalse()
        ->and($g['entitlements']['levels'])->toBe([1])->and($g['entitlements']['offline'])->toBeFalse()
        ->and($g['entitlements']['modes'])->toBe(['flashcard', 'quiz', 'typing', 'match'])
        ->and(array_keys($g['entitlements']))->toHaveCount(13);

    capGoi($u, 'premium_1m', -1);
    capGoi($u, 'premium_1m', 30, ['starts_at' => time() + 3600]);
    capGoi($u, 'premium_1m', 30, ['status' => 'revoked']);
    expect(Goi::cua($u)['code'])->toBe('free');

    $id = capGoi($u, 'premium_1m', 30);
    $g = Goi::cua($u);
    expect($g['code'])->toBe('premium_1m')->and($g['tier'])->toBe(2)
        ->and($g['ends_at'])->toBe((int) DB::table('subscriptions')->where('id', $id)->value('ends_at'))
        ->and($g['entitlements']['levels'])->toBe([1, 2, 3, 4])->and($g['entitlements']['offline'])->toBeTrue()
        ->and($g['entitlements']['custom_decks'])->toBe(-1);
});

it('hai gói thì lấy bậc cao rồi hạn xa; trọn đời hạn null; quyền lợi gộp số lớn nhất', function () {
    $u = nguoiFree();
    capGoi($u, 'premium_1m', 10);
    capGoi($u, 'premium_12m', 365);
    expect(Goi::cua($u)['code'])->toBe('premium_12m');

    capGoi($u, 'lifetime', null);
    $g = Goi::cua($u);
    // trọn đời có ai_daily 0 nhưng gói 12 tháng có 50: lấy lớn nhất
    expect($g['code'])->toBe('lifetime')->and($g['ends_at'])->toBeNull()->and($g['entitlements']['ai_daily'])->toBe(50);
});

it('công tắc bật: open_access, bậc 2, quyền lợi theo gói mở, mã vẫn là gói riêng; gói mở không có thật thì như tắt', function () {
    $u = User::factory()->create();
    datGoiMo(true);
    $g = Goi::cua($u);
    expect($g['code'])->toBe('free')->and($g['open_access'])->toBeTrue()->and($g['tier'])->toBe(2)
        ->and($g['entitlements']['levels'])->toBe([1, 2, 3, 4])->and($g['entitlements']['modes'])->toHaveCount(7);

    DB::table('settings')->where('name', 'plans.open_access_plan')->update(['value' => '"khong-co"']);
    $g = Goi::cua($u);
    expect($g['open_access'])->toBeFalse()->and($g['tier'])->toBe(1)->and(QuyenLoi::moTam())->toBeFalse();
});

it('QuyenLoi::so cho đúng số như trước ở mọi ca, khớp với Goi::cua', function () {
    $u = nguoiFree();
    $ma = ['ai_daily', 'pron_daily', 'exam_prep', 'custom_decks', 'dictation_links', 'subtitle_fetches', 'transcribe_daily', 'writing_daily', 'speaking_daily'];
    $kiem = function () use ($u, $ma) {
        $g = Goi::cua($u)['entitlements'];

        foreach ($ma as $m) {
            expect(QuyenLoi::so($u, $m))->toBe($g[$m]);
        }
    };

    expect(QuyenLoi::so($u, 'ai_daily'))->toBe(3)->and(QuyenLoi::so($u, 'custom_decks'))->toBe(1);
    $kiem();
    datGoiMo(true);
    expect(QuyenLoi::so($u, 'ai_daily'))->toBe(50)->and(QuyenLoi::so($u, 'custom_decks'))->toBe(-1);
    $kiem();
    datGoiMo(false);
    capGoi($u, 'lifetime', null);
    expect(QuyenLoi::so($u, 'ai_daily'))->toBe(0)->and(QuyenLoi::so($u, 'exam_prep'))->toBe(-1);
    $kiem();
});
