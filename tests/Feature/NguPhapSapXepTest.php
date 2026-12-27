<?php

use App\Models\User;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G3 tuần 1, mục tự kiểm 3: bài ngữ pháp có vai trò, nhóm con, tên Đức và tên theo tiếng giao diện;
// bài tra cứu không chương mở bằng slug; liên kết bài và chủ đề hai chiều, chủ đề đã ẩn không lộ.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao()->taoLuyenTap()->taoG3();
    $this->actingAs(User::factory()->create());
});

it('danh sách trả vai trò, nhóm con, tên Đức, tên theo tiếng; chương có nhóm con theo thứ tự', function () {
    $d = $this->getJson('/api/v1/ngu-phap')->assertOk()->json('data');
    $bai = collect($d['lessons'])->keyBy('slug');

    expect($bai['g-B2-61'])->toMatchArray(['role' => 'core', 'subgroup' => 'B2-6A', 'title_de' => 'Konnektoren', 'title_local' => 'Từ nối', 'level' => 'B2', 'chapter' => 'B2-6'])
        ->and($bai['g-B2-63'])->toMatchArray(['subgroup' => null, 'title_de' => 'Textkohärenz'])
        ->and($bai['tra-nhanh'])->toMatchArray(['role' => 'reference', 'chapter' => null, 'title_de' => null, 'title_local' => 'Tra nhanh: mạo từ, đại từ', 'level' => 'A1'])
        // Bài cũ chưa điền: vai trò mặc định, tên mới để trống, title giữ nguyên
        ->and($bai['g-A1-22'])->toMatchArray(['role' => 'core', 'title_de' => null, 'title_local' => null, 'title' => 'Genus: der, die, das  ·  Giống: der, die, das']);

    $chuong = collect($d['chapters'])->keyBy('code');
    expect($chuong['B2-6']['subgroups'])->toBe([['code' => 'B2-6A', 'name' => 'Nghĩa của từ nối'], ['code' => 'B2-6B', 'name' => 'Mục đích và điều kiện']])
        ->and($chuong['A1-1']['subgroups'])->toBe([])
        ->and($chuong['B2-6'])->toMatchArray(['level' => 'B2', 'no' => 6, 'name' => 'Từ nối và mệnh đề']);
});

it('tiếng Anh: tên bài là title_en, không có thì null; tên chương và nhóm con tiếng Anh', function () {
    config(['app.ngon_ngu_giao_dien' => ['vi', 'en']]);
    $this->actingAs(User::factory()->create(['ui_locale' => 'en']));
    $d = $this->getJson('/api/v1/ngu-phap')->assertOk()->json('data');
    $bai = collect($d['lessons'])->keyBy('slug');

    expect($bai['g-B2-61']['title_local'])->toBe('Connectors')
        ->and($bai['g-A2-11']['title_local'])->toBeNull()
        ->and(collect($d['chapters'])->firstWhere('code', 'B2-6')['subgroups'][0]['name'])->toBe('Connector meaning');
});

it('bài tra cứu không chương mở bằng slug; bài trước, bài sau của bài theo chương không đổi', function () {
    expect($this->getJson('/api/v1/ngu-phap/tra-nhanh')->assertOk()->json('data'))
        ->toMatchArray(['role' => 'reference', 'chapter' => null, 'title_local' => 'Tra nhanh: mạo từ, đại từ', 'topics' => []]);

    // Như trước G3: bài theo chương nối theo thứ tự, bài nháp không tính
    expect($this->getJson('/api/v1/ngu-phap/g-A1-23')->json('data'))->toMatchArray(['prev' => ['slug' => 'g-A1-22', 'title' => 'Genus: der, die, das  ·  Giống: der, die, das', 'title_de' => null, 'title_local' => null]]);
    expect($this->getJson('/api/v1/ngu-phap/g-B2-61')->json('data'))->toMatchArray([
        'prev' => ['slug' => 'g-B2-63', 'title' => 'Textkohärenz  ·  Liên kết văn bản', 'title_de' => 'Textkohärenz', 'title_local' => 'Liên kết văn bản'],
        'next' => ['slug' => 'g-B2-62', 'title' => 'Finalsätze  ·  Câu chỉ mục đích', 'title_de' => 'Finalsätze', 'title_local' => 'Câu chỉ mục đích'],
    ]);
});

it('liên kết bài và chủ đề hiện hai chiều; chủ đề đã ẩn không lộ; bài nháp không lộ ở trang chủ đề', function () {
    expect($this->getJson('/api/v1/ngu-phap/g-B2-61')->json('data.topics'))->toBe([['slug' => 'banh-mi-tu-vung', 'name' => 'Bánh mì · bánh ngọt']]);
    expect($this->getJson('/api/v1/chu-de/banh-mi-tu-vung')->assertOk()->json('data.grammar'))
        ->toBe([['slug' => 'g-B2-61', 'title' => 'Konnektoren  ·  Từ nối', 'title_de' => 'Konnektoren', 'title_local' => 'Từ nối']]);
    expect($this->getJson('/api/v1/chu-de/so-dem-tu-vung')->json('data.grammar'))->toBe([]);

    // Bài chuyển về nháp: chủ đề không còn hiện bài đó
    DB::table('grammar_lessons')->where('id', $this->m->bai['g-B2-61'])->update(['status' => 'draft']);
    expect($this->getJson('/api/v1/chu-de/banh-mi-tu-vung')->json('data.grammar'))->toBe([]);
});

it('liên kết đã xoá mềm không hiện', function () {
    DB::table('grammar_lesson_links')->update(['deleted_at' => time()]);
    expect($this->getJson('/api/v1/ngu-phap/g-B2-61')->json('data.topics'))->toBe([])
        ->and($this->getJson('/api/v1/chu-de/banh-mi-tu-vung')->json('data.grammar'))->toBe([]);
});
