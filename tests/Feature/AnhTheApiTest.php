<?php

use App\Models\User;
use App\Support\NoiDung;
use Illuminate\Support\Facades\DB;

// Giao diện L, đợt 14: thẻ có ảnh chụp thật (image = p-<mã>) thì API trả image_url (4:3) và image_thumb (vuông); không thì không có khoá.

function theCoAnh(string $khoa, ?string $anh): int
{
    return DB::table('cards')->insertGetId(['lang' => 'de', 'collection' => 'vocab', 'card_key' => $khoa, 'front' => 'der Hund',
        'status' => 'published', 'image' => $anh, 'created_at' => time()]);
}

it('ảnh p-…: image_url và image_thumb trỏ vào kho anh-tu; lỗi: mã OpenMoji hay không ảnh thì không có hai khoá', function () {
    $u = User::factory()->create();
    $co = theCoAnh('thu-anh-1', 'p-abc123');
    $emoji = theCoAnh('thu-anh-2', '1F436');
    $khong = theCoAnh('thu-anh-3', null);

    $ds = collect(NoiDung::tomTat(NoiDung::cacThe($u)->whereIn('cards.id', [$co, $emoji, $khong])->get(), $u))->keyBy('id');

    expect($ds[$co]['image'])->toBe('p-abc123')
        ->and($ds[$co]['image_url'])->toEndWith('/anh-tu/abc123.jpg')
        ->and($ds[$co]['image_thumb'])->toEndWith('/anh-tu/abc123-v.jpg')
        ->and($ds[$emoji])->not->toHaveKey('image_url')->not->toHaveKey('image_thumb')
        ->and($ds[$khong])->not->toHaveKey('image_url');
});
