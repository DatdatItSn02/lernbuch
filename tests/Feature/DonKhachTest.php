<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use Illuminate\Support\Facades\DB;

// Cổng beta, việc 1.9d: dọn dữ liệu học của tài khoản khách xem thử, giữ tài khoản; người học khác không mất dòng nào.

beforeEach(fn () => $this->seed());

function duLieuHoc(int $id, int $so): void
{
    for ($i = 1; $i <= $so; $i++) {
        DB::table('user_daily_stats')->insert(['user_id' => $id, 'day_start' => 86400 * $i, 'new_cards' => 1]);
        DB::table('search_history')->insert(['user_id' => $id, 'term' => 'Brot '.$i, 'created_at' => $i]);
    }

    $deck = DB::table('decks')->insertGetId(['owner_type' => 'user', 'owner_id' => $id, 'lang' => 'de', 'name' => 'Bộ của '.$id]);
    DB::table('deck_cards')->insert(['deck_id' => $deck, 'card_id' => 990000 + $id, 'added_at' => 1]);
}

/** @return array<string, int> */
function demCua(int $id): array
{
    return [
        'user_daily_stats' => DB::table('user_daily_stats')->where('user_id', $id)->count(),
        'search_history' => DB::table('search_history')->where('user_id', $id)->count(),
        'decks' => DB::table('decks')->where('owner_type', 'user')->where('owner_id', $id)->count(),
        'deck_cards' => DB::table('deck_cards')->whereIn('deck_id', DB::table('decks')->where('owner_type', 'user')->where('owner_id', $id)->select('id'))->count(),
    ];
}

it('--thu chỉ đếm, không xoá; chạy thật thì xoá dữ liệu học của khách, giữ dòng users; người học khác còn nguyên', function () {
    $khach = KhachXemThu::khach();
    $nguoiHoc = User::factory()->create();
    duLieuHoc($khach->id, 3);
    duLieuHoc($nguoiHoc->id, 2);
    $truoc = demCua($nguoiHoc->id);

    $this->artisan('app:don-khach', ['--thu' => true])
        ->expectsOutputToContain('Thử (chưa xoá): 8 dòng')
        ->assertSuccessful();
    expect(demCua($khach->id))->toBe(['user_daily_stats' => 3, 'search_history' => 3, 'decks' => 1, 'deck_cards' => 1]);

    $this->artisan('app:don-khach')->expectsOutputToContain('Đã xoá: 8 dòng')->assertSuccessful();

    expect(demCua($khach->id))->toBe(['user_daily_stats' => 0, 'search_history' => 0, 'decks' => 0, 'deck_cards' => 0])
        ->and(demCua($nguoiHoc->id))->toBe($truoc)
        ->and(User::query()->where('email', KhachXemThu::EMAIL)->exists())->toBeTrue();

    // Chạy lại khi không còn gì: vẫn đạt, 0 dòng
    $this->artisan('app:don-khach')->expectsOutputToContain('Đã xoá: 0 dòng')->assertSuccessful();
});

it('không có tài khoản khách thì từ chối, không xoá gì', function () {
    $nguoiHoc = User::factory()->create();
    duLieuHoc($nguoiHoc->id, 1);
    User::withTrashed()->where('email', KhachXemThu::EMAIL)->forceDelete();

    $this->artisan('app:don-khach')->expectsOutputToContain('Không thấy tài khoản khách')->assertFailed();
    expect(demCua($nguoiHoc->id)['user_daily_stats'])->toBe(1);
});
