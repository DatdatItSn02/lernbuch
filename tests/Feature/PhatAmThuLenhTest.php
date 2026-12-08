<?php

use App\Console\Commands\PhatAmThu;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Sleep;

// T9: lệnh app:phat-am-thu (workflow phat-am-thu) với Azure giả qua Http::fake: số lượt, mã thoát, bốn kết luận, không lộ khoá.

const KHOA_AZURE_THU = 'khoa-azure-thu-bi-mat-456';

const MAU_PHAT_AM_THU = ['dung-cau', 'dung-tu', 'sai-tu', 'bo-tu', 'im-lang', 'on', 'khong-mau', 'dai'];

beforeEach(function () {
    config(['ai.azure.khoa' => KHOA_AZURE_THU, 'ai.azure.vung' => '', 'ai.azure.goc' => 'https://azure.test/stt']);
    Sleep::fake();
    Http::preventStrayRequests();
    $this->vao = sys_get_temp_dir().'/phat-am-vao-'.uniqid();
    $this->ra = sys_get_temp_dir().'/phat-am-ra-'.uniqid();
    File::ensureDirectoryExists($this->vao);
    $ds = [];

    foreach (MAU_PHAT_AM_THU as $id) {
        file_put_contents($this->vao.'/'.$id.'.wav', wavMau(1.0));
        $ds[] = ['id' => $id, 'file' => $id.'.wav', 'cau_mau' => $id === 'khong-mau' ? '' : 'Ich möchte zwei Brötchen, bitte.', 'mong_doi' => '…'];
    }

    file_put_contents($this->vao.'/danh-sach.json', json_encode($ds));
});

afterEach(function () {
    File::deleteDirectory($this->vao);
    File::deleteDirectory($this->ra);
});

/** @param list<array{0: string, 1: string}> $tu */
function traLoiAzure(array $tu, bool $am = false, string $trangThai = 'Success'): array
{
    return ['RecognitionStatus' => $trangThai, 'NBest' => $trangThai !== 'Success' ? [] : [[
        'PronScore' => 80.0, 'AccuracyScore' => 82.0, 'FluencyScore' => 90.0, 'CompletenessScore' => 75.0,
        'Words' => array_map(fn ($t) => ['Word' => $t[0], 'AccuracyScore' => 70.0, 'ErrorType' => $t[1]]
            + ($am ? ['Phonemes' => [['Phoneme' => 'a', 'AccuracyScore' => 88.0]]] : []), $tu),
    ]]];
}

/** Azure giả: $doi(số thứ tự 1–8) trả câu trả lời; mặc định mỗi mẫu một dạng hợp với tên. */
function giaAzure(?Closure $doi = null, bool $am = true, bool $saiDanhDau = true, bool $boDanhDau = true): void
{
    $n = 0;
    Http::fake(['azure.test/*' => function () use (&$n, $doi, $am, $saiDanhDau, $boDanhDau) {
        $n++;
        $mac = match (MAU_PHAT_AM_THU[$n - 1] ?? 'thua') {
            'sai-tu' => traLoiAzure([['ich', 'None'], ['zwei', $saiDanhDau ? 'Mispronunciation' : 'None']], $am),
            'bo-tu' => traLoiAzure([['ich', 'None'], ['zwei', $boDanhDau ? 'Omission' : 'None']], $am),
            'im-lang' => traLoiAzure([], false, 'InitialSilenceTimeout'),
            'on' => traLoiAzure([], false, 'NoMatch'),
            default => traLoiAzure([['ich', 'None'], ['möchte', 'None']], $am),
        };

        return $doi !== null ? ($doi($n) ?? Http::response($mac)) : Http::response($mac);
    }]);
}

it('đủ 8 mẫu: gửi đúng 8 lượt, khoá chỉ ở đầu yêu cầu, bốn kết luận là có, hai file không chứa khoá; mã 0', function () {
    giaAzure();

    $this->artisan('app:phat-am-thu', ['--vao' => $this->vao, '--ra' => $this->ra])
        ->expectsOutputToContain('Từ đọc sai bị đánh dấu: có')
        ->expectsOutputToContain('KẾT QUẢ: mọi lượt nhận HTTP 200')
        ->doesntExpectOutputToContain(KHOA_AZURE_THU)
        ->assertExitCode(0);

    Http::assertSentCount(8);
    Http::assertSent(fn (Request $r) => $r->header('Ocp-Apim-Subscription-Key')[0] === KHOA_AZURE_THU
        && str_contains($r->url(), 'language=de-DE&format=detailed')
        && ! str_contains($r->url(), KHOA_AZURE_THU));
    Http::assertSent(fn (Request $r) => json_decode(base64_decode($r->header('Pronunciation-Assessment')[0]), true)['ReferenceText'] === '');
    Sleep::assertSleptTimes(7);

    $md = (string) file_get_contents($this->ra.'/ket-qua.md');
    $json = (string) file_get_contents($this->ra.'/ket-qua.json');
    expect($md)->toContain('- Azure trả điểm từng âm cho tiếng Đức: **có**')
        ->toContain('- Từ bỏ sót bị đánh dấu: **có**')
        ->toContain('- Chấm được khi không có câu mẫu: **có**')
        ->toContain('zwei: Mispronunciation')
        ->toContain('InitialSilenceTimeout')
        ->and(substr_count($md, "\n| ") - 2)->toBe(8)
        ->and($md)->not->toContain(KHOA_AZURE_THU)
        ->and($json)->not->toContain(KHOA_AZURE_THU)
        ->and(json_decode($json, true)['mau'])->toHaveCount(8)
        ->and(json_decode($json, true)['mau'][4]['tra_loi']['RecognitionStatus'])->toBe('InitialSilenceTimeout');
});

it('kết luận ra không khi Azure không trả điểm âm, không đánh dấu từ sai, bỏ sót, không chấm được khi thiếu câu mẫu', function () {
    giaAzure(fn (int $n) => MAU_PHAT_AM_THU[$n - 1] === 'khong-mau' ? Http::response(traLoiAzure([], false, 'Error')) : null, am: false, saiDanhDau: false, boDanhDau: false);

    $this->artisan('app:phat-am-thu', ['--vao' => $this->vao, '--ra' => $this->ra])->assertExitCode(0);

    expect(PhatAmThu::ketLuan(json_decode((string) file_get_contents($this->ra.'/ket-qua.json'), true)['mau']))
        ->toBe(['am' => false, 'sai' => false, 'bo' => false, 'khong_mau' => false])
        ->and((string) file_get_contents($this->ra.'/ket-qua.md'))->toContain('- Từ đọc sai bị đánh dấu: **không**');
});

it('một lượt trả 500 hoặc mất kết nối: vẫn chạy hết 8 lượt, mã 1', function (Closure $hong) {
    giaAzure(fn (int $n) => $n === 3 ? $hong() : null);

    $this->artisan('app:phat-am-thu', ['--vao' => $this->vao, '--ra' => $this->ra])
        ->expectsOutputToContain('KẾT QUẢ: 1 lượt hỏng')
        ->assertExitCode(1);

    Http::assertSentCount(8);
    expect(json_decode((string) file_get_contents($this->ra.'/ket-qua.json'), true)['ket_luan']['sai'])->toBeFalse();
})->with([
    'HTTP 500' => [fn () => Http::response('lỗi', 500)],
    'mất kết nối' => [fn () => Http::failedConnection()],
]);

it('thiếu khoá hoặc thiếu vùng: báo Chưa có AZURE_SPEECH_KEY, mã 2, không gọi mạng, không ghi file', function (array $cauHinh) {
    config($cauHinh);
    Http::fake();

    $this->artisan('app:phat-am-thu', ['--vao' => $this->vao, '--ra' => $this->ra])
        ->expectsOutputToContain('✘ Chưa có AZURE_SPEECH_KEY')
        ->assertExitCode(2);

    Http::assertNothingSent();
    expect(is_dir($this->ra))->toBeFalse();
})->with([
    'khoá rỗng' => [['ai.azure.khoa' => '  ']],
    'không có vùng và địa chỉ' => [['ai.azure.goc' => '', 'ai.azure.vung' => '']],
]);

it('production: từ chối, mã 2, không gọi mạng', function () {
    Http::fake();
    app()->detectEnvironment(fn () => 'production');

    $this->artisan('app:phat-am-thu', ['--vao' => $this->vao, '--ra' => $this->ra])
        ->expectsOutputToContain('✘ Không chạy app:phat-am-thu ở production')
        ->assertExitCode(2);

    Http::assertNothingSent();
});

it('không có danh-sach.json: mã 2, không gọi mạng', function () {
    Http::fake();

    $this->artisan('app:phat-am-thu', ['--vao' => $this->vao.'/khong-co', '--ra' => $this->ra])
        ->expectsOutputToContain('✘ Không đọc được danh-sach.json')
        ->assertExitCode(2);

    Http::assertNothingSent();
});

// Cổng G5 (docs/viec-cong-g5.md 1.3): hai lượt Azure nhận chữ như bài nói
it('cổng G5: --nhan-chu gửi thêm hai lượt nhận chữ (format=simple, không đầu chấm phát âm); khớp từ 70% trở lên thì có', function (string $chu, bool $co) {
    giaAzure(fn (int $n) => $n > 8 ? Http::response(['RecognitionStatus' => 'Success', 'DisplayText' => $chu]) : null);

    $this->artisan('app:phat-am-thu', ['--vao' => $this->vao, '--ra' => $this->ra, '--nhan-chu' => true])
        ->expectsOutputToContain('Azure nhận chữ tiếng Đức khi không có câu mẫu: '.($co ? 'có' : 'không'))
        ->assertExitCode(0);

    Http::assertSentCount(10);
    Http::assertSent(fn (Request $r) => str_contains($r->url(), 'format=simple') && $r->header('Pronunciation-Assessment') === []);
    $json = json_decode((string) file_get_contents($this->ra.'/ket-qua.json'), true);
    expect($json['nhan_chu'])->toHaveCount(2)->and(array_column($json['nhan_chu'], 'id'))->toBe(['dung-cau', 'dai'])
        ->and($json['ket_luan']['nhan_chu'])->toBe($co)
        ->and($json['giay_nhan_chu'])->toBeGreaterThan(0)
        ->and(config('cache.default'))->toBe('array'); // CI không có database
})->with([
    'đủ từ, khác hoa thường và dấu câu' => ['ich möchte zwei Brötchen bitte', true],
    'thiếu ba trên năm từ' => ['Ich möchte', false],
]);

it('cổng G5: lượt nhận chữ lỗi thì mã 1; không có --nhan-chu thì chỉ 8 lượt như cũ; hàm khớp', function () {
    giaAzure(fn (int $n) => $n > 8 ? Http::response('lỗi', 500) : null);

    $this->artisan('app:phat-am-thu', ['--vao' => $this->vao, '--ra' => $this->ra, '--nhan-chu' => true])->assertExitCode(1);
    expect(json_decode((string) file_get_contents($this->ra.'/ket-qua.json'), true)['ket_luan']['nhan_chu'])->toBeFalse()
        ->and(PhatAmThu::khop('Ich möchte zwei Brötchen, bitte.', 'ICH möchte zwei brötchen'))->toBe(0.8)
        ->and(PhatAmThu::khop('', 'x'))->toBe(0.0)
        ->and(PhatAmThu::ketLuanNhanChu([]))->toBeFalse();
});
