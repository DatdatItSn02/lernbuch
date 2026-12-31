<?php

use App\Models\User;
use App\Support\DichMay\KhoBanDich;
use App\Support\NhapLernweb\DocBanDich;
use App\Support\NhapLernweb\SuaKhoaHoc;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

// Hoàn thiện A1, A2 chặng 2 (docs/viec-hoan-thien-a1-a2.md): file sửa nội dung đã duyệt đè lên dữ liệu gốc lúc nhập gói khoa-hoc.
// Mẫu tests/fixtures/lernweb, chương K01 (24 câu).

beforeEach(fn () => $this->seed());

/**
 * @param  array<string, mixed>  $d
 * @param  array<string, string>  $giai  mã câu → lời giải thích
 */
function datFileSua(array $d, array $giai = []): void
{
    $tep = tempnam(sys_get_temp_dir(), 'sua');
    file_put_contents($tep, json_encode(['chuong' => ['K01' => 24], ...$d], JSON_UNESCAPED_UNICODE));
    $tepGiai = tempnam(sys_get_temp_dir(), 'giai');
    file_put_contents($tepGiai, json_encode(['cau' => $giai], JSON_UNESCAPED_UNICODE));
    config(['lernweb.sua' => $tep, 'lernweb.giai_thich' => $tepGiai]);
}

/** @return array<string, mixed> */
function nhapCoSua(int $maThoat = 0): array
{
    $json = tempnam(sys_get_temp_dir(), 'lws');
    test()->artisan('app:nhap-lernweb', ['goi' => 'khoa-hoc', 'nguon' => base_path('tests/fixtures/lernweb'), '--json' => $json, '--ghi' => true])
        ->assertExitCode($maThoat)->run();

    return json_decode((string) file_get_contents($json), true) ?? [];
}

function cauSua(string $ma): ?stdClass
{
    return DB::table('exercises')->where('sig', 'lw:K01.'.$ma)->first();
}

/** @return array<int|string, mixed> */
function cotSua(string $ma, string $cot): array
{
    return json_decode((string) cauSua($ma)?->{$cot}, true) ?? [];
}

it('sửa đề, đáp án, lựa chọn, thêm đáp án, lời dặn, đoạn chữ; chạy lại không sửa gì', function () {
    datFileSua([
        'cau' => [
            'K01.S01.B04.Ü1.01' => ['q' => 'Es ist spät.', 'a' => 'b', 'lua_chon' => ['a' => 'Mahlzeit!']],
            'K01.S01.B04.Ü2.01' => ['them' => ['war']],
            'K01.S01.B04.Ü3.01' => ['a' => 'Wie heißt du?'],
            'K01.S01.B04.Ü4.01' => ['them' => ['Ana bin ich.']],
            'K01.S01.B04.Ü5.01' => ['a' => 'Ich heiße Lea.'],
            'K01.S01.B04.Ü7.01' => ['q' => 'Der Zug fährt um 9 Uhr ___.', 'a' => 'ab'],
            'K01.S02.B01.Ü9.02' => ['a' => 'richtig'],
        ],
        'nhom' => ['K01.S01.B04.Ü6' => ['loi_dan' => 'Was passt zusammen? — Match.', 'lua_chon' => ['a' => 'Aus Köln.']]],
        'doan' => [['ma' => 'K01.S01.B02', 'cu' => '| Ana | Hallo! | Hi! |', 'moi' => '| Lea | Hallo! | Hi! |'], ['ma' => 'K01.S03', 'cu' => 'laut', 'moi' => 'leise']],
    ]);
    $bc = nhapCoSua();

    expect($bc['loi'])->toBe([])->and($bc['so'])->toMatchArray(['sua_cau' => 7, 'sua_bo_bai' => 1, 'sua_doan' => 2])
        ->and(cauSua('S01.B04.Ü1.01')->prompt)->toBe('Es ist spät.')
        ->and(cotSua('S01.B04.Ü1.01', 'choices'))->toBe(['Mahlzeit!', 'Gute Nacht!'])->and(cotSua('S01.B04.Ü1.01', 'answers'))->toBe(['Gute Nacht!'])
        ->and(cotSua('S01.B04.Ü2.01', 'answers'))->toContain('war')->toHaveCount(2)
        ->and(cotSua('S01.B04.Ü3.01', 'answers'))->toBe(['Wie heißt du?'])
        ->and(cauSua('S01.B04.Ü4.01')->kind)->toBe('order')->and(cotSua('S01.B04.Ü4.01', 'answers'))->toBe(['Ich bin Ana', 'Ana bin ich'])
        ->and(cotSua('S01.B04.Ü5.01', 'answers'))->toBe(['Ich heiße Lea.'])
        ->and(cotSua('S01.B04.Ü7.01', 'answers'))->toBe(['ab'])->and(cauSua('S01.B04.Ü7.01')->hint)->toBeNull()
        ->and(cotSua('S02.B01.Ü9.02', 'answers'))->toBe(['richtig'])
        ->and(cotSua('S01.B04.Ü6.01', 'choices'))->toBe(['Aus Köln.', 'In Wien.'])
        ->and(cotSua('S01.B04.Ü6.02', 'extra')['instr'])->toBe('Was passt zusammen? — Match.')
        ->and(DB::table('course_blocks')->where('code', 'K01.S01.B02')->value('body'))->toContain('| Lea |')->not->toContain('| Ana |')
        ->and(DB::table('course_sections')->where('code', 'K01.S03')->value('intro'))->toBe('Lesen Sie leise.');

    foreach (nhapCoSua()['ghi'] as $muc => $g) {
        expect([$muc, $g['tao'], $g['sua']])->toBe([$muc, 0, 0]);
    }
});

it('ẩn câu đã nhập: về nháp, số câu của bộ giảm, tiến độ còn, người đã làm vẫn mở được bài', function () {
    config(['lernweb.sua' => null]);
    nhapCoSua();
    $this->actingAs(User::factory()->create());
    $id = cauSua('S01.B04.Ü2.01')->id;
    $bay = (int) now()->getTimestampMs();
    $this->postJson('/api/v1/bai-tap/ket-qua', [
        'uid' => (string) Str::ulid(), 'mode' => 'set', 'grading' => 'instant', 'set' => 'lw-k01-s01-b04', 'started_at_ms' => $bay - 60000, 'finished_at_ms' => $bay,
        'items' => [['id' => $id, 'answer' => 'falsch']],
    ])->assertOk();

    datFileSua(['bo' => ['K01.S01.B04.Ü2.01']]);
    $bc = nhapCoSua();

    expect($bc['so']['cau_an'])->toBe(1)->and($bc['ghi']['cau_an'])->toBe(['tao' => 0, 'sua' => 1, 'giu' => 0])
        ->and(collect($bc['canh_bao'])->contains(fn ($c) => str_contains($c, 'không còn trong file')))->toBeFalse()
        ->and(cauSua('S01.B04.Ü2.01'))->toMatchObject(['id' => $id, 'status' => 'draft', 'deleted_at' => null])
        ->and(DB::table('user_exercise_stats')->where('exercise_id', $id)->exists())->toBeTrue()
        ->and(DB::table('exercise_sets')->where('slug', 'lw-k01-s01-b04')->value('item_count'))->toBe(13);

    $bo = $this->getJson('/api/v1/khoa-hoc/K01/S01')->assertOk()->json('meta.sets')['K01.S01.B04'];
    expect($bo)->toMatchArray(['items' => 13, 'answered' => 0, 'wrong' => 0])
        ->and($this->getJson('/api/v1/bai-tap/phien?bo=lw-k01-s01-b04&thu_tu=1&n=60')->assertOk()->json('data'))->toHaveCount(13);
    expect(nhapCoSua()['ghi']['cau_an'])->toBe(['tao' => 0, 'sua' => 0, 'giu' => 1]);
});

it('mã lạ, đoạn không thấy, lựa chọn lạ, ẩn hết câu của khối: mã 1, không ghi gì', function (array $sua, string $chu) {
    datFileSua($sua);
    $bc = nhapCoSua(1);

    expect(implode("\n", $bc['loi']))->toContain($chu)->and(DB::table('course_chapters')->count())->toBe(0);
})->with([
    'mã câu' => [['cau' => ['K01.S01.B04.Ü2.99' => ['q' => 'x']]], 'K01.S01.B04.Ü2.99'],
    'mã phần' => [['doan' => [['ma' => 'K01.S88', 'cu' => 'a', 'moi' => 'b']]], 'K01.S88'],
    'đoạn' => [['doan' => [['ma' => 'K01.S01.B02', 'cu' => 'gibt es nicht', 'moi' => 'b']]], 'không thấy đoạn'],
    'lựa chọn' => [['cau' => ['K01.S01.B04.Ü1.01' => ['lua_chon' => ['z' => 'x']]]], 'không có lựa chọn "z"'],
    'thêm đáp án cho trắc nghiệm' => [['cau' => ['K01.S01.B04.Ü1.01' => ['them' => ['x']]]], 'không nhận thêm đáp án'],
    'ẩn hết' => [['bo' => ['K01.S03.B00.Ü11.01']], 'ẩn hết câu của khối'],
]);

it('chương trùng mã khác số câu thì không đụng; file hỏng thì dừng, mã 2', function () {
    datFileSua(['chuong' => ['K01' => 140], 'bo' => ['K01.S01.B04.Ü2.01'], 'cau' => ['K01.S99.B00.Ü1.01' => ['q' => 'x']]]);
    $bc = nhapCoSua();
    expect($bc['so'])->not->toHaveKey('cau_an')->and(cauSua('S01.B04.Ü2.01')->status)->toBe('published');

    config(['lernweb.sua' => '/khong/co.json']);
    nhapCoSua(2);
});

it('lời giải thích vào câu mọi dạng, câu ẩn thì không; mã lạ là lỗi; file hỏng thì dừng', function () {
    datFileSua(['bo' => ['K01.S01.B04.Ü2.02'], 'cau' => ['K01.S01.B04.Ü2.01' => ['them' => ['war']]]], [
        'K01.S01.B04.Ü1.01' => 'Use it at night.', 'K01.S01.B04.Ü2.01' => 'Er takes ist.', 'K01.S01.B04.Ü2.02' => 'Hidden.', 'K01.S01.B04.Ü4.01' => 'The verb is second.',
    ]);
    $bc = nhapCoSua();
    expect($bc['loi'])->toBe([])->and($bc['so']['giai_thich'])->toBe(3)
        ->and(cauSua('S01.B04.Ü1.01')->explanation)->toBe('Use it at night.')
        ->and(cauSua('S01.B04.Ü2.01')->explanation)->toBe('Er takes ist.')
        ->and(cauSua('S01.B04.Ü4.01')->explanation)->toBe('The verb is second.')
        ->and(cauSua('S01.B04.Ü3.01')->explanation)->toBeNull()
        ->and(nhapCoSua()['ghi']['cau'])->toMatchArray(['tao' => 0, 'sua' => 0]);

    datFileSua([], ['K01.S01.B04.Ü2.99' => 'x']);
    expect(implode("\n", nhapCoSua(1)['loi']))->toContain('K01.S01.B04.Ü2.99');

    config(['lernweb.giai_thich' => '/khong/co.json']);
    nhapCoSua(2);
});

it('lời giải thích thật: đủ bản tiếng Việt, không giải thích câu đã ẩn, chương nào cũng có số câu', function () {
    $sua = json_decode((string) file_get_contents(config('lernweb.sua')), true);
    $giai = json_decode((string) file_get_contents(config('lernweb.giai_thich')), true)['cau'];
    [$dich, $loi] = DocBanDich::doc(database_path('data/ban-dich'), 'vi');

    expect($loi)->toBe([])->and($giai)->toHaveCount(config('lernweb.mong_doi.khoa-hoc.giai_thich'))
        ->and(array_intersect($sua['bo'], array_keys($giai)))->toBe([]);

    foreach ($giai as $ma => $chu) {
        expect($sua['chuong'])->toHaveKey(substr($ma, 0, 3))->and($dich)->toHaveKey(KhoBanDich::khoa($chu));
    }
});

it('file sửa thật: đọc được, không vừa ẩn vừa sửa một câu, số khớp config', function () {
    $d = json_decode((string) file_get_contents(database_path('data/lernweb-sua.json')), true);
    $mong = config('lernweb.mong_doi.khoa-hoc');

    expect(SuaKhoaHoc::doc(database_path('data/lernweb-sua.json')))->toBeInstanceOf(SuaKhoaHoc::class)
        ->and(array_intersect($d['bo'], array_keys($d['cau'])))->toBe([])
        ->and([count($d['cau']), count($d['nhom']), count($d['doan']), count($d['bo'])])
        ->toBe([$mong['sua_cau'], $mong['sua_bo_bai'], $mong['sua_doan'], $mong['cau_an']]);

    foreach ([...$d['bo'], ...array_keys($d['cau']), ...array_keys($d['nhom']), ...array_column($d['doan'], 'ma')] as $ma) {
        expect($d['chuong'])->toHaveKey(substr($ma, 0, 3));
    }
});
