<?php

use App\Support\Nghe\PhuDe\ChonNguonPhuDe;
use App\Support\Nghe\PhuDe\NguonPhuDeGia;
use App\Support\Nghe\PhuDe\NguonSupadata;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

// G5 tuần 4, mục tự kiểm 3: nguồn Supadata (Http giả). Địa chỉ, đầu khoá, mode=native; mã trạng thái thành đúng trạng thái;
// khoá không vào log.

const URL_SUPADATA = 'https://api.supadata.ai/v1/transcript*';

function supadata(): NguonSupadata
{
    return new NguonSupadata('sd-khoa-bi-mat', 'https://api.supadata.ai/v1', 5);
}

it('gửi đúng địa chỉ, đầu x-api-key, url dựng từ mã, lang, text=false, mode=native; 200 thành mảnh đúng mốc', function () {
    Http::fake([URL_SUPADATA => Http::response(['lang' => 'de', 'availableLangs' => ['de'], 'content' => [
        ['text' => 'Hallo und', 'offset' => 240, 'duration' => 3000, 'lang' => 'de'],
        ['text' => 'willkommen.', 'offset' => 2000.0, 'duration' => 2500, 'lang' => 'de'],
    ]])]);

    $kq = supadata()->lay('dQw4w9WgXcQ', 'de');

    expect($kq->trangThai)->toBe('ok')->and($kq->ngonNgu)->toBe('de')->and($kq->luot)->toBe(1)
        ->and($kq->manh)->toBe([['start_ms' => 240, 'end_ms' => 3240, 'text' => 'Hallo und'], ['start_ms' => 2000, 'end_ms' => 4500, 'text' => 'willkommen.']]);
    Http::assertSent(function (Request $r) {
        parse_str((string) parse_url($r->url(), PHP_URL_QUERY), $q);

        return $r->method() === 'GET' && str_starts_with($r->url(), 'https://api.supadata.ai/v1/transcript?')
            && $r->header('x-api-key') === ['sd-khoa-bi-mat']
            && $q === ['url' => 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'lang' => 'de', 'text' => 'false', 'mode' => 'native'];
    });
});

it('phần tử hỏng bị bỏ; không còn phần tử nào thì none', function () {
    Http::fake([URL_SUPADATA => Http::sequence()
        ->push(['lang' => 'en', 'content' => [['text' => 'ok.', 'offset' => 0, 'duration' => 1000], ['text' => 5, 'offset' => 0, 'duration' => 1], ['text' => 'x', 'offset' => -1, 'duration' => 1], ['text' => 'y', 'offset' => 'a', 'duration' => 1], 'chuoi']])
        ->push(['lang' => 'de', 'content' => []])]);

    $a = supadata()->lay('aaaaaaaaaaa', 'de');
    $b = supadata()->lay('aaaaaaaaaaa', 'de');

    expect($a->trangThai)->toBe('ok')->and($a->ngonNgu)->toBe('en')->and($a->manh)->toHaveCount(1)
        ->and([$b->trangThai, $b->luot])->toBe(['none', 1]);
});

it('mã trạng thái thành trạng thái', function (int|string $ma, string $mong, int $luot) {
    if ($ma === 'het_gio') {
        Http::fake([URL_SUPADATA => Http::failedConnection()]);
    } elseif ($ma === 'khong_json') {
        Http::fake([URL_SUPADATA => Http::response('<html>loi</html>', 200)]);
    } else {
        Http::fake([URL_SUPADATA => Http::response(['error' => 'x'], $ma)]);
    }

    $kq = supadata()->lay('aaaaaaaaaaa', 'de');

    expect([$kq->trangThai, $kq->luot, $kq->manh])->toBe([$mong, $luot, []]);
})->with([
    '206 không có phụ đề' => [206, 'none', 1],
    '403 bị giới hạn' => [403, 'video', 0],
    '404 không tồn tại' => [404, 'video', 0],
    '401 khoá sai' => [401, 'config', 0],
    '402 gói' => [402, 'config', 0],
    '429 hết lượt' => [429, 'limit', 0],
    '202 việc chạy nền' => [202, 'error', 0],
    '400' => [400, 'error', 0],
    '500' => [500, 'error', 0],
    'hết giờ chờ' => ['het_gio', 'error', 0],
    'thân không phải JSON' => ['khong_json', 'error', 0],
]);

it('thân quá 2 MB là lỗi', function () {
    expect(NguonSupadata::docTraLoi(str_repeat(' ', NguonSupadata::THAN_TOI_DA + 1))->trangThai)->toBe('error');
});

it('khoá không vào log; log chỉ có mã trạng thái và mã video', function () {
    Log::spy();
    Http::fake([URL_SUPADATA => Http::response(['error' => 'unauthorized'], 401)]);

    supadata()->lay('aaaaaaaaaaa', 'de');

    Log::shouldHaveReceived('warning')->withArgs(fn (string $chu, array $ngu) => $ngu === ['status' => 401, 'video' => 'aaaaaaaaaaa'] && ! str_contains($chu.json_encode($ngu), 'sd-khoa'));
});

it('chọn nguồn: giả khi SUB_DRIVER=fake; không có khoá thì không có nguồn; có khoá thì Supadata; production không dùng bộ giả', function () {
    expect(ChonNguonPhuDe::lay())->toBeInstanceOf(NguonPhuDeGia::class);
    config(['nghe.phu_de.bo' => null, 'nghe.phu_de.khoa' => ' ']);
    expect(ChonNguonPhuDe::lay())->toBeNull();
    config(['nghe.phu_de.khoa' => 'sd-1']);
    expect(ChonNguonPhuDe::lay())->toBeInstanceOf(NguonSupadata::class);

    config(['nghe.phu_de.bo' => 'fake', 'nghe.phu_de.khoa' => '']);
    app()->detectEnvironment(fn () => 'production');
    try {
        expect(ChonNguonPhuDe::lay())->toBeNull();
    } finally {
        app()->detectEnvironment(fn () => 'testing');
    }
});
