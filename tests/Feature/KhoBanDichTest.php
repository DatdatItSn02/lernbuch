<?php

use App\Support\DichMay\KhoBanDich;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\DB;

// G3 tuần 3, mục tự kiểm 2: nhận ra chuỗi tiếng Việt, khoá của chuỗi gốc, tra bản dịch bằng một truy vấn.

function themBanDich(string $goc, string $dich, bool $daDuyet = false, string $lang = 'en'): void
{
    DB::table('content_translations')->insert([
        'lang' => $lang, 'src_hash' => KhoBanDich::khoa($goc), 'src_text' => $goc, 'text' => $dich, 'kind' => 'grammar_text', 'origin' => 'machine',
        'reviewed_at' => $daDuyet ? time() : null, 'created_at' => time(), 'updated_at' => time(),
    ]);
}

it('laTiengViet: đúng với câu Việt (cả chữ hoa); sai với câu Đức, câu Anh, chữ Hán, chữ Pháp mượn', function (string $chu, bool $viet) {
    expect(KhoBanDich::laTiengViet($chu))->toBe($viet);
})->with([
    'câu Việt' => ['Danh từ số nhiều luôn đi với mạo từ die.', true],
    'chữ hoa' => ['ĐẠI TỪ', true],
    'chỉ có ã' => ['Đã xong', true],
    'tiếng Đức có ä ö ü ß' => ['Die Brötchen sind süß und größer.', false],
    'tiếng Anh' => ['Every noun has a gender.', false],
    'chữ Hán' => ['物主代词表示“谁的”', false],
    'chữ Hán lẫn chữ Việt' => ['Nghĩa: 你好 xin chào', false],
    'à la carte, Café' => ['à la carte im Café', false],
    'rỗng' => ['', false],
]);

it('khoa: giống nhau khi khác dạng Unicode hoặc khoảng trắng hai đầu; khác nhau khi khác một chữ hay khoảng trắng bên trong', function () {
    $nfd = "Mo\u{0323}\u{0302}t";
    expect(KhoBanDich::khoa('Một'))->toBe(KhoBanDich::khoa($nfd))
        ->and(KhoBanDich::khoa("  Một\n"))->toBe(KhoBanDich::khoa('Một'))
        ->and(KhoBanDich::khoa('Mốt'))->not->toBe(KhoBanDich::khoa('Một'))
        ->and(KhoBanDich::khoa("a\nb"))->not->toBe(KhoBanDich::khoa('a b'))
        ->and(KhoBanDich::khoa('Một'))->toHaveLength(64);
});

it('tra: một truy vấn cho cả danh sách, đúng tiếng, đánh dấu đã duyệt; danh sách rỗng thì không truy vấn', function () {
    themBanDich('Ví dụ', 'Examples', true);
    themBanDich('Bảng mạo từ', 'Article table');
    themBanDich('Bảng mạo từ', 'Tabla de artículos', false, 'es');

    DB::enableQueryLog();
    $ban = KhoBanDich::tra(['Ví dụ', 'Bảng mạo từ', 'Chưa dịch', 'Ví dụ', '  '], 'en');
    expect(DB::getQueryLog())->toHaveCount(1);

    expect($ban)->toHaveCount(2)
        ->and($ban[KhoBanDich::khoa('Ví dụ')])->toBe(['text' => 'Examples', 'da_duyet' => true])
        ->and($ban[KhoBanDich::khoa('Bảng mạo từ')])->toBe(['text' => 'Article table', 'da_duyet' => false]);

    DB::flushQueryLog();
    expect(KhoBanDich::tra([], 'en'))->toBe([])->and(KhoBanDich::tra(['', ' '], 'en'))->toBe([])->and(DB::getQueryLog())->toBe([]);
    DB::disableQueryLog();
});

it('dich: đã duyệt ok, chưa duyệt mt, thiếu mà là tiếng Việt vi, còn lại giữ nguyên; bat() chỉ khi giao diện tiếng Anh', function () {
    themBanDich('Ví dụ', 'Examples', true);
    themBanDich('Bảng mạo từ', 'Article table');
    $ban = KhoBanDich::tra(['Ví dụ', 'Bảng mạo từ'], 'en');

    expect(KhoBanDich::dich('Ví dụ', $ban))->toBe(['Examples', 'ok'])
        ->and(KhoBanDich::dich('Bảng mạo từ', $ban))->toBe(['Article table', 'mt'])
        ->and(KhoBanDich::dich('Chưa dịch', $ban))->toBe(['Chưa dịch', 'vi'])
        ->and(KhoBanDich::dich('der Tisch → die Tische', $ban))->toBe(['der Tisch → die Tische', null]);

    App::setLocale('vi');
    expect(KhoBanDich::bat())->toBeFalse();
    App::setLocale('en');
    expect(KhoBanDich::bat())->toBeTrue();
});
