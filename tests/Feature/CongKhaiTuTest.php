<?php

use App\Models\User;
use App\Support\CongKhai\CongKhai;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G5 tuần 2, mục tự kiểm 2 đến 4: trang từ công khai hai tiếng; chuyển hướng; không lộ phần ngoài phạm vi; thoát chữ.

beforeEach(function () {
    $this->seed();
    $this->chu = User::factory()->create();
    $this->m = (new NoiDungThuSeeder)->tao(chuTheRieng: $this->chu->id);
    batCongKhai();
});

function duongTu(string $tieng, int $id, string $front): string
{
    return "/{$tieng}/wort/".CongKhai::khoaThe($id, $front);
}

function nguonCam(string $quyen = 'forbidden'): int
{
    return (int) DB::table('content_sources')->insertGetId(['code' => 'thu-'.$quyen, 'name' => 'Nguồn thử', 'commercial_use' => $quyen, 'created_at' => time()]);
}

it('khoaThe: id kèm slug tiếng Đức; mặt trước không có chữ thì chỉ id', function () {
    expect(CongKhai::khoaThe(12, 'das Brötchen'))->toBe('12-das-broetchen')
        ->and(CongKhai::khoaThe(5, 'Ich hätte gern zwei Brötchen.'))->toBe('5-ich-haette-gern-zwei-broetchen')
        ->and(CongKhai::khoaThe(7, '!!!'))->toBe('7')
        ->and(mb_strlen(CongKhai::khoaThe(9, str_repeat('Wort ', 40))))->toBeLessThanOrEqual(62);
});

it('trang từ tiếng Việt: từ, dạng khác, cấp, nghĩa (tiếng Việt đứng đầu), câu ví dụ đầu và bản dịch, từ cùng chủ đề, thẻ meta', function () {
    $id = $this->m->the['das Brötchen'];
    $duong = duongTu('vi', $id, 'das Brötchen');
    $r = $this->get($duong)->assertOk();
    $html = (string) $r->getContent();

    $r->assertSee('<html lang="vi"', false)->assertSee('<title>das Brötchen: nghĩa tiếng Việt, câu ví dụ</title>', false)
        ->assertSee('<link rel="canonical" href="'.url($duong).'">', false)
        ->assertSee('hreflang="en" href="'.url(duongTu('en', $id, 'das Brötchen')).'"', false)
        ->assertSee('die Brötchen')->assertSee('Trình độ A1')->assertSee('Ich möchte zwei Brötchen, bitte.')
        ->assertSee('Cho tôi hai cái bánh mì nhỏ.')->assertSee('小面包')->assertSee('Học miễn phí với Lernbuch')
        ->assertSeeInOrder(['bánh mì nhỏ (ổ tròn)', 'bread roll', '小面包'])
        ->assertSeeInOrder(['Từ cùng chủ đề', 'das Brot', 'das Mehl', 'backen', 'süß']);

    expect($html)->toContain('meta name="description" content="das Brötchen nghĩa là “bánh mì nhỏ (ổ tròn)”.');
});

it('trang từ tiếng Anh: nghĩa tiếng Anh đứng đầu, bản dịch câu ví dụ tiếng Anh, chữ giao diện tiếng Anh', function () {
    $id = $this->m->the['das Brötchen'];
    $this->get(duongTu('en', $id, 'das Brötchen'))->assertOk()
        ->assertSee('<html lang="en"', false)->assertSee('das Brötchen: meaning in English and example sentence')
        ->assertSeeInOrder(['bread roll', 'bánh mì nhỏ (ổ tròn)'])->assertSee('Two bread rolls, please.')
        ->assertSee('More words on this topic')->assertSee('Learn for free with Lernbuch');
});

it('slug sai hoặc thiếu thì 301 về đường đúng, cùng tiếng', function () {
    $id = $this->m->the['das Brot'];
    $dung = url(duongTu('vi', $id, 'das Brot'));

    $this->get("/vi/wort/{$id}")->assertStatus(301)->assertRedirect($dung);
    $this->get("/vi/wort/{$id}-sai-roi")->assertStatus(301)->assertRedirect($dung);
    $this->get('/vi/wort/999999-khong-co')->assertNotFound();
});

it('không lộ: mẹo, câu ví dụ thứ hai, ghi chú không có trong HTML', function () {
    $id = $this->m->the['das Brötchen'];
    DB::table('cards')->where('id', $id)->update(['note' => 'Ghi chú nội bộ XYZ']);

    $this->get(duongTu('vi', $id, 'das Brötchen'))->assertOk()
        ->assertDontSee('Số nhiều giống số ít')->assertDontSee('Die Brötchen sind frisch.')->assertDontSee('Ghi chú nội bộ XYZ');
});

it('không lộ: thẻ nháp, đã xoá, thẻ tự viết, thẻ ở chủ đề đã ẩn, nguồn forbidden hay unknown đều 404 và không có trong từ cùng chủ đề', function () {
    $the = $this->m->the;
    DB::table('cards')->where('id', $the['das Mehl'])->update(['deleted_at' => time()]);
    DB::table('cards')->where('id', $the['süß'])->update(['topic_id' => $this->m->chuDe['t-cu.v']]);
    DB::table('cards')->where('id', $the['backen'])->update(['source_id' => nguonCam('forbidden')]);
    $unknown = DB::table('cards')->insertGetId(['lang' => 'de', 'collection' => 'vocab', 'card_key' => 'k-unknown', 'topic_id' => $this->m->chuDe['t-banh.v'],
        'front' => 'der Kuchen', 'status' => 'published', 'source_id' => nguonCam('unknown'), 'created_at' => time(), 'updated_at' => time()]);
    DB::table('card_translations')->insert(['card_id' => $unknown, 'lang' => 'vi', 'meaning' => 'bánh ngọt', 'updated_at' => time()]);

    foreach (['der Teig' => $the['der Teig'], 'das Mehl' => $the['das Mehl'], 'der Hefezopf' => $the['der Hefezopf'], 'süß' => $the['süß'],
        'backen' => $the['backen'], 'der Kuchen' => $unknown] as $front => $id) {
        $this->get(duongTu('vi', $id, $front))->assertNotFound();
    }

    $r = $this->get(duongTu('vi', $the['das Brötchen'], 'das Brötchen'))->assertOk();
    foreach (['der Teig', 'das Mehl', 'Hefezopf', 'süß', 'backen', 'Kuchen'] as $chu) {
        $r->assertDontSee($chu);
    }
    $r->assertSee('das Brot');

    // Nguồn được phép (allowed, licensed) thì vẫn có trang
    DB::table('cards')->where('id', $the['das Brot'])->update(['source_id' => nguonCam('licensed')]);
    $this->get(duongTu('vi', $the['das Brot'], 'das Brot'))->assertOk();
});

it('câu ví dụ có nguồn không được phép thì không hiện; còn câu khác được phép thì lấy câu đó', function () {
    $brot = $this->m->the['das Brot'];
    DB::table('card_examples')->where('card_id', $brot)->update(['source_id' => nguonCam()]);
    $this->get(duongTu('vi', $brot, 'das Brot'))->assertOk()->assertDontSee('Das Brot ist noch frisch.')->assertDontSee('Câu ví dụ');

    $broetchen = $this->m->the['das Brötchen'];
    DB::table('card_examples')->where('card_id', $broetchen)->where('sort', 0)->update(['source_id' => nguonCam('unknown')]);
    $this->get(duongTu('vi', $broetchen, 'das Brötchen'))->assertOk()
        ->assertDontSee('Ich möchte zwei Brötchen, bitte.')->assertSee('Die Brötchen sind frisch.');
});

it('thẻ không có nghĩa ở một tiếng: trang tiếng đó 404, không có trong hreflang và từ cùng chủ đề của tiếng đó', function () {
    $mehl = $this->m->the['das Mehl'];
    DB::table('card_translations')->where('card_id', $mehl)->where('lang', 'en')->delete();

    $this->get(duongTu('en', $mehl, 'das Mehl'))->assertNotFound();
    $this->get(duongTu('vi', $mehl, 'das Mehl'))->assertOk()->assertDontSee('hreflang="en"', false);
    $this->get(duongTu('en', $this->m->the['das Brötchen'], 'das Brötchen'))->assertOk()->assertDontSee('das Mehl');
});

it('thoát chữ: mặt trước có thẻ script, nghĩa có thẻ img thì in ra dạng chữ', function () {
    $id = $this->m->the['das Brot'];
    $front = '<script>alert(1)</script>';
    DB::table('cards')->where('id', $id)->update(['front' => $front, 'article' => null]);
    DB::table('card_translations')->where('card_id', $id)->where('lang', 'vi')->update(['meaning' => '"><img src=x onerror=alert(1)>']);

    $html = (string) $this->get(duongTu('vi', $id, $front))->assertOk()->getContent();

    expect($html)->not->toContain('<script')->not->toContain('<img')
        ->toContain('&lt;script&gt;alert(1)&lt;/script&gt;')->toContain('&quot;&gt;&lt;img src=x onerror=alert(1)&gt;');
});
