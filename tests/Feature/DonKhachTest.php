<?php

use App\Console\Commands\DonKhach;
use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\TaiKhoan\XoaTaiKhoan;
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

/** @return list<string> bảng có cột người học (user_id, owner_user_id), đọc từ database đang chạy */
function bangCotNguoiHoc(): array
{
    if (DB::connection()->getDriverName() === 'sqlite') {
        return collect(DB::select("SELECT name FROM sqlite_master WHERE type = 'table'"))->pluck('name')
            ->filter(fn ($t) => collect(DB::select("PRAGMA table_info({$t})"))->pluck('name')->intersect(['user_id', 'owner_user_id'])->isNotEmpty())
            ->sort()->values()->all();
    }

    return DB::table('information_schema.columns')->where('table_schema', DB::connection()->getDatabaseName())
        ->whereIn('column_name', ['user_id', 'owner_user_id'])->selectRaw('table_name AS ten')->distinct()->pluck('ten')->sort()->values()->all();
}

/** @return array<string, int> số dòng của một người ở từng bảng có cột người học (bỏ bảng không có dòng nào) */
function dongCuaNguoi(int $id): array
{
    $dem = [];

    foreach (bangCotNguoiHoc() as $bang) {
        $cot = collect(DB::getSchemaBuilder()->getColumnListing($bang))->intersect(['user_id', 'owner_user_id'])->first();
        $dem[$bang] = DB::table($bang)->where($cot, $id)->count();
    }

    return array_filter($dem);
}

// Khách đủ tính năng (24/12/2026) tạo được nhiều thứ hơn khách chỉ xem: thẻ tự viết, bài nghe riêng, lượt làm đề...
it('bảng nào có cột người học cũng được lệnh dọn xử lý: trong BANG_XOA, BANG_GIU hay BANG_RIENG của lệnh', function () {
    $bang = bangCotNguoiHoc();

    expect($bang)->toContain('cards', 'listening_clips', 'exam_attempts')
        ->and(array_values(array_diff($bang, XoaTaiKhoan::BANG_XOA, XoaTaiKhoan::BANG_GIU, DonKhach::BANG_RIENG)))->toBe([])
        // Danh sách không cũ: bảng ghi ở BANG_RIENG còn và còn cột người học
        ->and(array_values(array_diff(DonKhach::BANG_RIENG, $bang)))->toBe([]);
});

it('khách đủ tính năng: dọn cả bộ thẻ, thẻ tự viết, bài nghe riêng, lượt làm đề; sau khi dọn chỉ còn dòng ở bảng giữ; của người học khác còn nguyên', function () {
    config(['app.xem_thu' => true, 'app.khach_day_du' => true]);
    $khach = KhachXemThu::khach();
    $nguoiHoc = tap(User::factory()->create(), fn (User $u) => capGoi($u));
    $chung = taoBaiNghe(['video_id' => 'ccccccccccc']);
    $cauChung = (int) DB::table('listening_segments')->where('clip_id', $chung)->orderBy('sort')->value('id');
    $de = taoDeLuyen();

    // Người đang gọi API (khách khi chưa actingAs) tạo đủ loại dữ liệu riêng
    $tao = function (int $id, string $video) use ($chung, $cauChung, $de): array {
        $bo = (int) $this->postJson('/api/v1/bo-cua-toi', ['name' => 'Bộ của '.$id])->assertCreated()->json('data.id');
        $the = (int) $this->postJson("/api/v1/bo-cua-toi/{$bo}/the-rieng", ['front' => 'die Brezel', 'meaning' => 'bánh xoắn'])->assertCreated()->json('data.id');
        $this->postJson("/api/v1/de-luyen/{$de}/bat-dau")->assertCreated();
        $bai = taoBaiNghe(['owner_user_id' => $id, 'video_id' => $video]);
        $cau = (int) DB::table('listening_segments')->where('clip_id', $bai)->orderBy('sort')->value('id');
        DB::table('listening_progress')->insert([
            ['user_id' => $id, 'segment_id' => $cau, 'clip_id' => $bai, 'attempts' => 1],
            ['user_id' => $id, 'segment_id' => $cauChung, 'clip_id' => $chung, 'attempts' => 2],
        ]);

        return ['bo' => $bo, 'the' => $the, 'bai' => $bai];
    };

    $cuaKhach = $tao($khach->id, 'kkkkkkkkkkk');
    $this->actingAs($nguoiHoc);
    $cuaNguoiHoc = $tao($nguoiHoc->id, 'nnnnnnnnnnn');
    // Trường hợp lạ: thẻ tự viết của khách nằm trong bộ của người khác, người khác có kết quả chép trên bài riêng của khách
    DB::table('deck_cards')->insert(['deck_id' => $cuaNguoiHoc['bo'], 'card_id' => $cuaKhach['the'], 'added_at' => 1]);
    DB::table('listening_progress')->insert(['user_id' => $nguoiHoc->id, 'segment_id' => 990001, 'clip_id' => $cuaKhach['bai'], 'attempts' => 1]);

    $truoc = dongCuaNguoi($nguoiHoc->id);
    expect(dongCuaNguoi($khach->id))->toHaveKeys(['cards', 'listening_clips', 'listening_progress', 'exam_attempts'])
        ->and($truoc)->toHaveKeys(['cards', 'listening_clips', 'listening_progress', 'exam_attempts']);

    // --thu: đếm, không xoá; không đếm một dòng hai lần
    $this->artisan('app:don-khach', ['--thu' => true])->assertSuccessful();
    expect(DB::table('cards')->where('id', $cuaKhach['the'])->exists())->toBeTrue()
        ->and(DB::table('listening_clips')->where('id', $cuaKhach['bai'])->exists())->toBeTrue();

    $this->artisan('app:don-khach')->assertSuccessful();

    // Của khách: chỉ còn dòng ở bảng giữ (sổ sách, dấu vết)
    expect(array_values(array_diff(array_keys(dongCuaNguoi($khach->id)), XoaTaiKhoan::BANG_GIU)))->toBe([])
        ->and(DB::table('decks')->where('owner_type', 'user')->where('owner_id', $khach->id)->count())->toBe(0)
        ->and(DB::table('card_translations')->where('card_id', $cuaKhach['the'])->count())->toBe(0)
        ->and(DB::table('deck_cards')->where('card_id', $cuaKhach['the'])->count())->toBe(0)
        ->and(DB::table('listening_segments')->where('clip_id', $cuaKhach['bai'])->count())->toBe(0)
        ->and(DB::table('listening_progress')->where('clip_id', $cuaKhach['bai'])->count())->toBe(0)
        ->and(User::query()->where('email', KhachXemThu::EMAIL)->exists())->toBeTrue();

    // Của người học khác: chỉ mất dòng kết quả chép trên bài riêng của khách (bài đó không còn)
    $sau = dongCuaNguoi($nguoiHoc->id);
    expect($sau['listening_progress'])->toBe($truoc['listening_progress'] - 1)
        ->and([...$sau, 'listening_progress' => 0])->toBe([...$truoc, 'listening_progress' => 0])
        ->and(DB::table('decks')->where('id', $cuaNguoiHoc['bo'])->exists())->toBeTrue()
        ->and(DB::table('deck_cards')->where('deck_id', $cuaNguoiHoc['bo'])->pluck('card_id')->map(fn ($i) => (int) $i)->all())->toBe([$cuaNguoiHoc['the']])
        ->and(DB::table('card_translations')->where('card_id', $cuaNguoiHoc['the'])->count())->toBeGreaterThan(0)
        ->and(DB::table('listening_segments')->where('clip_id', $cuaNguoiHoc['bai'])->count())->toBeGreaterThan(0)
        // Bài nghe chung và câu của nó không bị đụng tới
        ->and(DB::table('listening_segments')->where('clip_id', $chung)->count())->toBeGreaterThan(0);
});
