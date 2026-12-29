<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\DailyPhotoWord;
use App\Models\User;
use App\Support\AnhNgay\AnhNgay;
use App\Support\Chang;
use App\Support\TaiKhoan\TranDangKy;
use App\Support\TrangChu;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

// Giao diện L, đợt 2: trang chủ mới (trang-chu-l.blade.php), từ đợt 9 là trang chủ duy nhất; trang tài khoản, trang công khai thêm lớp lb-*.
// Đợt 15 (docs/viec-giao-dien-l-dot-15.md): sáu khối, thẻ lật từ ảnh của ngày, lộ trình, kỹ năng có số thật.
// 27/12/2026 (docs/viec-trang-cong-khai.md): lộ trình là bậc thang ảnh, không còn mã chương; kỹ năng là một câu, mỗi kỹ năng một cách học.

const ANH_TRANG_CHU_L = 'anh/trang-chu-l.jpg';
const H1_L_VI = 'Sáng mai ở Đức, bạn sẽ nói gì?';

beforeEach(function () {
    $this->seed();
    Cache::forget(TrangChu::KHOA_NHO);
    config(['app.xem_thu' => false]);
    batCongKhai();
});

afterEach(function () {
    @unlink(public_path(ANH_TRANG_CHU_L));
});

/** GET với cookie tiếng (đợt 9: chỉ còn giao diện L, tham số giao diện giữ để không phải đổi các lời gọi cũ). */
function moTrangL(object $test, string $duong, ?string $giaoDien = 'l', string $tieng = 'vi'): string
{
    $test->withUnencryptedCookie('ngon_ngu', $tieng);

    return (string) $test->get($duong)->assertOk()->getContent();
}

function h1Cua(string $html): string
{
    preg_match('/<h1[^>]*>(.*?)<\/h1>/s', $html, $m);

    return trim(html_entity_decode(strip_tags($m[1] ?? '')));
}

it('trang chủ L: dòng Bản, canonical, hreflang; không ảnh của ngày thì ảnh bìa k04 và ba thẻ dự phòng; bốn câu trả lời cho trình đọc', function () {
    config(['app.release' => '20261211000000-abc1234']);
    $html = moTrangL($this, '/');
    $so = TrangChu::soLieu();

    expect($html)->toMatch('/<html[^>]*\sdata-skin="l"/')
        ->and(h1Cua($html))->toBe(H1_L_VI)
        ->and($html)->toContain('lb-logo')
        ->not->toContain('data-so-lieu')->not->toContain('Có gì trong sổ')
        ->not->toContain('Cài lên điện thoại như một app')->not->toContain('Tiếng Việt hoặc English')
        // Ảnh đầu trang dự phòng và ba thẻ trên ảnh k04
        ->toMatch('/<header class="lb-tc-dau">\s*<img src="[^"]*anh\/bia\/k04-1200\.jpg"/')
        ->toContain("--anh: url('".asset('anh/bia/k04-1200.jpg')."')")
        ->toContain('<h2 id="h-tu">Ba từ trong một tấm ảnh</h2>')
        ->toContain('<span class="text-die">die</span> Zimtschnecke')
        ->toContain('<strong>bánh cuộn quế</strong>')
        ->toContain('background-position: 96% 74%')
        // Hai câu giới thiệu cạnh thẻ và dải nhịp ôn đã bỏ (người dùng 28/12)
        ->not->toContain('thẻ như thế')->not->toContain('lb-tc-nhip')
        // Dòng chạy chữ ẩn với trình đọc, bốn câu đọc được trong danh sách
        ->toMatch('/<div class="lb-tc-tra[^"]*"[^>]*aria-hidden="true"[^>]*data-cau="/')
        ->toContain('<li><span lang="de">Wo ist der Bahnhof?</span> Nhà ga ở đâu?</li>')
        ->toMatch('/<div class="lb-tc-bang" aria-hidden="true" lang="de">/')
        ->toContain('Bản 20261211000000-abc1234')
        ->toContain('<link rel="canonical" href="'.url('/').'">')
        ->toContain('hreflang="x-default"')
        ->toContain('hreflang="vi"')
        ->toContain('hreflang="en"')
        ->toContain('<meta name="theme-color" content="#161a25">');
    expect(substr_count($html, 'class="lb-tc-the"'))->toBe(3);
});

it('/en và /vi với cookie L: đúng tiếng', function () {
    $en = moTrangL($this, '/en', 'l', 'vi');
    expect(h1Cua($en))->toBe('Tomorrow morning in Germany, what will you say?')->and($en)->toContain('<html lang="en" data-skin="l">');

    $vi = moTrangL($this, '/vi', 'l', 'en');
    expect(h1Cua($vi))->toBe(H1_L_VI)->and($vi)->toContain('<html lang="vi" data-skin="l">');
});

it('đăng nhập bật, còn chỗ: Tạo tài khoản và Đăng nhập, không có Xem thử', function () {
    $html = moTrangL($this, '/');
    expect($html)->toContain('href="'.route('register').'"')->toContain('Tạo tài khoản')
        ->toContain('href="'.route('login').'"')->not->toContain('Xem thử ngay')->not->toContain('data-du-cho');
});

it('đủ trần đăng ký: câu báo đủ chỗ thay nút Tạo tài khoản; vẫn có Đăng nhập', function () {
    DB::table('settings')->upsert([['name' => TranDangKy::TEN, 'value' => json_encode(1), 'is_secret' => 0, 'updated_at' => time()]], ['name'], ['value']);
    User::factory()->create(['email' => 'that@gmail.com']);

    $html = moTrangL($this, '/');
    expect($html)->toContain('data-du-cho')->toContain(e(__('auth.beta_du_cho', [], 'vi')))
        ->not->toContain('href="'.route('register').'"')->toContain('href="'.route('login').'"');
});

it('đăng nhập tắt (xem thử): Xem thử ngay vào app, không có link đăng nhập', function () {
    config(['app.xem_thu' => true]);
    $html = moTrangL($this, '/');
    expect($html)->toContain('Xem thử ngay')->toContain('href="'.route('app').'"')
        ->not->toContain('href="'.route('login').'"')->not->toContain('href="'.route('register').'"');
});

it('người học đã đăng nhập: Mở app học; khách xem thử không tính là đã đăng nhập', function () {
    $this->actingAs(User::factory()->create());
    expect(moTrangL($this, '/'))->toContain('Mở app học')->not->toContain('Tạo tài khoản');

    config(['app.xem_thu' => true]);
    $this->actingAs(KhachXemThu::khach());
    expect(moTrangL($this, '/'))->toContain('Xem thử ngay')->not->toContain('Mở app học');
});

it('có file ảnh nền tuỳ chọn (không có ảnh của ngày): ảnh đầu trang là file đó, alt rỗng', function () {
    @mkdir(public_path('anh'), 0777, true);
    file_put_contents(public_path(ANH_TRANG_CHU_L), 'jpg');

    $html = moTrangL($this, '/');
    expect($html)->toMatch('/<header class="lb-tc-dau">\s*<img src="'.preg_quote(asset(ANH_TRANG_CHU_L), '/').'" alt=""/');
});

it('trang đăng nhập và trang công khai có lớp lb-dau, lb-logo, lb-vo', function (?string $giaoDien) {
    foreach (['/dang-nhap', '/vi/grammatik'] as $duong) {
        $html = moTrangL($this, $duong, $giaoDien);
        expect($html)->toMatch('/<header class="lb-dau[ "]/')->toContain('lb-logo')->toContain('lb-vo');
    }
})->with(['l', null]);

it('mọi chuỗi __() của trang chủ L có bản tiếng Anh', function () {
    $en = json_decode((string) file_get_contents(lang_path('en.json')), true);
    preg_match_all("/__\\(\\s*'((?:[^'\\\\]|\\\\.)*)'/", (string) file_get_contents(resource_path('views/trang-chu-l.blade.php')), $m);
    $thieu = array_values(array_filter(array_map('stripslashes', $m[1]), fn (string $c) => ! (str_contains($c, '.') && ! str_contains($c, ' ')) && ! isset($en[$c])));

    expect(count($m[1]))->toBeGreaterThan(15)->and($thieu)->toBe([]);
});

it('có ảnh của ngày: ảnh nền ba cỡ, điểm giữ, danh sách từ tiếng Đức; tiếng Anh thì nghĩa tiếng Anh', function () {
    $anh = taoAnhNgay(['title_vi' => 'Rặng cây', 'title_en' => 'Trees', 'focus_x' => 62, 'focus_y' => 40], 0);
    DailyPhotoWord::query()->create(['photo_id' => $anh->id, 'sort' => 0, 'front' => 'der Nebel', 'meaning_vi' => 'sương mù', 'meaning_en' => 'fog']);
    DailyPhotoWord::query()->create(['photo_id' => $anh->id, 'sort' => 1, 'front' => 'der Baum', 'meaning_vi' => 'cái cây', 'meaning_en' => 'tree']);

    $html = moTrangL($this, '/');
    expect($html)->toMatch('/srcset="[^"]*-480\.jpg 480w, [^"]*-960\.jpg 960w, [^"]*-1920\.jpg 1920w"/')
        ->toContain('object-position: 62% 40%')
        ->toContain('data-tu-anh')
        // Đợt 15: từ của ảnh thành thẻ lật, góc cận theo x, y của từ (cột mặc định 50)
        ->toMatch("/--anh: url\('[^']*-960\.jpg'\)/")
        ->toContain('<h2 id="h-tu">2 từ trong tấm ảnh hôm nay</h2>')
        ->toContain('<span class="text-der">der</span> Nebel')
        ->toContain('<strong>sương mù</strong>')
        ->toContain('<strong>cái cây</strong>')
        ->toContain('background-position: 50% 50%')
        ->not->toContain('<span class="text-die">die</span> Zimtschnecke');

    $en = moTrangL($this, '/', 'l', 'en');
    expect($en)->toContain('<strong>fog</strong>')->toContain('2 words in today&#039;s photo');
});

it('thẻ từ của ảnh: từ dài nhỏ chữ lại theo hai mức để không bị cắt rời cuối từ, từ thường thì giữ cỡ', function () {
    $anh = taoAnhNgay([], 3);
    foreach (['der See', 'der Sonnenstrahl', 'der Heißluftballon'] as $i => $tu) {
        DailyPhotoWord::query()->where('photo_id', $anh->id)->where('sort', $i)->update(['front' => $tu]);
    }
    preg_match_all('/class="lb-tc-mat-chu">\s*<b lang="de"([^>]*)>(.*?)<\/b>/s', moTrangL($this, '/'), $m);
    $co = array_combine(array_map(fn (string $b) => strip_tags($b), $m[2]), array_map(fn (string $x) => preg_replace('/\D/', '', $x), $m[1]));
    expect($co['der See'])->toBe('')->and($co['der Sonnenstrahl'])->toBe('1')->and($co['der Heißluftballon'])->toBe('2');
});

it('ảnh của ngày: tối đa bốn thẻ, từ chính đứng đầu, góc cận theo x, y của từ; một từ thì tiêu đề số ít', function () {
    $anh = taoAnhNgay([], 6);
    // Nhãn đặt cạnh vật (label_x, label_y) không đổi góc cận: thẻ vẫn phóng vào tâm vật
    DailyPhotoWord::query()->where('photo_id', $anh->id)->where('sort', 4)->update(['is_main' => true, 'label_x' => 70, 'label_y' => 71]);

    $html = moTrangL($this, '/');
    preg_match_all('/class="lb-tc-mat-chu">\s*<b lang="de"[^>]*>(.*?)<\/b>/s', $html, $m);
    expect(substr_count($html, 'class="lb-tc-the"'))->toBe(4)
        ->and(array_map(fn (string $b) => strip_tags($b), $m[1]))->toBe(['das Wort4', 'das Wort0', 'das Wort1', 'das Wort2'])
        ->and($html)->toContain('background-position: 14% 24%')->toContain('<span class="text-das">das</span> Wort4')
        ->not->toContain('background-position: 70% 71%')
        ->toContain('<h2 id="h-tu">4 từ trong tấm ảnh hôm nay</h2>');

    DailyPhotoWord::query()->where('photo_id', $anh->id)->where('sort', '>', 0)->delete();
    AnhNgay::xoaNho();
    expect(moTrangL($this, '/'))->toContain('<h2 id="h-tu">Một từ trong tấm ảnh hôm nay</h2>');
});

/** Thêm chương khoá học thử (không khoá ngoại: course_id tuỳ ý). */
function chuongThu(string $code, int $level, string $title, string $status = 'published', int $sort = 0): void
{
    DB::table('course_chapters')->insert(['course_id' => 900, 'code' => $code, 'level' => $level, 'title_de' => $title,
        'status' => $status, 'sort' => $sort, 'created_at' => time(), 'updated_at' => time()]);
    Cache::forget(TrangChu::KHOA_NHO);
}

/** Các bậc của lộ trình: cấp, và bậc nào đang chọn sẵn. @return array{0: list<string>, 1: list<string>} */
function bacLoTrinh(string $html): array
{
    preg_match('/<fieldset class="lb-bac [^"]*\blb-tc-bac".*?<\/fieldset>/s', $html, $m);
    preg_match_all('/<input type="radio" name="chang" value="(\d)"[^>]*>/', $m[0] ?? '', $o);
    preg_match_all('/<input type="radio" name="chang" value="(\d)"[^>]*\schecked/', $m[0] ?? '', $chon);

    return [$o[1], $chon[1]];
}

it('lộ trình: mỗi cấp có chương là một bậc ảnh, thấp trước cao sau, chọn sẵn bậc đầu; không còn mã hay tên chương; chương nháp không tính', function () {
    DB::table('course_chapters')->delete();
    chuongThu('K13', 2, 'Unterwegs', sort: 13);
    chuongThu('K02', 1, 'Familie', sort: 2);
    chuongThu('K01', 1, 'Hallo!', sort: 1);
    chuongThu('K40', 4, 'Politik', sort: 40);
    chuongThu('K70', 6, 'Nháp', 'draft', 70);

    expect(TrangChu::soLieu())->toMatchArray(['chuong' => 4, 'capCao' => 4, 'caps' => [1, 2, 4], 'dau' => 'Hallo!']);

    $html = moTrangL($this, '/');
    expect(bacLoTrinh($html))->toBe([['1', '2', '4'], ['1']])
        ->and($html)->toContain('<h2 id="h-lo" data-hien>Càng lên cao, càng nói được nhiều</h2>')
        ->toContain('Lộ trình tiếng Đức từ A1 đến B2.')
        ->toContain('Bắt đầu ở đây')
        ->toContain('Chương đầu tiên: <span lang="de">„Hallo!“</span>')
        // Người dùng 27/12/2026: bỏ K01, K02… ở lộ trình; tên chương cũng không còn (chương đầu chỉ ở khối kết)
        ->not->toMatch('/\bK\d{2}\b/')->not->toContain('Familie')->not->toContain('Unterwegs')->not->toContain('Politik')->not->toContain('Nháp');

    // Mỗi bậc có việc làm được, câu tiếng Đức, nghĩa, nút nghe, và ô chọn trỏ tới đoạn đó cho trình đọc màn hình
    foreach ([1, 2, 4] as $cap) {
        expect($html)->toContain('id="chang-'.$cap.'"')->toContain('aria-describedby="chang-'.$cap.'"')
            ->toContain('<h3>'.e(Chang::viec($cap)).'</h3>')
            ->toContain('<p class="lb-tc-cau" lang="de">'.e(Chang::CAU[$cap]).'</p>')
            ->toContain('<p class="lb-tc-dich">'.e(Chang::dich($cap)).'</p>')
            ->toContain('data-nghe="'.Chang::amThanh(Chang::CAU[$cap]).'"');
    }
    expect($html)->not->toContain('id="chang-3"')->not->toContain(e(Chang::CAU[6]));

    expect(moTrangL($this, '/', 'l', 'en'))->toContain('The higher you climb, the more you can say')->toContain('Start here')
        ->toContain('A coffee, please!')->not->toContain('Cho tôi một cà phê!');
});

it('lộ trình: chỉ có chương A1 thì một bậc, câu không ghi cấp; không có chương thì không có khối, khối kết dự phòng', function () {
    DB::table('course_chapters')->delete();
    chuongThu('K01', 1, 'Hallo!', sort: 1);
    $html = moTrangL($this, '/');
    expect(bacLoTrinh($html))->toBe([['1'], ['1']])->and($html)->toContain('Mỗi ngày một bài tiếng Đức ngắn');

    DB::table('course_chapters')->delete();
    Cache::forget(TrangChu::KHOA_NHO);
    $html = moTrangL($this, '/');
    expect($html)->not->toContain('id="h-lo"')->not->toContain('name="chang"')
        ->toContain('<h2 id="h-ket">')->toContain('Bắt đầu từ hôm nay');
});

it('khối kết: ảnh đỉnh núi đủ ba cỡ, điểm giữ lấy từ bia.json; mọi ảnh bìa của trang đều có file', function () {
    $html = moTrangL($this, '/');
    $bia = TrangChu::bia('dinh-nui');
    preg_match('/<section class="lb-tc-ket"[^>]*>\s*<img ([^>]+)>/', $html, $m);
    expect($bia)->not->toBeNull()
        ->and($m[0] ?? '')->toContain('background-color: '.$bia['mau'])
        ->toContain('object-position: '.$bia['focus'][0].'% '.$bia['focus'][1].'%')
        ->toContain(asset('anh/bia/dinh-nui-1920.jpg').' 1920w')->toContain('loading="lazy"');

    preg_match_all('/anh\/bia\/[a-z0-9-]+\.jpg/', $html, $anh);
    $anh = array_values(array_unique($anh[0]));
    expect($anh)->toContain('anh/bia/dinh-nui-600.jpg', 'anh/bia/dinh-nui-1200.jpg', 'anh/bia/dinh-nui-1920.jpg')
        ->and(array_values(array_filter($anh, fn (string $t) => ! is_file(public_path($t)))))->toBe([])
        // Tên ảnh sai: không có thông tin, trang tự bỏ màu nền
        ->and(TrangChu::bia('khong-co'))->toBeNull();
});

/** Các kỹ năng đang bày: mã theo thứ tự. @return list<string> */
function kyNangBay(string $html): array
{
    preg_match_all('/<input type="radio" name="ky" value="([a-z-]+)"/', $html, $m);

    return $m[1];
}

it('kỹ năng: một câu, chỉ các kỹ năng đang có nội dung, tiêu đề ghi đúng số cách; dưới ba thì ẩn cả khối', function () {
    foreach (['listening_clips', 'reading_texts', 'writing_tasks', 'speaking_sentences', 'grammar_lessons', 'exercises'] as $bang) {
        DB::table($bang)->update(['status' => 'draft']);
    }
    Cache::forget(TrangChu::KHOA_NHO);
    expect(moTrangL($this, '/'))->not->toContain('data-ky-nang')->not->toContain('id="h-kn"');

    DB::table('grammar_lessons')->limit(2)->update(['status' => 'published']);
    DB::table('exercises')->limit(3)->update(['status' => 'published']);
    Cache::forget(TrangChu::KHOA_NHO);
    expect(moTrangL($this, '/'))->not->toContain('data-ky-nang');

    $docId = DB::table('reading_texts')->value('id');
    if ($docId === null) {
        $this->markTestSkipped('dữ liệu mẫu không có bài đọc');
    }
    DB::table('reading_texts')->where('id', $docId)->update(['status' => 'published', 'deleted_at' => null]);
    Cache::forget(TrangChu::KHOA_NHO);
    $html = moTrangL($this, '/');
    expect(TrangChu::soLieu()['doc'])->toBe(1)
        ->and($html)->toContain('<h2 id="h-kn" data-hien>Một câu, ba cách học</h2>')
        ->and(kyNangBay($html))->toBe(['doc', 'ngu-phap', 'bai-tap'])
        // Kỹ năng không bày thì cũng không có phần việc của nó
        ->and($html)->not->toContain('data-ky="nghe"')->not->toContain('data-ky="noi"')->not->toContain('data-ky="viet"');
});

it('kỹ năng: đủ sáu thì mỗi kỹ năng một phần việc; câu vẽ từng từ là hình, trình đọc nghe câu trọn; đáp án đúng là einen', function () {
    DB::table('listening_clips')->update(['status' => 'published', 'deleted_at' => null, 'owner_user_id' => null]);
    foreach (['reading_texts', 'writing_tasks', 'speaking_sentences', 'grammar_lessons', 'exercises'] as $bang) {
        DB::table($bang)->update(['status' => 'published', 'deleted_at' => null]);
    }
    Cache::put(TrangChu::KHOA_NHO, array_replace(TrangChu::MAC_DINH, ['the' => 9, 'bai' => 1, 'cau' => 1, 'nghe' => 1, 'doc' => 1, 'viet' => 1, 'noi' => 1]), 259200);

    // Ngày có câu bánh cuộn quế (CauKyNang::soCua = 0); câu đổi theo ngày
    $this->travelTo(Carbon::parse('2026-12-31 05:00:00', 'UTC'));
    $html = moTrangL($this, '/');
    expect(kyNangBay($html))->toBe(['nghe', 'doc', 'ngu-phap', 'bai-tap', 'viet', 'noi'])
        ->and($html)->toContain('Một câu, sáu cách học')
        ->toMatch('/<p class="sr-only"><span lang="de">Ich nehme eine Zimtschnecke und einen Kaffee\.<\/span> Cho tôi một bánh cuộn quế/')
        ->toMatch('/<p class="lb-tc-loi" lang="de" aria-hidden="true">/')
        ->toContain('data-theo-chu')->toContain('data-dao')->toContain('data-cham')
        ->toContain('<p class="p-einen" role="status">Đúng rồi. Kaffee là der, nên ở đây là „einen“.</p>');
    preg_match_all('/<input type="radio" name="dap" value="(\w+)"/', $html, $dap);
    preg_match_all('/data-luc="(\d+)"/', $html, $luc);
    $moc = array_map('intval', $luc[1]);
    $tang = $moc;
    sort($tang);
    expect($dap[1])->toBe(['ein', 'eine', 'einen'])->and($moc)->toHaveCount(7)->toBe($tang);

    expect(moTrangL($this, '/', 'l', 'en'))->toContain('One sentence, six ways to learn it')->toContain('>cinnamon roll<')->not->toContain('>bánh cuộn quế<');

    // Hôm sau là câu khác, ảnh khác
    $this->travelTo(Carbon::parse('2027-01-01 05:00:00', 'UTC'));
    expect(moTrangL($this, '/'))->toContain('Ich sehe eine Kirche und einen Berg.')->toContain('Đúng rồi. Berg là der, nên ở đây là „einen“.')->toContain('ls-a2-12-1200.jpg')
        ->not->toContain('Ich nehme eine Zimtschnecke');
});

it('nhớ đệm số liệu dạng cũ (chỉ the, bai, cau) không làm trang chủ lỗi: khoá mới, thiếu khoá thì lấy 0', function () {
    Cache::put('trang-chu.so-lieu', ['the' => 5, 'bai' => 1, 'cau' => 2], 3600);
    Cache::put(TrangChu::KHOA_NHO, ['the' => 5, 'bai' => 1, 'cau' => 2], 3600);

    expect(TrangChu::soLieu())->toMatchArray(['the' => 5, 'nghe' => 0, 'chuong' => 0, 'caps' => [], 'dau' => ''])
        ->and(TrangChu::KHOA_NHO)->not->toBe('trang-chu.so-lieu');
    expect(h1Cua(moTrangL($this, '/')))->toBe(H1_L_VI);

    Cache::put(TrangChu::KHOA_NHO, 'hỏng', 3600);
    expect(TrangChu::soLieu()['the'])->toBe(0);
});
