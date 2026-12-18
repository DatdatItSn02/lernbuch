<?php

use App\Models\User;
use App\Support\Nghe\BaiNghe;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

// Đức–Anh đợt 7a (docs/viec-de-en-dot-7a.md mục 5): app:nghe-can-tao in bài thiếu file, app:nghe-dang-ky ghi file, mốc và xuất
// bản; mọi ca sai của manifest. Bài lấy từ mẫu khoá học (K01: một Dialog, một Hörtext). Dùng nhapGoiLw của NhapLernwebKhoaHocTest.

beforeEach(function () {
    $this->seed();
    Storage::fake(BaiNghe::O);
    nhapGoiLw(['--ghi' => true]);
    // Bài để nháp (đợt 7b: gói nghe xuất bản bài giọng máy) để thấy dang-ky xuất bản
    nhapGoiLw(['--ghi' => true, '--ban-nhap' => true], goi: 'nghe');
});

/** @return list<array<string, mixed>> */
function canTaoNghe(array $them = []): array
{
    Artisan::call('app:nghe-can-tao', $them);

    return array_map(fn ($d) => json_decode($d, true), array_values(array_filter(explode("\n", Artisan::output()))));
}

/** WAV im lặng 8 kHz 8 bit dài $ms trên ổ nghe; trả số byte. */
function wavNghe(string $duong, int $ms): int
{
    $mau = str_repeat("\x80", intdiv(8000 * $ms, 1000));
    Storage::disk(BaiNghe::O)->put($duong, 'RIFF'.pack('V', 36 + strlen($mau)).'WAVEfmt '.pack('VvvVVvv', 16, 1, 1, 8000, 8000, 1, 8).'data'.pack('V', strlen($mau)).$mau);

    return Storage::disk(BaiNghe::O)->size($duong);
}

/** Dòng manifest đúng cho bài một câu K01.S05.B02. */
function dongNghe(array $doi = []): array
{
    return ['code' => 'K01.S05.B02', 'path' => 'lernweb/K01.S05.B02.wav', 'bytes' => wavNghe('lernweb/K01.S05.B02.wav', 1000), 'duration_ms' => 1000,
        'voice' => 'de_DE-thu', 'segments' => [['sort' => 1, 'start_ms' => 0, 'end_ms' => 1000]], ...$doi];
}

function dangKyNghe(array $dong, array $them = [], int $ma = 0): void
{
    $tep = tempnam(sys_get_temp_dir(), 'ngm');
    file_put_contents($tep, implode("\n", array_map(fn ($d) => is_string($d) ? $d : json_encode($d), $dong))."\n");
    test()->artisan('app:nghe-dang-ky', ['manifest' => $tep, ...$them])->assertExitCode($ma)->run();
}

it('can-tao: in bài nhập thiếu file kèm câu và người nói; không in bài riêng, bài không có mã, bài đã có file (trừ --tat-ca)', function () {
    taoBaiNghe(['owner_user_id' => User::factory()->create()->id, 'status' => 'published']);
    taoBaiNghe(['status' => 'published']);
    $ds = canTaoNghe();

    expect(array_column($ds, 'code'))->toBe(['K01.S01.B02', 'K01.S05.B02'])
        ->and($ds[0])->toBe(['code' => 'K01.S01.B02', 'level' => 1, 'segments' => [['sort' => 1, 'speaker' => 'Ana', 'text' => 'Hallo!']]]);

    DB::table('listening_clips')->where('code', 'K01.S01.B02')->update(['audio_path' => 'lernweb/K01.S01.B02.wav']);
    expect(array_column(canTaoNghe(), 'code'))->toBe(['K01.S05.B02'])
        ->and(array_column(canTaoNghe(['--tat-ca' => true]), 'code'))->toBe(['K01.S01.B02', 'K01.S05.B02'])
        ->and(canTaoNghe(['--gioi-han' => 1]))->toHaveCount(1);
});

it('dang-ky: ghi file, mốc, giọng, xuất bản; API trả audio_url; chạy lại không đổi', function () {
    dangKyNghe([dongNghe()]);
    $bai = DB::table('listening_clips')->where('code', 'K01.S05.B02')->first();

    expect($bai)->toMatchObject(['audio_path' => 'lernweb/K01.S05.B02.wav', 'voice' => 'de_DE-thu', 'timed' => 1, 'status' => 'published', 'kind' => 'file'])
        ->and($bai->published_at)->not->toBeNull()
        ->and(DB::table('listening_segments')->where('clip_id', $bai->id)->first())->toMatchObject(['start_ms' => 0, 'end_ms' => 1000]);

    $ct = $this->actingAs(User::factory()->create())->getJson("/api/v1/nghe/{$bai->id}")->assertOk()->assertJsonPath('data.timed', true)->json('data');
    expect($ct['audio_url'])->toEndWith('lernweb/K01.S05.B02.wav');

    test()->artisan('app:nghe-dang-ky', ['manifest' => tap(tempnam(sys_get_temp_dir(), 'ngm'), fn ($t) => file_put_contents($t, json_encode(dongNghe())))])
        ->expectsOutputToContain('Đã ghi 0 bài nghe (0 vừa xuất bản), 1 bài không đổi')->assertExitCode(0);
});

it('dang-ky --ban-nhap giữ nháp; nguồn forbidden giữ nháp và báo', function () {
    dangKyNghe([dongNghe()], ['--ban-nhap' => true]);
    expect(DB::table('listening_clips')->where('code', 'K01.S05.B02')->first())->toMatchObject(['status' => 'draft', 'timed' => 1]);

    DB::table('content_sources')->where('code', 'lernweb-kurs')->update(['commercial_use' => 'forbidden']);
    test()->artisan('app:nghe-dang-ky', ['manifest' => tap(tempnam(sys_get_temp_dir(), 'ngm'), fn ($t) => file_put_contents($t, json_encode(dongNghe())))])
        ->expectsOutputToContain('giữ nháp')->assertExitCode(0);
    expect(DB::table('listening_clips')->where('code', 'K01.S05.B02')->value('status'))->toBe('draft');
});

it('dang-ky: dòng sai bị bỏ, báo, mã lỗi; dòng đúng vẫn ghi', function (Closure $sai) {
    $dung = ['code' => 'K01.S01.B02', 'path' => 'lernweb/K01.S01.B02.wav', 'bytes' => wavNghe('lernweb/K01.S01.B02.wav', 1000), 'duration_ms' => 1000,
        'voice' => 'v', 'segments' => [['sort' => 1, 'start_ms' => 0, 'end_ms' => 1000]]];
    dangKyNghe([$dung, $sai()], ma: 1);

    expect(DB::table('listening_clips')->where('code', 'K01.S01.B02')->value('status'))->toBe('published')
        ->and(DB::table('listening_clips')->where('code', 'K01.S05.B02')->first())->toMatchObject(['status' => 'draft', 'audio_path' => null, 'timed' => 0]);
})->with([
    'không phải JSON' => [fn () => '{hỏng'],
    'mã lạ' => [fn () => dongNghe(['code' => 'K99.S01.B01'])],
    'đường dẫn ra ngoài' => [fn () => dongNghe(['path' => '../x.wav'])],
    'đuôi lạ' => [fn () => dongNghe(['path' => 'lernweb/K01.S05.B02.exe'])],
    'không có file' => [fn () => dongNghe(['path' => 'lernweb/khong-co.wav'])],
    'byte sai' => [fn () => dongNghe(['bytes' => 1])],
    'thiếu giọng' => [fn () => dongNghe(['voice' => ''])],
    'giọng dài' => [fn () => dongNghe(['voice' => str_repeat('v', 81)])],
    'thiếu câu' => [fn () => dongNghe(['segments' => []])],
    'thừa câu' => [fn () => dongNghe(['segments' => [['sort' => 1, 'start_ms' => 0, 'end_ms' => 400], ['sort' => 2, 'start_ms' => 500, 'end_ms' => 900]]])],
    'mốc không nguyên' => [fn () => dongNghe(['segments' => [['sort' => 1, 'start_ms' => 0.5, 'end_ms' => 900]]])],
    'mốc rỗng' => [fn () => dongNghe(['segments' => [['sort' => 1, 'start_ms' => 500, 'end_ms' => 500]]])],
    'quá độ dài file' => [fn () => dongNghe(['segments' => [['sort' => 1, 'start_ms' => 0, 'end_ms' => 1200]]])],
]);

it('dang-ky: mốc lùi giữa hai câu; manifest không có', function () {
    DB::table('course_blocks')->where('code', 'K01.S05.B02')->update(['body' => "| Wer | Deutsch |\n|---|---|\n| Frau | Maier. |\n| Mann | Ja. |"]);
    nhapGoiLw(['--ghi' => true], goi: 'nghe');
    dangKyNghe([dongNghe(['segments' => [['sort' => 1, 'start_ms' => 0, 'end_ms' => 600], ['sort' => 2, 'start_ms' => 300, 'end_ms' => 900]]])], ma: 1);

    expect(DB::table('listening_clips')->where('code', 'K01.S05.B02')->value('audio_path'))->toBeNull();
    $this->artisan('app:nghe-dang-ky', ['manifest' => '/khong/co.jsonl'])->assertExitCode(1);
});
