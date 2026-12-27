<?php

use App\Support\CongKhai\MucLucNguPhap;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G5 tuần 2, mục tự kiểm 7: trang bài ngữ pháp và mục lục công khai; bài chưa hiện đủ không lộ phần sau phần mở đầu.
// 27/12/2026 (docs/viec-trang-cong-khai.md): mục lục có ô tìm, tám chủ đề, bậc thang chặng; trang bài có các phần của bài và nút vào app.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao()->taoLuyenTap()->taoBanDich();
    batCongKhai();
});

function hienDu(string $slug, bool $du): void
{
    DB::table('grammar_lessons')->where('slug', $slug)->update(['is_public' => $du ? 1 : 0]);
}

it('bài hiện đủ: mọi khối, bảng có th scope, hộp Nhắc lại, Bài sau; không có câu phần mở đầu', function () {
    hienDu('g-A1-22', true);

    $r = $this->get('/vi/grammatik/g-A1-22')->assertOk();
    expect((string) $r->getContent())->toMatch('/<h1\s+lang="de"/');
    $r->assertSee('Genus: der, die, das')
        ->assertSee('Nominativ')->assertSee('giống trung')->assertSee('scope="col"', false)->assertSee('scope="row"', false)
        ->assertSee('Nhắc lại')->assertSee('der Tisch, die Lampe')->assertSee('Das Brot ist frisch.')->assertSee('Bánh mì còn tươi.')
        ->assertSee('Bài sau')->assertSee(url('/vi/grammatik/g-A1-23'), false)
        // Đủ bài: mọi phần là link nhảy tới tiêu đề của nó, nút mời làm bài tập
        ->assertSee('<a href="#phan-2">Bảng mạo từ</a>', false)->assertSee('Làm bài tập trong app')
        ->assertDontSee('data-mo-dau', false)->assertDontSee('Bản dịch máy, chưa duyệt.');
});

it('link Bài sau theo tiếng của trang: bài có tên tiếng Việt thì trang tiếng Việt dùng tên đó', function () {
    hienDu('g-A1-22', true);
    DB::table('grammar_lessons')->where('slug', 'g-A1-23')->update(['title' => 'K05C · Ordinal numbers', 'title_de' => null, 'title_en' => 'K05C · Ordinal numbers', 'title_vi' => 'K05C · Số thứ tự']);

    $this->get('/vi/grammatik/g-A1-22')->assertOk()->assertSee('Số thứ tự')->assertDontSee('Ordinal numbers');
    $this->get('/en/grammatik/g-A1-22')->assertOk()->assertSee('Ordinal numbers')->assertDontSee('Số thứ tự');
});

it('bài chưa hiện đủ: chỉ phần mở đầu, nội dung phần sau không có trong HTML ở cả hai tiếng; chỉ tên phần còn lại, nút vào đúng bài trong app', function (string $tieng, string $nut) {
    hienDu('g-A1-22', false);
    $html = (string) $this->get("/{$tieng}/grammatik/g-A1-22")->assertOk()->assertSee($nut)->assertSee('data-mo-dau', false)->getContent();

    expect($html)->not->toContain('Nominativ')->not->toContain('giống trung')->not->toContain('der Tisch, die Lampe')->not->toContain('Always learn a noun')
        ->toContain('Das Brot ist frisch.')->toContain('href="'.url('/app/ngu-phap/g-A1-22').'"')
        // Tên phần còn lại chỉ là chữ, không phải link tới chỗ không có
        ->toMatch('/<li><span>Bảng mạo từ<span class="sr-only">/')->not->toContain('href="#phan-2"')->not->toContain('id="phan-2"');
})->with([
    'vi' => ['vi', 'Đọc tiếp trong app'],
    'en' => ['en', 'Keep reading in the app'],
]);

it('bản tiếng Anh: nhãn bản dịch máy khi khối đang hiện có bản chưa duyệt; khối chưa dịch có lang="vi"', function () {
    hienDu('g-A1-22', true);
    $this->get('/en/grammatik/g-A1-22')->assertOk()
        ->assertSee('Machine translation, not yet reviewed.')->assertSee('Always learn a noun together with its article')
        ->assertSee('Examples')->assertSee('The bread is fresh.');
    expect((string) $this->get('/en/grammatik/g-A1-22')->getContent())->toMatch('/<h2 id="phan-2"\s+lang="vi"[^>]*>Bảng mạo từ</');

    // Khối có bản chưa duyệt (recap) nằm trong phần bị cắt: không có nhãn
    hienDu('g-A1-22', false);
    $this->get('/en/grammatik/g-A1-22')->assertOk()->assertDontSee('Machine translation, not yet reviewed.');
});

it('bài nháp, bài đã xoá, bài có nguồn không được phép: 404, không có trong mục lục và sitemap', function () {
    $nguon = (int) DB::table('content_sources')->insertGetId(['code' => 'thu-cam', 'name' => 'Cấm', 'commercial_use' => 'forbidden', 'created_at' => time()]);
    DB::table('grammar_lessons')->where('slug', 'slang')->update(['deleted_at' => time()]);
    DB::table('grammar_lessons')->where('slug', 'a1-1')->update(['source_id' => $nguon]);

    foreach (['g-A1-99', 'slang', 'a1-1', 'khong-co'] as $slug) {
        $this->get("/vi/grammatik/{$slug}")->assertNotFound();
    }

    $mucLuc = (string) $this->get('/vi/grammatik')->assertOk()->getContent();
    $sitemap = (string) $this->get('/sitemap-trang.xml')->assertOk()->getContent();

    foreach (['g-A1-99', 'grammatik/slang', 'a1-1'] as $chu) {
        expect($mucLuc)->not->toContain($chu)->and($sitemap)->not->toContain($chu);
    }
    expect($mucLuc)->toContain('g-A1-22')->toContain('g-A1-23')->and($sitemap)->toContain(url('/en/grammatik/g-A1-23'));
});

it('mục lục: ô tìm, tám chủ đề có mẫu câu, bài theo cấp, bài không thuộc chương ở nhóm cuối; hai tiếng', function () {
    $html = (string) $this->get('/vi/grammatik')->assertOk()
        ->assertSee('<h1>Ngữ pháp tiếng Đức</h1>', false)
        ->assertSeeInOrder(['Genus: der, die, das', 'Plural', 'Chuyên đề và tra cứu', 'Nền tảng'], false)
        ->assertSee('hreflang="en" href="'.url('/en/grammatik').'"', false)
        ->assertDontSee('noindex', false)->getContent();
    preg_match_all('/href="[^"]*\?thema=([a-z]+)"/', $html, $m);
    expect($m[1])->toBe(array_keys(MucLucNguPhap::CHU_DE))
        ->and($html)->toMatch('/<form action="[^"]*\/vi\/grammatik" method="get" role="search"/')
        // Dữ liệu mẫu chỉ có một cấp: không bày bậc thang một bậc
        ->not->toContain('name="chang"');

    $this->get('/en/grammatik')->assertOk()->assertSee('German grammar')->assertSee('Special topics and reference')->assertSee('Articles and gender');
});

it('mục lục nhiều cấp: bậc thang chọn chặng, chọn sẵn chặng đầu, mỗi chặng một danh sách, mọi link bài vẫn có trong HTML', function () {
    DB::table('grammar_lessons')->where('slug', 'g-A1-23')->update(['level' => 3]);
    $html = (string) $this->get('/vi/grammatik')->assertOk()->getContent();
    preg_match_all('/<input type="radio" name="chang" value="(\d)"/', $html, $o);

    expect($o[1])->toBe(['1', '3'])->and($html)->toContain('class="lb-ck-cap" data-cap="1"')->toContain('class="lb-ck-cap" data-cap="3"')
        ->toContain('aria-describedby="hoc-3"')->toContain('id="hoc-3"')
        ->toContain('/vi/grammatik/g-A1-22"')->toContain('/vi/grammatik/g-A1-23"');
});

it('tìm: chữ khớp thì chỉ hiện bài khớp, trang không cho máy tìm kiếm ghi; không khớp thì báo và bày lại chủ đề; chữ lạ không chèn được mã', function () {
    $this->get('/vi/grammatik?q=Plural')->assertOk()->assertSee('Bài có „Plural“')->assertSee('g-A1-23')->assertDontSee('g-A1-22')
        ->assertSee('<meta name="robots" content="noindex, follow">', false)
        ->assertSee('<link rel="canonical" href="'.url('/vi/grammatik').'">', false)
        ->assertSee('value="Plural"', false)->assertDontSee('?thema=', false);

    // Chủ đề, chữ tiếng Việt không dấu hay có dấu đều ra bài về mạo từ và giống
    foreach (['?thema=artikel', '?q=m%E1%BA%A1o%20t%E1%BB%AB', '?q=mao%20tu', '?q=%20GENUS%20'] as $hoi) {
        $this->get("/vi/grammatik{$hoi}")->assertOk()->assertSee('g-A1-22')->assertDontSee('Chưa có bài nào');
    }

    $this->get('/vi/grammatik?q=xyzxyz')->assertOk()->assertSee('Chưa có bài nào về „xyzxyz“')->assertSee('?thema=artikel', false);
    $la = (string) $this->get('/vi/grammatik?q='.rawurlencode('"><script>alert(1)</script>'))->assertOk()->getContent();
    expect($la)->not->toContain('<script>')->toContain('&lt;script&gt;');

    // Tham số hỏng thì như không có: mục lục đủ, được ghi
    foreach (['?q[]=a', '?thema=khong-co', '?thema[]=artikel', '?q=%20%20', '?q='] as $hoi) {
        $this->get("/vi/grammatik{$hoi}")->assertOk()->assertSee('g-A1-22')->assertSee('g-A1-23')->assertDontSee('noindex', false);
    }
    // Chữ dài bị cắt, không lỗi
    $this->get('/vi/grammatik?q='.str_repeat('a', 500))->assertOk()->assertDontSee(str_repeat('a', MucLucNguPhap::TIM_TOI_DA + 1));
});

it('mã chương trong bài thành link tới bài của chương đó, chương không công khai thì chỉ còn chữ; tiêu đề và ghi chú soạn bài gọn lại', function () {
    hienDu('g-A1-22', true);
    DB::table('grammar_lessons')->where('slug', 'g-A1-23')->update(['slug' => 'lw-k20a-grammatik']);
    DB::table('grammar_lessons')->where('slug', 'g-A1-22')->update(['blocks' => json_encode([
        ['t' => 'h2', 'x' => 'Endings [book extension]'],
        ['t' => 'md', 'x' => '[book extension]. You know *weil* from K20 and K38.'],
        ['t' => 'h2', 'x' => 'Planning together (K20)'],
        ['t' => 'md', 'x' => '<b title="K20">x</b>'],
    ], JSON_UNESCAPED_UNICODE)]);
    $html = (string) $this->get('/en/grammatik/g-A1-22')->assertOk()->getContent();

    expect($html)->toContain('<p>You know <em>weil</em> from <a href="'.url('/en/grammatik/lw-k20a-grammatik').'"><span lang="de">Kapitel 20</span></a> and <span lang="de">Kapitel 38</span>.</p>')
        ->toContain('>Planning together</h2>')->toContain('<a href="#phan-1">Endings</a>')->toContain('<a href="#phan-2">Planning together</a>')
        ->not->toContain('book extension')->not->toMatch('/>[^<]*\bK\d{2}\b(?!&quot;)/')
        // HTML trong bài vẫn bị thoát
        ->not->toContain('<b title');
});

it('Đức–Anh đợt 2: khối md ra bảng, đậm, danh sách; HTML trong chữ bị thoát, link javascript không thành link', function () {
    hienDu('g-A1-22', true);
    DB::table('grammar_lessons')->where('slug', 'g-A1-22')->update(['blocks' => json_encode([
        ['t' => 'h2', 'x' => 'Genus'],
        ['t' => 'md', 'x' => "| Kasus | Artikel |\n|---|---|\n| **Nom** | der |\n\n- *eins*\n- zwei\n\n<script>alert(1)</script> [x](javascript:alert(2))\n\n> **Tipp:** Nimm Sie.\n\n> **Achtung:** Nicht so!\n\n> **Von:** Linh"],
    ], JSON_UNESCAPED_UNICODE)]);

    $html = (string) $this->get('/vi/grammatik/g-A1-22')->assertOk()->getContent();

    expect($html)->toContain('<table>')->toContain('<strong>Nom</strong>')->toContain('<em>eins</em>')->toContain('<li>zwei</li>')
        ->not->toContain('<script>alert(1)</script>')->toContain('&lt;script&gt;')->not->toContain('href="javascript:')
        // Hộp trích có chữ mở đầu quen thì tô theo loại (mẹo, dễ sai); trích thường thì không
        ->toMatch('/<blockquote data-loai="tip">\s*<p><strong>Tipp:/')->toMatch('/<blockquote data-loai="note">\s*<p><strong>Achtung:/')->toMatch('/<blockquote>\s*<p><strong>Von:/');
});
