<?php

use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G5 tuần 2, mục tự kiểm 7: trang bài ngữ pháp và mục lục công khai; bài chưa hiện đủ không lộ phần sau phần mở đầu.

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
        ->assertDontSee('data-mo-dau', false)->assertDontSee('Bản dịch máy, chưa duyệt.');
});

it('bài chưa hiện đủ: chỉ phần mở đầu, phần sau không có trong HTML ở cả hai tiếng; có câu còn 1 phần và nút vào app', function (string $tieng, string $conLai) {
    hienDu('g-A1-22', false);
    $html = (string) $this->get("/{$tieng}/grammatik/g-A1-22")->assertOk()->assertSee($conLai)->assertSee('data-mo-dau', false)->getContent();

    expect($html)->not->toContain('Nominativ')->not->toContain('giống trung')->not->toContain('der Tisch, die Lampe')
        ->not->toContain('Bảng mạo từ')->not->toContain('Always learn a noun')
        ->toContain('Das Brot ist frisch.')->toContain(url("/{$tieng}"));
})->with([
    'vi' => ['vi', 'Đây là phần mở đầu. Bài còn 1 phần nữa trong app.'],
    'en' => ['en', 'This is the opening part. The lesson has 1 more sections in the app.'],
]);

it('bản tiếng Anh: nhãn bản dịch máy khi khối đang hiện có bản chưa duyệt; khối chưa dịch có lang="vi"', function () {
    hienDu('g-A1-22', true);
    $this->get('/en/grammatik/g-A1-22')->assertOk()
        ->assertSee('Machine translation, not yet reviewed.')->assertSee('Always learn a noun together with its article')
        ->assertSee('Examples')->assertSee('The bread is fresh.');
    expect((string) $this->get('/en/grammatik/g-A1-22')->getContent())->toMatch('/<h2\s+lang="vi"[^>]*>Bảng mạo từ</');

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

it('mục lục: nhóm theo chương, bài không thuộc chương ở nhóm cuối; hai tiếng', function () {
    $this->get('/vi/grammatik')->assertOk()
        ->assertSee('<h1 class="text-headline font-bold">Ngữ pháp tiếng Đức</h1>', false)
        ->assertSeeInOrder(['Danh từ &amp; mạo từ', 'Genus: der, die, das', 'Plural', 'Chuyên đề và tra cứu', 'Nền tảng'], false)
        ->assertSee('hreflang="en" href="'.url('/en/grammatik').'"', false);

    $this->get('/en/grammatik')->assertOk()->assertSee('German grammar')->assertSee('Special topics and reference');
});

it('Đức–Anh đợt 2: khối md ra bảng, đậm, danh sách; HTML trong chữ bị thoát, link javascript không thành link', function () {
    hienDu('g-A1-22', true);
    DB::table('grammar_lessons')->where('slug', 'g-A1-22')->update(['blocks' => json_encode([
        ['t' => 'h2', 'x' => 'Genus'],
        ['t' => 'md', 'x' => "| Kasus | Artikel |\n|---|---|\n| **Nom** | der |\n\n- *eins*\n- zwei\n\n<script>alert(1)</script> [x](javascript:alert(2))"],
    ], JSON_UNESCAPED_UNICODE)]);

    $html = (string) $this->get('/vi/grammatik/g-A1-22')->assertOk()->getContent();

    expect($html)->toContain('<table>')->toContain('<strong>Nom</strong>')->toContain('<em>eins</em>')->toContain('<li>zwei</li>')
        ->not->toContain('<script>alert(1)</script>')->toContain('&lt;script&gt;')->not->toContain('href="javascript:');
});
