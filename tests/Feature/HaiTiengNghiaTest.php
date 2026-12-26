<?php

use App\Models\User;
use App\Support\CongKhai\CongKhai;
use App\Support\Hoc\PhienHoc;
use App\Support\NoiDung;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// Hoàn thiện A1, A2 chặng 3 (docs/viec-hoan-thien-a1-a2.md): thẻ đã có nghĩa tiếng Việt nằm lẫn thẻ chỉ có nghĩa tiếng Anh.
// Đáp án nhiễu của Quiz cùng một thứ tiếng với thẻ đang hỏi; câu ví dụ lấy câu có bản dịch tiếng giao diện.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao();
    $this->travelTo(lucHoc('2026-11-27 09:00:00'));
});

/** Bỏ nghĩa tiếng Việt của các thẻ này. @param  list<string>  $front */
function boNghiaViet(array $front): void
{
    DB::table('card_translations')->whereIn('card_id', array_map(fn ($f) => test()->m->the[$f], $front))->where('lang', 'vi')->delete();
}

/** @return \Illuminate\Support\Collection<string, array<string, mixed>> thẻ của một phiên theo mặt trước */
function phienTheoFront(string $cheDo, string $tieng = 'vi', ?string $chuDe = null): Illuminate\Support\Collection
{
    test()->actingAs(User::factory()->create(['ui_locale' => $tieng]));

    return collect(test()->postJson('/api/v1/hoc/phien', ['mode' => $cheDo, ...($chuDe !== null ? ['topic' => $chuDe] : [])])->assertCreated()->json('data.cards'))->keyBy('front');
}

it('Quiz: thẻ có nghĩa Việt thì mọi đáp án nhiễu có nghĩa Việt, dù chủ đề có nhiều thẻ chỉ có nghĩa Anh', function () {
    boNghiaViet(['eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf']);
    $the = phienTheoFront('quiz');

    foreach (['null', 'zahlen', 'die Zahl'] as $f) {
        expect(array_filter(array_column($the[$f]['options'], 'meanings'), fn ($n) => ! isset($n['vi'])))->toBe([], $f)
            ->and($the[$f]['options'])->toHaveCount(PhienHoc::SO_NHIEU);
    }

    // Cùng tiếng rồi mới tới cùng loại từ: "null" vẫn chỉ gặp số đếm; "zahlen" gặp hai động từ trước
    $so = array_column(NoiDungThuSeeder::SO_DEM, 0);
    expect(array_diff(array_column($the['null']['options'], 'front'), $so))->toBe([])
        ->and(array_slice(array_column($the['zahlen']['options'], 'front'), 0, 2))->toBe(['zählen', 'backen']);

    // Thẻ chỉ có nghĩa Anh: đáp án nhiễu đều có nghĩa Anh, không trùng nghĩa của nó
    expect($the['eins']['meanings'])->toBe(['en' => 'one'])
        ->and(array_column(array_column($the['eins']['options'], 'meanings'), 'en'))->toHaveCount(PhienHoc::SO_NHIEU)->not->toContain('one');
});

it('Quiz: chủ đề không đủ thẻ cùng tiếng thì lấy thêm thẻ có tiếng đó ở chủ đề khác', function () {
    // Chủ đề Bánh mì chỉ còn das Brot có nghĩa Việt; nghĩa Việt còn ở chủ đề Số đếm
    boNghiaViet(['das Brötchen', 'das Mehl', 'backen', 'süß']);
    $brot = phienTheoFront('quiz', 'vi', 'banh-mi-tu-vung')['das Brot'];

    expect($brot['options'])->toHaveCount(PhienHoc::SO_NHIEU)->and($brot['options'][0]['front'])->toBe('die Zahl')
        ->and(array_filter(array_column($brot['options'], 'meanings'), fn ($n) => ! isset($n['vi'])))->toBe([]);
});

it('Quiz: gần như không thẻ nào có nghĩa Việt thì vẫn đủ đáp án nhiễu (app hỏi cả bốn bằng tiếng Anh)', function () {
    boNghiaViet(array_values(array_diff(array_keys($this->m->the), ['null', 'der Teig', 'Ich hätte gern zwei Brötchen.'])));
    $null = phienTheoFront('quiz')['null'];

    expect($null['meanings'])->toHaveKeys(['vi', 'en'])->and($null['options'])->toHaveCount(PhienHoc::SO_NHIEU)
        ->and(array_column(array_column($null['options'], 'meanings'), 'en'))->toHaveCount(PhienHoc::SO_NHIEU)->not->toContain('zero');
});

it('Quiz giao diện tiếng Anh: không đổi, đáp án nhiễu theo nghĩa Anh', function () {
    boNghiaViet(['eins', 'zwei', 'drei']);
    $the = phienTheoFront('quiz', 'en');

    expect($the['zwei']['options'])->toHaveCount(PhienHoc::SO_NHIEU)
        ->and(array_column(array_column($the['null']['options'], 'meanings'), 'en'))->toHaveCount(PhienHoc::SO_NHIEU)->not->toContain('zero');
});

it('câu ví dụ của phiên: câu có bản dịch tiếng giao diện; không câu nào có thì câu đầu, kể cả khi thẻ không có câu ở chỗ 0', function () {
    $id = $this->m->the['das Brötchen'];
    $dat = fn (int $sort, array $cot) => DB::table('card_examples')->where('card_id', $id)->where('sort', $sort)->update($cot);
    $dat(0, ['translations' => json_encode(['en' => 'Two bread rolls, please.'])]);
    $cau = fn (string $tieng) => phienTheoFront('flashcard', $tieng, 'banh-mi-tu-vung')['das Brötchen']['example'];

    expect($cau('vi'))->toBe(['sentence' => 'Die Brötchen sind frisch.', 'translations' => ['vi' => 'Bánh mì nhỏ còn tươi.']])
        ->and($cau('en')['sentence'])->toBe('Ich möchte zwei Brötchen, bitte.');

    $dat(1, ['translations' => null, 'sort' => 3]);
    expect($cau('vi')['sentence'])->toBe('Ich möchte zwei Brötchen, bitte.');
    DB::table('card_examples')->where('card_id', $id)->where('sort', 0)->delete();
    expect($cau('vi'))->toBe(['sentence' => 'Die Brötchen sind frisch.', 'translations' => []]);
});

it('trang từ công khai: câu có bản dịch của tiếng đang xem; câu của nguồn bị cấm không lấy dù có bản dịch', function () {
    batCongKhai();
    $id = $this->m->the['das Brötchen'];
    DB::table('card_examples')->where('card_id', $id)->where('sort', 0)->update(['translations' => json_encode(['en' => 'Two bread rolls, please.'])]);
    $duong = fn (string $l) => "/{$l}/wort/".CongKhai::khoaThe($id, 'das Brötchen');

    $this->get($duong('vi'))->assertOk()->assertSee('Die Brötchen sind frisch.')->assertSee('Bánh mì nhỏ còn tươi.')->assertDontSee('Ich möchte zwei Brötchen, bitte.');
    $this->get($duong('en'))->assertOk()->assertSee('Ich möchte zwei Brötchen, bitte.')->assertDontSee('Die Brötchen sind frisch.');

    $cam = DB::table('content_sources')->insertGetId(['code' => 'cam-thu', 'name' => 'x', 'commercial_use' => 'forbidden', 'created_at' => time()]);
    DB::table('card_examples')->where('card_id', $id)->where('sort', 1)->update(['source_id' => $cam]);
    $this->get($duong('vi'))->assertOk()->assertDontSee('Die Brötchen sind frisch.')->assertSee('Ich möchte zwei Brötchen, bitte.');
});

it('tiengChinh, nghiaChinh: tiếng giao diện, rồi en, rồi vi, rồi tiếng còn lại; chữ trống coi như không có', function () {
    app()->setLocale('vi');
    expect(NoiDung::tiengChinh(['en' => 'bread', 'vi' => 'bánh mì']))->toBe('vi')->and(NoiDung::tiengChinh(['en' => 'bread', 'vi' => ' ']))->toBe('en')
        ->and(NoiDung::nghiaChinh(['en' => 'bread', 'vi' => ' ']))->toBe('bread')
        ->and(NoiDung::tiengChinh(['vi' => 'bánh mì', 'zh' => '面包'], 'en'))->toBe('vi')->and(NoiDung::tiengChinh(['zh' => '面包']))->toBe('zh')
        ->and(NoiDung::tiengChinh([]))->toBeNull()->and(NoiDung::nghiaChinh(['vi' => '']))->toBe('');
});

it('xepViDu: câu có bản dịch lên trước, giữ thứ tự trong mỗi nhóm; bản dịch hỏng hay trống coi như không có', function () {
    $c = fn (string $cau, ?string $dich) => (object) ['sentence' => $cau, 'translations' => $dich];
    $ds = [$c('a', '{"en":"a"}'), $c('b', null), $c('c', '{"vi":"c"}'), $c('d', '{hỏng'), $c('e', '{"vi":"  "}'), $c('f', '{"vi":"f","en":"f"}')];
    $ten = fn (string $l) => array_map(fn ($x) => $x->sentence, NoiDung::xepViDu($ds, $l));

    expect($ten('vi'))->toBe(['c', 'f', 'a', 'b', 'd', 'e'])->and($ten('en'))->toBe(['a', 'f', 'b', 'c', 'd', 'e'])->and(NoiDung::xepViDu([], 'vi'))->toBe([]);
});
