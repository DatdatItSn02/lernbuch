<?php

use App\Support\NhapLernweb\BaoCao;
use App\Support\NhapLernweb\SuaTu;
use Illuminate\Support\Facades\DB;

// docs/viec-moi-tieng.md bước 2, 3: database/data/lernweb-tu-sua.json đè nghĩa tiếng Anh, ghi chú, câu ví dụ lên thẻ của gói tu-vung và cum-tu.

/** Ghi file sửa tạm và đặt vào config. @param  array<string, mixed>  $tu */
function datSuaTu(array $tu): string
{
    $tep = tempnam(sys_get_temp_dir(), 'suatu').'.json';
    file_put_contents($tep, json_encode(['ghi_chu' => 'mẫu', 'tu' => $tu], JSON_UNESCAPED_UNICODE));
    config(['lernweb.sua_tu' => $tep]);

    return $tep;
}

/**
 * @param  array<string, mixed>  $them
 * @return array<string, mixed>
 */
function nhapSuaTu(string $goi, array $them = ['--ghi' => true], int $maThoat = 0): array
{
    $json = tempnam(sys_get_temp_dir(), 'suatu');
    test()->artisan('app:nhap-lernweb', ['goi' => $goi, 'nguon' => base_path('tests/fixtures/lernweb-v6'), '--json' => $json, ...$them])->assertExitCode($maThoat)->run();

    return json_decode((string) file_get_contents($json), true) ?? [];
}

/** @return array{0: string, 1: string|null, 2: list<array{0: string, 1: array<string, string>|null}>} nghĩa tiếng Anh, ghi chú, các câu ví dụ */
function theSuaTu(string $khoa): array
{
    $t = DB::table('cards')->where('card_key', $khoa)->first();

    return [
        (string) DB::table('card_translations')->where('card_id', $t->id)->where('lang', 'en')->value('meaning'), $t->note,
        DB::table('card_examples')->where('card_id', $t->id)->orderBy('sort')->get()
            ->map(fn ($c) => [(string) $c->sentence, $c->translations !== null ? json_decode($c->translations, true) : null])->all(),
    ];
}

it('gói tu-vung: nghĩa, ghi chú, câu ví dụ theo file sửa; bản dịch tiếng Việt của câu không đổi còn nguyên; chạy lại 0 sửa', function () {
    $this->seed();
    config(['lernweb.sua_tu' => null]);
    expect(nhapSuaTu('tu-vung')['so'])->not->toHaveKey('sua_tu');
    $name = DB::table('cards')->where('card_key', 'lw-v-00003-1')->first();
    DB::table('card_examples')->where('card_id', $name->id)->where('sort', 0)->update(['translations' => json_encode(['en' => 'My name is Tom.', 'vi' => 'Tên mình là Tom.'])]);

    datSuaTu([
        'lw-v-00003-1' => ['de' => 'der Name', 'en' => 'name; surname', 'note' => 'Plural: die Namen.', 'vd' => [['cu' => 'Wie ist dein Name?', 'en' => "What's your name?"]]],
        'lw-x-00001-1' => ['de' => 'die Heizung', 'vd' => [['cu' => 'Die Heizung ist kaputt.', 'de' => 'Die Heizung geht nicht.', 'en' => "The heating isn't working."]]],
        // Mặt trước khác: của bộ dữ liệu khác, bỏ qua; mã không có trong dữ liệu cũng vậy
        'lw-v-00004-1' => ['de' => 'reden', 'en' => 'to talk'],
        'lw-v-99999-1' => ['de' => 'der Elefant', 'en' => 'elephant'],
    ]);
    $thu = nhapSuaTu('tu-vung', []);
    expect($thu['so']['sua_tu'])->toBe(2)->and(theSuaTu('lw-v-00003-1')[0])->toBe('name');

    $bc = nhapSuaTu('tu-vung');
    expect($bc['loi'])->toBe([])->and($bc['ghi']['the'])->toBe(['tao' => 0, 'sua' => 2, 'giu' => 12])
        ->and(theSuaTu('lw-v-00003-1'))->toEqual(['name; surname', 'Plural: die Namen.', [
            ['Mein Name ist Tom.', ['en' => 'My name is Tom.', 'vi' => 'Tên mình là Tom.']], ['Wie ist dein Name?', ['en' => "What's your name?"]],
        ]])
        ->and(theSuaTu('lw-x-00001-1')[2])->toEqual([['Die Heizung geht nicht.', ['en' => "The heating isn't working."]]])
        ->and(theSuaTu('lw-v-00004-1')[0])->toBe('to speak')
        ->and(DB::table('cards')->where('card_key', 'lw-v-00003-1')->value('search_text'))->toContain('surname')
        ->and(nhapSuaTu('tu-vung')['ghi']['the'])->toBe(['tao' => 0, 'sua' => 0, 'giu' => 14]);
});

it('gói cum-tu: ghi chú của thẻ mẫu giới từ theo file sửa', function () {
    $this->seed();
    config(['lernweb.sua_tu' => null]);
    nhapSuaTu('cum-tu');
    $the = DB::table('cards')->where('card_key', 'like', 'lw-g-%')->orderBy('card_key')->first();
    datSuaTu([$the->card_key => ['de' => $the->front, 'note' => 'Also: …']]);
    $bc = nhapSuaTu('cum-tu');

    expect($bc['so']['sua_tu'])->toBe(1)->and($bc['ghi']['the_mau']['sua'])->toBe(1)->and(theSuaTu($the->card_key)[1])->toBe('Also: …');
});

it('gói tu-chu-de: câu ví dụ theo file sửa, chạy lại 0 sửa', function () {
    $this->seed();
    config(['lernweb.sua_tu' => null]);
    nhapSuaTu('tu-vung');
    expect(nhapSuaTu('tu-chu-de')['so'])->not->toHaveKey('sua_tu');
    $the = DB::table('cards')->where('card_key', 'like', 'lw-s-%')->whereExists(fn ($q) => $q->from('card_examples')->whereColumn('card_id', 'cards.id'))->orderBy('card_key')->first();
    $cu = theSuaTu($the->card_key)[2][0][0];
    datSuaTu([$the->card_key => ['de' => $the->front, 'vd' => [['cu' => $cu, 'de' => 'In der Stadt gibt es alles.', 'en' => 'The city has everything.']]]]);
    $bc = nhapSuaTu('tu-chu-de');

    expect($bc['so']['sua_tu'])->toBe(1)->and($bc['ghi']['the']['sua'])->toBe(1)
        ->and(theSuaTu($the->card_key)[2][0])->toEqual(['In der Stadt gibt es alles.', ['en' => 'The city has everything.']])
        ->and(nhapSuaTu('tu-chu-de')['ghi']['the']['sua'])->toBe(0);
});

it('câu cũ trong file sửa không có ở thẻ thì báo lỗi và không ghi gì', function () {
    $this->seed();
    datSuaTu(['lw-v-00003-1' => ['de' => 'der Name', 'en' => 'x', 'vd' => [['cu' => 'Kein Satz.', 'en' => 'No sentence.']]]]);
    $bc = nhapSuaTu('tu-vung', ['--ghi' => true], 1);

    expect(implode("\n", $bc['loi']))->toContain('lw-v-00003-1 (der Name): file sửa thẻ từ có câu "Kein Satz." mà thẻ không có')
        ->and(DB::table('cards')->where('card_key', 'lw-v-00003-1')->exists())->toBeFalse();
});

it('file sửa hỏng thì dừng, báo mã thẻ và lý do', function (mixed $tu, string $loi) {
    $tep = datSuaTu(is_array($tu) ? $tu : []);

    if (! is_array($tu)) {
        file_put_contents($tep, $tu);
    }

    expect(fn () => SuaTu::doc($tep))->toThrow(RuntimeException::class, $loi);
})->with([
    'JSON hỏng' => ['{"tu":', 'thiếu hoặc không phải JSON hợp lệ'],
    'thiếu mục tu' => ['{"the":{}}', 'thiếu hoặc không phải JSON hợp lệ'],
    'mã sai' => [['lw-p-0001' => ['de' => 'x', 'en' => 'y']], 'lw-p-0001: không phải mã thẻ từ'],
    'thiếu de' => [['lw-v-00001-1' => ['en' => 'y']], 'thiếu de'],
    'không có gì để sửa' => [['lw-v-00001-1' => ['de' => 'x']], 'ít nhất một'],
    'khoá lạ' => [['lw-v-00001-1' => ['de' => 'x', 'vi' => 'y']], 'chỉ nhận en, note, vd'],
    'nghĩa trống' => [['lw-v-00001-1' => ['de' => 'x', 'en' => '']], 'en, note phải là chữ'],
    'thừa khoảng trắng' => [['lw-v-00001-1' => ['de' => 'x', 'en' => ' y']], 'không có khoảng trắng ở hai đầu'],
    'câu thiếu bản tiếng Anh' => [['lw-v-00001-1' => ['de' => 'x', 'vd' => [['cu' => 'Satz.']]]], 'vd phải là danh sách'],
    'vd không phải mảng' => [['lw-v-00001-1' => ['de' => 'x', 'vd' => 'Satz.']], 'vd phải là danh sách'],
]);

it('không có đường dẫn thì không sửa; file thật đọc được, đủ số thẻ ghi ở config', function () {
    $bc = new BaoCao('tu-vung', 'x');
    expect(SuaTu::doc(null)->apDung([['card_key' => 'lw-v-00794-1', 'front' => 'eng', 'nghia' => 'tight', 'vi_du' => []]], $bc)[0]['nghia'])->toBe('tight')->and($bc->so)->toBe([]);

    $tep = database_path('data/lernweb-tu-sua.json');
    $tu = json_decode((string) file_get_contents($tep), true)['tu'];
    $dem = fn (string $dau) => count(array_filter(array_keys($tu), fn (string $k) => str_starts_with($k, $dau)));
    expect(SuaTu::doc($tep)->apDung([['card_key' => 'lw-v-00794-1', 'front' => 'eng', 'nghia' => 'tight', 'vi_du' => []]], $bc)[0]['nghia'])->toBe('tight; narrow')
        ->and(config('lernweb.mong_doi.tu-vung.sua_tu'))->toBe($dem('lw-v-') + $dem('lw-x-'))->and(config('lernweb.mong_doi.cum-tu.sua_tu'))->toBe($dem('lw-g-'))
        ->and(config('lernweb.mong_doi.tu-chu-de.sua_tu'))->toBe($dem('lw-s-'));
});
