<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use Illuminate\Support\Facades\DB;

// Giao diện L đợt 27i (docs/viec-giao-dien-l-dot-27.md mục 13): các danh sách luyện kỹ năng trả meta.current, trình độ và chương đang
// học theo lộ trình, để app mở sẵn đúng chỗ. Mẫu tests/fixtures/lernweb: K01, K03 cùng cấp A1.

const DANH_SACH_KY_NANG = ['/api/v1/doc', '/api/v1/nghe', '/api/v1/viet', '/api/v1/noi', '/api/v1/ngu-phap', '/api/v1/noi/bo-de', '/api/v1/noi/doc-theo',
    '/api/v1/de-luyen', '/api/v1/bai-tap', '/api/v1/dong-tu'];

beforeEach(function () {
    $this->seed();

    foreach (['tu-vung', 'khoa-hoc'] as $goi) {
        $this->artisan('app:nhap-lernweb', ['goi' => $goi, 'nguon' => base_path('tests/fixtures/lernweb'), '--ghi' => true])->assertExitCode(0)->run();
    }

    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

it('trả chỗ đang học: chưa chọn trình độ thì null, chọn rồi là chương đầu, học xong chương thì chương kế', function (string $duong) {
    $this->getJson($duong)->assertOk()->assertJsonPath('meta.current', null);

    $this->putJson('/api/v1/khoa-hoc/trinh-do', ['level' => 1])->assertOk();
    $this->getJson($duong)->assertOk()->assertJsonPath('meta.current', ['level' => 1, 'chapter' => 'K01']);

    $k01 = DB::table('course_chapters')->where('code', 'K01')->value('id');
    DB::table('user_block_progress')->insert(DB::table('course_blocks')->where('chapter_id', $k01)->pluck('id')
        ->map(fn ($id) => ['user_id' => $this->user->id, 'block_id' => (int) $id, 'chapter_id' => (int) $k01, 'done_at' => time()])->all());
    $this->getJson($duong)->assertOk()->assertJsonPath('meta.current', ['level' => 1, 'chapter' => 'K03']);
})->with(DANH_SACH_KY_NANG);

it('mọi chương của trình độ đã chọn bị khoá với gói Free: vẫn có trình độ, không có chương', function () {
    DB::table('course_chapters')->where('code', 'K03')->update(['level' => 2]);
    $this->actingAs(nguoiFree());
    $this->putJson('/api/v1/khoa-hoc/trinh-do', ['level' => 2])->assertOk()->assertJsonPath('data.next', null);

    foreach (DANH_SACH_KY_NANG as $duong) {
        $this->getJson($duong)->assertOk()->assertJsonPath('meta.current', ['level' => 2, 'chapter' => null]);
    }
});

it('khách xem thử: không có chỗ đang học', function () {
    config(['app.xem_thu' => true]);
    $this->actingAs(KhachXemThu::khach());

    foreach (DANH_SACH_KY_NANG as $duong) {
        $this->getJson($duong)->assertOk()->assertJsonPath('meta.current', null);
    }
});
