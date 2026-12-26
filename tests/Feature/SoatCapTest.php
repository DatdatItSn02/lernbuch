<?php

use App\Console\Commands\SoatCap;
use Illuminate\Support\Facades\DB;

// Hoàn thiện A1, A2 chặng 1 (docs/viec-hoan-thien-a1-a2.md): lệnh app:soat-cap đếm trên mẫu tự soạn tests/fixtures/lernweb-v6.

beforeEach(function () {
    $this->seed();
    $this->truoc = [1 => SoatCap::the(1), 2 => SoatCap::the(2)];

    foreach (['tu-vung', 'khoa-hoc'] as $goi) {
        $this->artisan('app:nhap-lernweb', ['goi' => $goi, 'nguon' => base_path('tests/fixtures/lernweb-v6'), '--ghi' => true])->assertExitCode(0)->run();
    }
});

/**
 * Số thẻ tăng thêm so với trước khi nhập mẫu.
 *
 * @param  array<string, int>  $truoc
 * @return array<string, int>
 */
function themSoatCap(int $cap, array $truoc): array
{
    $nay = SoatCap::the($cap);

    return array_combine(array_keys($nay), array_map(fn ($k) => $nay[$k] - $truoc[$k], array_keys($nay)));
}

it('đếm thẻ từ theo cấp: nghĩa, ví dụ, bản dịch, ảnh; thẻ nháp, thẻ riêng không tính', function () {
    expect(themSoatCap(1, $this->truoc[1]))->toBe(['tong' => 13, 'nghia_vi' => 0, 'nghia_en' => 13, 'co_vi_du' => 13, 'vi_du_vi' => 0, 'vi_du_en' => 4,
        'cau_thieu_vi' => 15, 'cau_thieu_en' => 9, 'danh_tu' => 7, 'co_meo' => 0, 'co_anh' => 0, 'danh_tu_chua_anh' => 7])
        ->and(themSoatCap(2, $this->truoc[2])['tong'])->toBe(1);

    $id = DB::table('cards')->where('card_key', 'lw-v-00003-1')->value('id');
    DB::table('cards')->where('id', $id)->update(['image' => 'p-name']);
    DB::table('card_translations')->insert(['card_id' => $id, 'lang' => 'vi', 'meaning' => 'tên']);
    // Bản dịch tiếng Việt nằm ở câu thứ hai vẫn tính là thẻ có câu ví dụ tiếng Việt
    DB::table('card_examples')->where('card_id', $id)->where('sort', 1)->update(['translations' => json_encode(['en' => 'x', 'vi' => 'Tên bạn là gì?'])]);
    DB::table('cards')->where('id', $id)->update(['extra' => json_encode(['gender_tip' => ['kind' => 'exception', 'ending' => '-e', 'usual' => 'die']])]);
    // Mẹo sai dạng không tính
    DB::table('cards')->where('card_key', 'lw-v-00007-1')->update(['extra' => json_encode(['gender_tip' => ['kind' => 'khac']])]);
    // Mã OpenMoji cũ không phải ảnh chụp
    DB::table('cards')->where('card_key', 'lw-v-00006-1')->update(['image' => '1F600']);
    DB::table('cards')->where('card_key', 'lw-v-00001-1')->update(['status' => 'draft']);

    expect(themSoatCap(1, $this->truoc[1]))->toMatchArray(['tong' => 12, 'nghia_vi' => 1, 'vi_du_vi' => 1, 'cau_thieu_vi' => 13, 'cau_thieu_en' => 8, 'co_meo' => 1, 'co_anh' => 1, 'danh_tu_chua_anh' => 6]);
});

it('đếm khoá học: chương, khối, bộ, câu; bộ ẩn hay hết câu thì báo mã khối', function () {
    $k = SoatCap::khoa(1);
    $khoi = DB::table('course_blocks')->whereNotNull('exercise_set_id')->orderBy('id')->first();

    expect($k['chuong'])->toBe(DB::table('course_chapters')->where('level', 1)->where('status', 'published')->count())
        ->and($k['chuong'])->toBeGreaterThan(0)->and($k['chuong_ten_vi'])->toBe(0)->and($k['khoi_bo_trong'])->toBe([])
        ->and($k['cau'])->toBeGreaterThan(0)->and(SoatCap::khoa(2)['chuong'])->toBe(0);

    DB::table('exercises')->where('set_id', $khoi->exercise_set_id)->update(['status' => 'draft']);
    DB::table('course_chapters')->where('code', 'K01')->update(['free_access' => 1, 'title_vi' => 'Xin chào!']);
    $sau = SoatCap::khoa(1);

    expect($sau['khoi_bo_trong'])->toBe([$khoi->code])->and($sau['cau'])->toBeLessThan($k['cau'])
        ->and($sau['mo_cho_free'])->toBe(['K01'])->and($sau['chuong_ten_vi'])->toBe(1);
});

it('lệnh in số, ghi JSON; cấp lạ thì hỏng', function () {
    $json = tempnam(sys_get_temp_dir(), 'soat');
    $this->artisan('app:soat-cap', ['--cap' => ['a1'], '--json' => $json])->expectsOutputToContain('== A1')->assertExitCode(0)->run();

    expect(array_keys(json_decode((string) file_get_contents($json), true)))->toBe(['A1']);
    $this->artisan('app:soat-cap', ['--cap' => ['D9']])->expectsOutputToContain('Cấp lạ: D9')->assertExitCode(1);
});
