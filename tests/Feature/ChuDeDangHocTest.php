<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use Illuminate\Support\Facades\DB;

// Giao diện L đợt 27g (docs/viec-giao-dien-l-dot-27.md mục 7.1): GET /chu-de có current, chủ đề của chương đang học theo lộ trình, để
// trang Chủ đề mở sẵn chỗ đó. Mẫu tests/fixtures/lernweb: K01, K03 đều có từ vựng.

beforeEach(function () {
    $this->seed();

    foreach (['tu-vung', 'khoa-hoc'] as $goi) {
        $this->artisan('app:nhap-lernweb', ['goi' => $goi, 'nguon' => base_path('tests/fixtures/lernweb'), '--ghi' => true])->assertExitCode(0)->run();
    }

    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

/** @return array{group: string, parent: string} slug của chủ đề từ vựng gắn với chương và của nhóm chứa nó */
function chuDeCuaChuong(string $ma): array
{
    $t = DB::table('topics')->where('id', DB::table('course_chapters')->where('code', $ma)->value('topic_id'))->first();

    return ['group' => (string) DB::table('topics')->where('id', $t->parent_id)->value('slug'), 'parent' => (string) $t->slug];
}

it('theo chương đang học: chưa chọn trình độ thì null, chọn rồi là chương đầu, học xong chương thì sang chương kế', function () {
    $this->getJson('/api/v1/chu-de')->assertOk()->assertJsonPath('data.current', null);

    $this->putJson('/api/v1/khoa-hoc/trinh-do', ['level' => 1])->assertOk();
    $kq = $this->getJson('/api/v1/chu-de')->assertOk()->json('data');
    expect($kq['current'])->toBe(chuDeCuaChuong('K01'));

    // Slug trả về có thật trong cây: app mở đúng nhóm và chủ đề đó
    $nhom = collect($kq['groups'])->firstWhere('slug', $kq['current']['group']);
    expect(array_column($nhom['parents'], 'slug'))->toContain($kq['current']['parent']);

    $k01 = DB::table('course_chapters')->where('code', 'K01')->value('id');
    DB::table('user_block_progress')->insert(DB::table('course_blocks')->where('chapter_id', $k01)->pluck('id')
        ->map(fn ($id) => ['user_id' => $this->user->id, 'block_id' => (int) $id, 'chapter_id' => (int) $k01, 'done_at' => time()])->all());
    $this->getJson('/api/v1/chu-de?bo=vocab')->assertOk()->assertJsonPath('data.current', chuDeCuaChuong('K03'));
});

it('trình độ đã chọn bị khoá với gói Free: vẫn mở ở chương đầu của trình độ đó', function () {
    DB::table('course_chapters')->where('code', 'K03')->update(['level' => 2]);
    $this->actingAs(nguoiFree());
    $this->putJson('/api/v1/khoa-hoc/trinh-do', ['level' => 2])->assertOk()->assertJsonPath('data.next', null);
    $this->getJson('/api/v1/chu-de')->assertOk()->assertJsonPath('data.current', chuDeCuaChuong('K03'));
});

it('không có gì để mở sẵn: Giao tiếp, chương chưa có từ vựng, chủ đề đã ẩn, khách xem thử', function () {
    $this->putJson('/api/v1/khoa-hoc/trinh-do', ['level' => 1])->assertOk();
    $this->getJson('/api/v1/chu-de?bo=comm')->assertOk()->assertJsonPath('data.current', null);

    $topic = DB::table('course_chapters')->where('code', 'K01')->value('topic_id');
    DB::table('topics')->where('id', $topic)->update(['status' => 'hidden']);
    $this->getJson('/api/v1/chu-de')->assertOk()->assertJsonPath('data.current', null);
    DB::table('topics')->where('id', $topic)->update(['status' => 'published']);

    DB::table('course_chapters')->where('code', 'K01')->update(['topic_id' => null]);
    $this->getJson('/api/v1/chu-de')->assertOk()->assertJsonPath('data.current', null);

    config(['app.xem_thu' => true]);
    $this->actingAs(KhachXemThu::khach());
    $this->getJson('/api/v1/chu-de')->assertOk()->assertJsonPath('data.current', null);
});
