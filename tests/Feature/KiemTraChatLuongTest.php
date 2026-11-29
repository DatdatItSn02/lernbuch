<?php

use App\Models\ExerciseSet;
use App\Models\User;
use App\Support\QuanTri\KiemTraChatLuong;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G3 tuần 1, mục tự kiểm 5: trang Kiểm tra chất lượng. Mỗi mã đúng số với dữ liệu dựng sẵn (có dòng dính, có dòng không dính);
// nội dung nháp không bị đếm; thiếu content.edit thì 403.

beforeEach(function () {
    $this->seed();
    $m = $this->m = (new NoiDungThuSeeder)->tao()->taoLuyenTap()->taoG3();
    $bay = time();

    // Thẻ: das Brot mất mạo từ, die Zahl mất số nhiều (das Mehl có "–" là không có số nhiều, không tính); süß đổi loại tính từ / trạng từ.
    // der Teig là nháp: thiếu mạo từ và số nhiều cũng không tính.
    DB::table('cards')->where('id', $m->the['das Brot'])->update(['article' => null]);
    DB::table('cards')->where('id', $m->the['die Zahl'])->update(['forms' => '']);
    DB::table('cards')->where('id', $m->the['süß'])->update(['pos' => 'adj_adv']);
    DB::table('cards')->where('id', $m->the['der Teig'])->update(['article' => null, 'forms' => null, 'level' => null]);

    // Số câu đếm sẵn: đếm lại mọi bộ, rồi làm lệch một bộ
    foreach (DB::table('exercise_sets')->pluck('id') as $id) {
        ExerciseSet::demLaiCau((int) $id);
    }
    DB::table('exercise_sets')->where('id', $m->bo['pl-e'])->update(['item_count' => 99]);
    DB::table('exercise_sets')->where('id', $m->bo['bt-nhap'])->update(['item_count' => 99]);

    // Số thẻ của chủ đề nhỏ: 5, 12, 25; chủ đề đã ẩn không tính
    foreach (['t-banh.v' => 5, 't-banh.c' => 12, 't-so.v' => 25, 't-cu.v' => 0] as $ma => $n) {
        DB::table('topics')->where('id', $m->chuDe[$ma])->update(['card_count' => $n]);
    }
    // Chủ đề vừa "Đếm số" mất tên tiếng Anh
    DB::table('topics')->where('id', $m->chuDe['p2'])->update(['name_en' => '']);

    // Một bộ Ôn tập đã nối chủ đề (không tính); dx-v1-1A chưa nối
    DB::table('exercise_sets')->insert([
        'lang' => 'de', 'base_lang' => 'vi', 'slug' => 'dx-v2-2A', 'title' => '2A · Điền từ', 'title_en' => '2A · Fill in', 'section' => 'review',
        'topic_id' => $m->chuDe['t-so.v'], 'status' => 'published', 'sort' => 9020, 'created_at' => $bay, 'updated_at' => $bay,
    ]);
});

it('mỗi mã đúng số; mẫu tối đa 10 dòng, có liên kết sửa khi loại đó có trang sửa', function () {
    $ds = collect(KiemTraChatLuong::tatCa())->keyBy('ma');

    expect($ds->keys()->all())->toBe([
        'danh_tu_thieu_mao_tu', 'danh_tu_thieu_so_nhieu', 'the_chua_co_cap', 'the_loai_other', 'the_loai_adj_adv', 'cau_thieu_giai_thich',
        'bo_lech_so_cau', 'bai_chua_co_bo', 'chuong_trong', 'chu_de_duoi_10', 'chu_de_10_den_19', 'bo_on_tap_chua_noi',
        'thieu_ten_anh_chu_de', 'thieu_ten_anh_chuong', 'thieu_ten_anh_bo_bai', 'thieu_ten_anh_bai',
    ]);
    expect($ds->map(fn ($d) => $d['so'])->all())->toBe([
        'danh_tu_thieu_mao_tu' => 1,
        'danh_tu_thieu_so_nhieu' => 1,
        'the_chua_co_cap' => 1,          // süß (der Teig là nháp)
        'the_loai_other' => 22,          // 22 số đếm
        'the_loai_adj_adv' => 1,
        'cau_thieu_giai_thich' => 5,     // 2 câu dx-v1-1A, 3 câu pl-e (câu của bộ nháp không tính)
        'bo_lech_so_cau' => 1,           // pl-e (bt-nhap là nháp)
        'bai_chua_co_bo' => 5,           // a1-1, slang, g-B2-63, g-B2-62, g-A2-11 (tra-nhanh là bài tra cứu, g-A1-99 là nháp)
        'chuong_trong' => 1,             // A2-1
        'chu_de_duoi_10' => 1,
        'chu_de_10_den_19' => 1,
        'bo_on_tap_chua_noi' => 1,
        'thieu_ten_anh_chu_de' => 1,
        'thieu_ten_anh_chuong' => 1,     // A1-1
        'thieu_ten_anh_bo_bai' => 5,     // bt-LB3, dx-g1-1A, dx-v1-1A, pl-e, dich-vi
        'thieu_ten_anh_bai' => 5,        // g-A1-22, g-A1-23, a1-1, slang, g-A2-11
    ]);

    expect($ds['danh_tu_thieu_mao_tu']['mau'])->toBe([['nhan' => 'das Brot', 'url' => url('/admin/the/'.$this->m->the['das Brot'].'/edit')]])
        ->and($ds['the_loai_other']['mau'])->toHaveCount(KiemTraChatLuong::SO_MAU)
        ->and($ds['cau_thieu_giai_thich']['mau'][0]['url'])->toBe(url('/admin/bai-tap/'.$this->m->bo['dx-v1-1A'].'/edit'))
        ->and($ds['bo_lech_so_cau']['mau'])->toBe([['nhan' => 'Số nhiều: Thêm -e (pl-e)', 'url' => url('/admin/bai-tap/'.$this->m->bo['pl-e'].'/edit')]])
        ->and($ds['chuong_trong']['mau'])->toBe([['nhan' => 'A2-1 · Động từ khuyết thiếu (1 bài)', 'url' => null]])
        ->and($ds['chu_de_duoi_10']['mau'][0]['nhan'])->toBe('Bánh mì · bánh ngọt (banh-mi-tu-vung)')
        ->and($ds['chu_de_10_den_19']['mau'][0]['nhan'])->toBe('Ở tiệm bánh (o-tiem-banh-giao-tiep)')
        ->and($ds['bo_on_tap_chua_noi']['mau'][0]['nhan'])->toBe('1A · Điền từ vào chỗ trống (dx-v1-1A)')
        ->and($ds['thieu_ten_anh_chu_de']['mau'][0]['nhan'])->toBe('Đếm số (dem-so)')
        ->and($ds['thieu_ten_anh_chuong']['mau'])->toBe([['nhan' => 'A1-1 · Danh từ & mạo từ', 'url' => null]])
        ->and(array_column($ds['bai_chua_co_bo']['mau'], 'url'))->toContain(url('/admin/ngu-phap/'.$this->m->bai['g-A2-11'].'/edit'));
});

it('sửa cho hết lỗi thì số về 0', function () {
    DB::table('cards')->where('id', $this->m->the['das Brot'])->update(['article' => 'das']);
    DB::table('exercise_sets')->where('id', $this->m->bo['pl-e'])->update(['item_count' => 3]);
    DB::table('grammar_chapters')->where('code', 'A1-1')->update(['name_en' => 'Nouns & Articles']);
    $ds = collect(KiemTraChatLuong::tatCa())->keyBy('ma');

    expect($ds['danh_tu_thieu_mao_tu'])->toMatchArray(['so' => 0, 'mau' => []])
        ->and($ds['bo_lech_so_cau']['so'])->toBe(0)
        ->and($ds['thieu_ten_anh_chuong']['so'])->toBe(0);
});

it('trang cần content.edit: biên tập viên xem được, người học và nhân viên không có quyền thì 403', function () {
    $this->actingAs(nhanVien('content_editor'))->get('/admin/kiem-tra-chat-luong')->assertOk()
        ->assertSee('Kiểm tra chất lượng')->assertSee('Danh từ thiếu mạo từ')->assertSee('das Brot')
        ->assertSee('data-ma="chuong_trong"', false);

    $this->actingAs(User::factory()->create())->get('/admin/kiem-tra-chat-luong')->assertForbidden();
    $this->actingAs(nhanVien('support'))->get('/admin/kiem-tra-chat-luong')->assertForbidden();
});
