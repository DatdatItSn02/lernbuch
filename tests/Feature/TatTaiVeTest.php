<?php

use App\Models\User;
use App\Support\Goi\GiaGoi;
use App\Support\Goi\Goi;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// Người dùng 31/12/2026: "không cho người học tải tài liệu về". Config app.tai_ve tắt thì máy chủ từ chối gói tải với mọi gói,
// app nhận no_downloads để ẩn nút, bảng giá không kể quyền lợi này. phpunit.xml bật sẵn cho các test tải về cũ.

beforeEach(function () {
    $this->seed();
    (new NoiDungThuSeeder)->tao();
    $this->hoc = User::factory()->create();
});

it('tắt: xin gói tải chủ đề hay bài tập đều bị từ chối, bật lại thì tải được', function () {
    config(['app.tai_ve' => false]);
    $this->actingAs($this->hoc)->getJson('/api/v1/hoc/tai/banh-mi-tu-vung')->assertForbidden()->assertJson(['code' => 'tat_tai_ve']);

    $this->getJson('/api/v1/bai-tap/tai/bat-ky')->assertForbidden()->assertJson(['code' => 'tat_tai_ve']);

    config(['app.tai_ve' => true]);
    $this->actingAs($this->hoc)->getJson('/api/v1/hoc/tai/banh-mi-tu-vung')->assertOk();
});

it('tắt: tài khoản có no_downloads, không gói nào còn quyền lợi học offline', function () {
    config(['app.tai_ve' => false]);
    $this->actingAs($this->hoc)->getJson('/api/v1/toi')->assertOk()->assertJsonPath('data.no_downloads', true);

    foreach (DB::table('plans')->pluck('id') as $id) {
        $quyen = Goi::gop([(int) $id]);
        expect($quyen['offline'])->toBeFalse()
            ->and(array_column(GiaGoi::cacDieu($quyen, true), 0))->not->toContain('offline');
    }

    config(['app.tai_ve' => true]);
    $this->actingAs($this->hoc)->getJson('/api/v1/toi')->assertOk()->assertJsonMissingPath('data.no_downloads');
});

it('tắt: bảng giá công khai không nhắc tới tải về máy', function () {
    $chu = __('gia.ql.offline');
    $this->get('/vi/preise')->assertOk()->assertSee($chu);

    config(['app.tai_ve' => false]);
    $this->get('/vi/preise')->assertOk()->assertDontSee($chu);
});
