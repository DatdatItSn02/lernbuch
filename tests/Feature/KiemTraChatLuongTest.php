<?php

use App\Models\ExerciseSet;
use App\Models\User;
use App\Support\DichMay\KhoBanDich;
use App\Support\DichMay\NguonDich;
use App\Support\QuanTri\KiemTraChatLuong;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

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
        'danh_tu_thieu_mao_tu', 'danh_tu_thieu_so_nhieu', 'the_chua_co_cap', 'the_loai_other', 'the_loai_adj_adv', 'dong_tu_thieu_dang', 'cau_thieu_giai_thich',
        'bo_lech_so_cau', 'bai_chua_co_bo', 'chuong_trong', 'chu_de_duoi_10', 'chu_de_10_den_19', 'bo_on_tap_chua_noi',
        'thieu_ten_anh_chu_de', 'thieu_ten_anh_chuong', 'thieu_ten_anh_bo_bai', 'thieu_ten_anh_bai',
        'chuoi_chua_dich', 'ban_dich_chua_duyet', 'nguon_chua_ro_quyen',
    ]);
    expect($ds->except(['chuoi_chua_dich', 'ban_dich_chua_duyet', 'nguon_chua_ro_quyen'])->map(fn ($d) => $d['so'])->all())->toBe([
        'danh_tu_thieu_mao_tu' => 1,
        'danh_tu_thieu_so_nhieu' => 1,
        'the_chua_co_cap' => 1,          // süß (der Teig là nháp)
        'the_loai_other' => 22,          // 22 số đếm
        'the_loai_adj_adv' => 1,
        'dong_tu_thieu_dang' => 0,       // backen, zahlen, zählen đều có dạng từ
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

it('bản dịch: đếm chuỗi chưa dịch (nhớ 10 phút) và bản máy chưa duyệt, mẫu nối tới trang sửa', function () {
    $ds = collect(KiemTraChatLuong::tatCa())->keyBy('ma');
    $truoc = $ds['chuoi_chua_dich']['so'];

    expect($truoc)->toBe(count(NguonDich::canDich('en')))->toBeGreaterThan(0)
        ->and($ds['chuoi_chua_dich']['mau'])->toHaveCount(min($truoc, KiemTraChatLuong::SO_MAU))
        ->and(array_column($ds['chuoi_chua_dich']['mau'], 'url'))->each->toBeNull()
        ->and($ds['ban_dich_chua_duyet'])->toMatchArray(['so' => 0, 'mau' => []]);

    // Một bản chưa duyệt, một bản đã duyệt, một bản tiếng khác: chỉ bản đầu bị đếm là chưa duyệt
    $goc = NguonDich::canDich('en')[0]['text'];
    $bay = time();
    $id = DB::table('content_translations')->insertGetId(['lang' => 'en', 'src_hash' => KhoBanDich::khoa($goc), 'src_text' => $goc,
        'text' => 'EN', 'kind' => 'grammar_text', 'origin' => 'machine', 'created_at' => $bay, 'updated_at' => $bay]);
    DB::table('content_translations')->insert([
        ['lang' => 'en', 'src_hash' => KhoBanDich::khoa('đã duyệt'), 'src_text' => 'đã duyệt', 'text' => 'reviewed', 'kind' => 'tao_tay',
            'origin' => 'human', 'reviewed_at' => $bay, 'created_at' => $bay, 'updated_at' => $bay],
        ['lang' => 'xx', 'src_hash' => KhoBanDich::khoa('tiếng khác'), 'src_text' => 'tiếng khác', 'text' => 'x', 'kind' => 'tao_tay',
            'origin' => 'machine', 'reviewed_at' => null, 'created_at' => $bay, 'updated_at' => $bay],
    ]);

    $ds = collect(KiemTraChatLuong::tatCa())->keyBy('ma');
    expect($ds['chuoi_chua_dich']['so'])->toBe($truoc)   // còn nhớ
        ->and($ds['ban_dich_chua_duyet']['so'])->toBe(1)
        ->and($ds['ban_dich_chua_duyet']['mau'])->toBe([['nhan' => Str::limit($goc, 80), 'url' => url('/admin/ban-dich/'.$id.'/edit')]]);

    Cache::forget(KiemTraChatLuong::KHOA_CHUA_DICH);
    expect(collect(KiemTraChatLuong::tatCa())->keyBy('ma')['chuoi_chua_dich']['so'])->toBe($truoc - 1);
});

it('động từ chưa có dạng: thẻ động từ không dạng từ, không khớp bảng động từ thì tính; có dạng hay khớp nguyên mẫu thì không', function () {
    $m = $this->m;
    $tim = fn () => collect(KiemTraChatLuong::tatCa())->firstWhere('ma', 'dong_tu_thieu_dang');

    $m->themThe('t-so.v', 'lesen', 'verb', null, 1, 1, 1, ['vi' => 'đọc']);           // khớp nguyên mẫu "lesen"
    $m->themThe('t-so.v', 'anrufen', 'sepverb', '', 1, 1, 1, ['vi' => 'gọi điện']);  // khớp "anrufen"
    $mo = $m->themThe('t-so.v', 'öffnen', 'verb', null, 1, 1, 1, ['vi' => 'mở']);              // không có ở đâu
    $tach = $m->themThe('t-so.v', 'aufmachen', 'sepverb', '', 1, 1, 1, ['vi' => 'mở ra']);      // không có ở đâu
    $m->themThe('t-so.v', 'schließen', 'verb', 'er schließt · hat geschlossen', 1, 1, 1, ['vi' => 'đóng']);
    $m->themThe('t-so.v', 'Lesen', 'noun', null, 1, 1, 1, ['vi' => 'việc đọc']);               // không phải động từ
    $m->themThe('t-so.v', 'kochen', 'verb', null, 1, 1, 1, ['vi' => 'nấu'], trangThai: 'draft');

    expect($tim()['so'])->toBe(2)
        ->and($tim()['mau'])->toBe([
            ['nhan' => 'öffnen', 'url' => url('/admin/the/'.$mo.'/edit')],
            ['nhan' => 'aufmachen', 'url' => url('/admin/the/'.$tach.'/edit')],
        ]);

    DB::table('verbs')->where('infinitive', 'lesen')->update(['status' => 'draft']);
    expect($tim()['so'])->toBe(3);
});

it('nguồn chưa rõ quyền (G3 tuần 8): đếm thẻ và bài đang hiện có nguồn unknown, forbidden hoặc không ghi nguồn; nguồn được phép, nháp, đã xoá thì không', function () {
    $tim = fn () => collect(KiemTraChatLuong::tatCa())->firstWhere('ma', 'nguon_chua_ro_quyen');
    $duoc = (int) DB::table('content_sources')->where('code', 'own')->value('id');
    $chuaRo = DB::table('content_sources')->insertGetId(['code' => 'chua-ro', 'name' => 'Chưa rõ', 'commercial_use' => 'unknown', 'created_at' => time()]);
    $cam = DB::table('content_sources')->insertGetId(['code' => 'cam', 'name' => 'Cấm', 'commercial_use' => 'forbidden', 'created_at' => time()]);

    // Mọi thẻ và bài về nguồn được phép: không còn gì
    DB::table('cards')->update(['source_id' => $duoc]);
    DB::table('grammar_lessons')->update(['source_id' => $duoc]);
    expect($tim()['so'])->toBe(0)->and($tim()['mau'])->toBe([]);

    $m = $this->m;
    DB::table('cards')->where('id', $m->the['das Brot'])->update(['source_id' => $chuaRo]);
    DB::table('cards')->where('id', $m->the['die Zahl'])->update(['source_id' => $cam]);
    DB::table('cards')->where('id', $m->the['süß'])->update(['source_id' => null]);
    DB::table('cards')->where('id', $m->the['der Teig'])->update(['source_id' => $chuaRo]); // nháp: không tính
    $bai = (int) DB::table('grammar_lessons')->where('status', 'published')->whereNull('deleted_at')->orderBy('id')->value('id');
    DB::table('grammar_lessons')->where('id', $bai)->update(['source_id' => $cam]);

    $d = $tim();
    expect($d['so'])->toBe(4)
        ->and(array_column($d['mau'], 'nhan'))->toContain('das Brot', 'die Zahl', 'süß')
        ->and($d['mau'][3]['url'])->toBe(url('/admin/ngu-phap/'.$bai.'/edit'));

    DB::table('cards')->where('id', $m->the['das Brot'])->update(['deleted_at' => time()]);
    expect($tim()['so'])->toBe(3);
});
