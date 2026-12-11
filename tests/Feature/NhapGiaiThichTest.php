<?php

use App\Support\NhapNoiDung\ChayThu;
use App\Support\NhapNoiDung\LuotNhap;
use Illuminate\Support\Facades\DB;

// Việc từ, nghe, đọc D4: lời giải thích (cards[].explain) ở đường nhập lernbuch-import v1: tạo mới, sửa (cũ → mới),
// file không có explain thì giữ lời đang có, hoàn tác trả lời cũ.

beforeEach(function () {
    $this->seed();
    $this->nv = nhanVien('content_reviewer');
});

function giaiThichCua(string $khoa): array
{
    $id = DB::table('cards')->where('card_key', $khoa)->whereNull('owner_user_id')->value('id');

    return DB::table('card_translations')->where('card_id', $id)->whereNotNull('note')->orderBy('lang')->pluck('note', 'lang')->all();
}

function mucCua(array $kq, string $khoa): array
{
    return collect($kq['items'])->first(fn ($m) => $m['kind'] === 'card' && $m['item_key'] === $khoa);
}

it('tạo mới: lời giải thích vào card_translations.note theo tiếng; thẻ không có explain thì note trống', function () {
    nhapLuot(luotMau(nguoi: $this->nv), $this->nv);
    expect(giaiThichCua('de-broetchen'))->toHaveKeys(['vi', 'en'])
        ->and(giaiThichCua('de-broetchen')['vi'])->toStartWith('Ổ bánh mì nhỏ')
        ->and(giaiThichCua('de-bestellen'))->toHaveKeys(['vi'])->not->toHaveKey('en')
        ->and(giaiThichCua('de-apfel'))->toBe([]);
});

it('chạy thử: nhập lại y hệt là giữ nguyên; đổi lời giải thích là sửa với đúng một trường; file không có explain thì không đụng', function () {
    nhapLuot(luotMau(nguoi: $this->nv), $this->nv);
    expect(mucCua(ChayThu::lap(fileMauNhap()), 'de-broetchen')['action'])->toBe('same');

    $m = mucCua(ChayThu::lap(fileMauNhap(fn ($d) => $d->cards[2]->explain->en = 'Bread roll.')), 'de-broetchen');
    expect($m['action'])->toBe('update')->and($m['diff'])->toHaveCount(1)
        ->and($m['diff'][0])->toMatchArray(['field' => 'giai_thich.en', 'new' => 'Bread roll.']);

    // Bỏ explain khỏi file: không có trường giải thích để so, thẻ giữ nguyên
    expect(mucCua(ChayThu::lap(fileMauNhap(function ($d) {
        unset($d->cards[2]->explain);
    })), 'de-broetchen')['action'])->toBe('same');
});

it('lượt sửa: ghi lời mới; lượt sau không có explain giữ lời đang có; hoàn tác trả lời cũ', function () {
    nhapLuot(luotMau(nguoi: $this->nv), $this->nv);
    $cu = giaiThichCua('de-broetchen');

    $sua = luotMau(fn ($d) => $d->cards[2]->explain = (object) ['vi' => 'Lời mới.'], $this->nv);
    nhapLuot($sua, $this->nv);
    expect(giaiThichCua('de-broetchen'))->toBe(['en' => $cu['en'], 'vi' => 'Lời mới.']);

    LuotNhap::hoanTac($sua, $this->nv);
    expect(giaiThichCua('de-broetchen'))->toBe($cu);

    $khong = luotMau(function ($d) {
        unset($d->cards[2]->explain);
        $d->cards[2]->meanings->vi = ['bánh mì tròn nhỏ'];
    }, $this->nv);
    nhapLuot($khong, $this->nv);
    expect(giaiThichCua('de-broetchen'))->toBe($cu);
});

it('file lỗi: explain rỗng, thiếu nghĩa cùng tiếng, quá 300 ký tự', function () {
    expect(array_column(luotMau(fn ($d) => $d->cards[0]->explain = new stdClass, $this->nv)->errors, 'code'))->toBe(['explain'])
        ->and(array_column(luotMau(function ($d) {
            unset($d->cards[0]->meanings->en);
            $d->cards[0]->explain = (object) ['en' => 'Apple.'];
        }, $this->nv)->errors, 'code'))->toBe(['explain'])
        ->and(array_column(luotMau(fn ($d) => $d->cards[0]->explain = (object) ['vi' => str_repeat('a', 301)], $this->nv)->errors, 'code'))->toBe(['schema']);
});
