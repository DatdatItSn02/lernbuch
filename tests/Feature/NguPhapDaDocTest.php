<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// Đánh dấu bài ngữ pháp đã đọc: riêng từng người, đánh dấu hai lần giữ lần đầu, bỏ đánh dấu, danh sách có meta.read.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao()->taoLuyenTap();
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

it('đánh dấu, đánh dấu lần hai giữ read_at cũ, bỏ đánh dấu', function () {
    $this->travelTo(now()->setTime(8, 0));
    $this->putJson('/api/v1/ngu-phap/g-A1-22/da-doc', ['read' => true])->assertOk()->assertJsonPath('data.read', true);
    $luc = DB::table('user_lesson_progress')->value('read_at');

    $this->travelTo(now()->addHour());
    $this->putJson('/api/v1/ngu-phap/g-A1-22/da-doc', ['read' => true])->assertOk();
    expect(DB::table('user_lesson_progress')->count())->toBe(1)->and(DB::table('user_lesson_progress')->value('read_at'))->toBe($luc);

    $this->getJson('/api/v1/ngu-phap/g-A1-22')->assertJsonPath('data.read', true);
    $this->getJson('/api/v1/ngu-phap')->assertJsonPath('meta.read', ['g-A1-22']);

    $this->putJson('/api/v1/ngu-phap/g-A1-22/da-doc', ['read' => false])->assertOk()->assertJsonPath('data.read', false);
    expect(DB::table('user_lesson_progress')->count())->toBe(0);
    $this->getJson('/api/v1/ngu-phap')->assertJsonPath('meta.read', []);
});

it('người A không thấy dấu của người B', function () {
    $this->putJson('/api/v1/ngu-phap/g-A1-22/da-doc', ['read' => true]);

    $this->actingAs(User::factory()->create());
    $this->getJson('/api/v1/ngu-phap')->assertJsonPath('meta.read', []);
    $this->getJson('/api/v1/ngu-phap/g-A1-22')->assertJsonPath('data.read', false);
});

it('bài không có, bài nháp: 404; read không phải boolean: 422', function () {
    $this->putJson('/api/v1/ngu-phap/khong-co/da-doc', ['read' => true])->assertNotFound();
    $this->putJson('/api/v1/ngu-phap/g-A1-99/da-doc', ['read' => true])->assertNotFound();
    $this->putJson('/api/v1/ngu-phap/g-A1-22/da-doc', ['read' => 'có'])->assertUnprocessable();
    $this->putJson('/api/v1/ngu-phap/g-A1-22/da-doc', [])->assertUnprocessable();
});

it('khách xem thử không ghi', function () {
    $this->actingAs(KhachXemThu::khach());

    $this->putJson('/api/v1/ngu-phap/g-A1-22/da-doc', ['read' => true])->assertOk()->assertJsonPath('data.read', false);
    expect(DB::table('user_lesson_progress')->count())->toBe(0);
});
