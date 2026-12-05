<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\KhoaHoc;
use Illuminate\Support\Facades\DB;

// G5 tuần 9, mục tự kiểm 5: nhánh đang dùng (theo mục tiêu hoặc tự chọn), đổi nhánh.

beforeEach(function () {
    $this->seed();
    $this->actingAs($this->u = User::factory()->create());
    $this->chung = taoModule([], ['tracks' => ['general', 'daily', 'work', 'academic', 'exam']]);
    $this->rieng = [];

    foreach (['daily', 'work', 'academic', 'exam'] as $n) {
        $this->rieng[$n] = taoModule([], ['tracks' => [$n]]);
    }
});

function datMucTieu(User $u, ?string $goal, ?string $track = null): void
{
    KhoaHoc::luuMucTieu($u, KhoaHoc::hienTai($u), ['goal' => $goal, 'track' => $track]);
}

it('chưa chọn nhánh thì theo mục tiêu', function (?string $goal, string $nhanh) {
    if ($goal !== null) {
        datMucTieu($this->u, $goal);
    }

    $d = $this->getJson('/api/v1/lo-trinh')->assertOk()->json('data');
    expect([$d['track'], $d['chosen']])->toBe([$nhanh, false]);
})->with([
    'chưa có mục tiêu' => [null, 'general'],
    'du học' => ['study_abroad', 'academic'],
    'học nghề' => ['vocational', 'work'],
    'đi làm' => ['work', 'work'],
    'thi' => ['exam', 'exam'],
    'du lịch' => ['travel', 'daily'],
    'khác' => ['other', 'general'],
]);

it('nhánh theo mục tiêu chưa có module thì ra general', function () {
    DB::table('path_modules')->where('id', $this->rieng['academic'])->update(['status' => 'draft']);
    DB::table('path_modules')->where('id', $this->chung)->update(['tracks' => json_encode(['general'])]);
    datMucTieu($this->u, 'study_abroad');
    $d = $this->getJson('/api/v1/lo-trinh')->json('data');
    expect([$d['track'], $d['chosen']])->toBe(['general', false])
        ->and(collect($d['tracks'])->firstWhere('code', 'academic')['modules'])->toBe(0);
});

it('PUT lưu nhánh: chosen true, bản đồ chỉ còn module của nhánh đó; tracks đếm đúng', function () {
    $d = $this->putJson('/api/v1/lo-trinh/nhanh', ['track' => 'work'])->assertOk()->json('data');
    expect([$d['track'], $d['chosen']])->toBe(['work', true])
        ->and(collect($d['levels'])->pluck('modules')->flatten(1)->pluck('id')->sort()->values()->all())->toBe([$this->chung, $this->rieng['work']])
        ->and($d['tracks'])->toBe([
            ['code' => 'general', 'modules' => 1], ['code' => 'daily', 'modules' => 2], ['code' => 'work', 'modules' => 2],
            ['code' => 'academic', 'modules' => 2], ['code' => 'exam', 'modules' => 2],
        ]);
    expect(DB::table('user_courses')->where('user_id', $this->u->id)->value('track'))->toBe('work');

    // Mục tiêu đổi sau đó không đè nhánh đã chọn; module ngoài nhánh vẫn xem được
    datMucTieu($this->u, 'travel', 'work');
    expect($this->getJson('/api/v1/lo-trinh')->json('data.track'))->toBe('work');
    $this->getJson("/api/v1/lo-trinh/{$this->rieng['daily']}")->assertOk();
});

it('PUT: track lạ hoặc thiếu 422; khách 403 và không ghi', function () {
    $this->putJson('/api/v1/lo-trinh/nhanh', ['track' => 'travel'])->assertUnprocessable()->assertJsonValidationErrors(['track']);
    $this->putJson('/api/v1/lo-trinh/nhanh', [])->assertUnprocessable()->assertJsonValidationErrors(['track']);
    expect(DB::table('user_courses')->where('user_id', $this->u->id)->exists())->toBeFalse();

    config(['app.xem_thu' => true]);
    $khach = KhachXemThu::khach();
    $this->actingAs($khach);
    $this->putJson('/api/v1/lo-trinh/nhanh', ['track' => 'work'])->assertForbidden();
    expect(DB::table('user_courses')->where('user_id', $khach->id)->value('track'))->toBeNull();
});

it('PUT khi chưa ghi danh thì tạo dòng user_courses; không có khoá học thì 422', function () {
    expect(DB::table('user_courses')->where('user_id', $this->u->id)->exists())->toBeFalse();
    $this->putJson('/api/v1/lo-trinh/nhanh', ['track' => 'daily'])->assertOk();
    expect(DB::table('user_courses')->where('user_id', $this->u->id)->value('track'))->toBe('daily');

    DB::table('courses')->update(['status' => 'draft']);
    $this->putJson('/api/v1/lo-trinh/nhanh', ['track' => 'work'])->assertUnprocessable()->assertJsonValidationErrors(['track']);
});
