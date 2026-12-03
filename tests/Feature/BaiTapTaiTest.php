<?php

use App\Models\User;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G3 tuần 9, mục tự kiểm 6: tải cả một bộ bài để làm khi mất mạng.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao()->taoLuyenTap()->taoG3();
    $this->actingAs(User::factory()->create());
});

it('bộ hơn 60 câu trả đủ, đúng thứ tự trong bộ, cùng khoá như phiên', function () {
    $ds = $this->getJson('/api/v1/bai-tap/tai/bt-dai')->assertOk()->json('data');
    $id = DB::table('exercises')->join('exercise_sets', 'exercise_sets.id', '=', 'exercises.set_id')->where('exercise_sets.slug', 'bt-dai')
        ->where('exercises.status', 'published')->whereNull('exercises.deleted_at')->orderBy('exercises.sort')->orderBy('exercises.id')->pluck('exercises.id')->all();
    $phien = $this->getJson('/api/v1/bai-tap/phien?bo=bt-dai&n=3')->json('data.0');

    expect($ds)->toHaveCount(40)
        ->and(array_column($ds, 'id'))->toBe($id)
        ->and(array_keys($ds[0]))->toBe(array_keys($phien))
        ->and($ds[0]['set']['slug'])->toBe('bt-dai');

    // Bộ có câu nháp: không trả câu nháp
    $lb3 = $this->getJson('/api/v1/bai-tap/tai/bt-LB3')->assertOk()->json('data');
    expect(array_column($lb3, 'prompt'))->not->toContain('Câu nháp ____.')->and($lb3)->toHaveCount(4);
});

it('bộ quá 60 câu vẫn đủ: thêm câu cho tới 75', function () {
    $bo = (int) DB::table('exercise_sets')->where('slug', 'bt-dai')->value('id');
    $bay = time();
    DB::table('exercises')->insert(array_map(fn (int $i) => ['set_id' => $bo, 'sig' => 'them:'.$i, 'kind' => 'fill', 'prompt' => 'Thêm '.$i.' ____.', 'answers' => json_encode(['x']),
        'sort' => 1000 + $i, 'status' => 'published', 'created_at' => $bay, 'updated_at' => $bay], range(1, 35)));
    expect($this->getJson('/api/v1/bai-tap/tai/bt-dai')->assertOk()->json('data'))->toHaveCount(75);
});

it('slug lạ, bộ nháp: 404; slug sai dạng: 404', function () {
    $this->getJson('/api/v1/bai-tap/tai/khong-co')->assertNotFound();
    $this->getJson('/api/v1/bai-tap/tai/bt-nhap')->assertNotFound();
    $this->getJson('/api/v1/bai-tap/tai/'.rawurlencode('bt dai'))->assertNotFound();
});

it('khách xem thử dùng được', function () {
    $this->app['auth']->forgetGuards();
    config(['app.xem_thu' => true]);
    $this->getJson('/api/v1/bai-tap/tai/bt-LB3')->assertOk()->assertJsonCount(4, 'data');
});
