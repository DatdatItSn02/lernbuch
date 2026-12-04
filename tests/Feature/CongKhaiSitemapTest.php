<?php

use App\Support\CongKhai\CongKhai;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G5 tuần 2, mục tự kiểm 9: sitemap chỉ mục, sitemap trang, sitemap từ theo tiếng và theo trang 2.000 thẻ.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao()->taoLuyenTap();
    batCongKhai();
});

/** @return list<string> các <loc> của một file sitemap (đọc được bằng simplexml) */
function cacLoc(string $xml): array
{
    $doc = simplexml_load_string($xml);
    expect($doc)->not->toBeFalse();

    return array_map(fn ($x) => (string) $x, $doc->xpath('//*[local-name()="loc"]'));
}

/** Chèn thẳng n thẻ chỉ có nghĩa tiếng Việt vào chủ đề Số đếm. */
function chenThe(int $n, string $chuDe): void
{
    $bay = time();

    foreach (array_chunk(range(1, $n), 500) as $lo) {
        DB::table('cards')->insert(array_map(fn (int $i) => ['lang' => 'de', 'collection' => 'vocab', 'card_key' => "sm-{$i}", 'topic_id' => $chuDe,
            'front' => "Wort {$i}", 'status' => 'published', 'created_at' => $bay, 'updated_at' => $bay], $lo));
    }

    DB::statement("INSERT INTO card_translations (card_id, lang, meaning, updated_at) SELECT id, 'vi', CONCAT('từ ', id), {$bay} FROM cards WHERE card_key LIKE 'sm-%'");
}

it('chỉ mục: sitemap-trang và đúng số file từ của từng tiếng; file từ 1 có 2.000 URL, file 2 phần còn lại; file vượt số thì 404', function () {
    chenThe(2001, $this->m->chuDe['t-so.v']);
    $vi = CongKhai::cacTheCoNghia('vi')->count();
    $en = CongKhai::cacTheCoNghia('en')->count();
    expect($vi)->toBeGreaterThan(2000)->toBeLessThanOrEqual(4000)->and($en)->toBeLessThanOrEqual(2000);

    $r = $this->get('/sitemap.xml')->assertOk()->assertHeader('Content-Type', 'application/xml; charset=UTF-8');
    expect(cacLoc((string) $r->getContent()))->toBe([
        url('/sitemap-trang.xml'), url('/sitemap-wort-en-1.xml'), url('/sitemap-wort-vi-1.xml'), url('/sitemap-wort-vi-2.xml'),
    ]);

    $mot = cacLoc((string) $this->get('/sitemap-wort-vi-1.xml')->assertOk()->getContent());
    $hai = cacLoc((string) $this->get('/sitemap-wort-vi-2.xml')->assertOk()->getContent());
    expect($mot)->toHaveCount(2000)->and($hai)->toHaveCount($vi - 2000)->and(array_intersect($mot, $hai))->toBe([]);

    $this->get('/sitemap-wort-vi-3.xml')->assertNotFound();
    $this->get('/sitemap-wort-en-2.xml')->assertNotFound();
});

it('thẻ chỉ có nghĩa tiếng Việt không có trong file tiếng Anh; thẻ nháp, thẻ riêng không có ở đâu cả; có lastmod', function () {
    $mehl = $this->m->the['das Mehl'];
    DB::table('card_translations')->where('card_id', $mehl)->where('lang', 'en')->delete();
    $vi = (string) $this->get('/sitemap-wort-vi-1.xml')->getContent();
    $en = (string) $this->get('/sitemap-wort-en-1.xml')->getContent();

    expect($vi)->toContain(CongKhai::duongThe('vi', $mehl, 'das Mehl'))->toContain('<lastmod>'.gmdate('Y-m-d').'</lastmod>')
        ->and($en)->not->toContain("/en/wort/{$mehl}-")
        ->and($vi.$en)->not->toContain('der-teig');
});

it('mỗi URL lấy mẫu trong sitemap mở ra 200; front có & được thoát trong XML', function () {
    $brot = $this->m->the['das Brot'];
    DB::table('cards')->where('id', $brot)->update(['front' => 'Brot & Butter', 'article' => null]);

    $tu = (string) $this->get('/sitemap-wort-vi-1.xml')->getContent();
    $trang = (string) $this->get('/sitemap-trang.xml')->getContent();
    expect($tu)->not->toContain(' & ');

    $loc = [...array_slice(cacLoc($tu), 0, 5), ...cacLoc($trang)];
    expect($loc)->toContain(url('/vi'))->toContain(url('/en/grammatik'))->toContain(url('/vi/grammatik/g-A1-22'));

    foreach ($loc as $u) {
        $this->get(parse_url($u, PHP_URL_PATH))->assertOk();
    }
});
