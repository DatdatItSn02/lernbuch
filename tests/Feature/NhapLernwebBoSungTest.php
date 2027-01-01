<?php

use App\Models\User;
use App\Support\DichMay\KhoBanDich;
use App\Support\NhapLernweb\DocBanDich;
use Illuminate\Support\Facades\DB;

// Gói bo-sung (docs/viec-giai-thich.md đợt 3): bộ bài mở đầu, bài đọc nhanh, hội thoại đời thường; file trong mã nguồn.

beforeEach(fn () => $this->seed());

/** @return array<string, mixed> báo cáo --json */
function nhapBoSung(array $them = ['--ghi' => true], int $maThoat = 0): array
{
    $json = tempnam(sys_get_temp_dir(), 'bs');
    test()->artisan('app:nhap-lernweb', ['goi' => 'bo-sung', 'nguon' => '/khong/dung', '--json' => $json, ...$them])->assertExitCode($maThoat)->run();

    return json_decode((string) file_get_contents($json), true) ?? [];
}

/** @param  callable(array<string, mixed>): array<string, mixed>  $sua */
function datBoSung(callable $sua): void
{
    $tep = tempnam(sys_get_temp_dir(), 'bs');
    file_put_contents($tep, json_encode($sua(json_decode((string) file_get_contents(database_path('data/lernweb-bo-sung.json')), true)), JSON_UNESCAPED_UNICODE));
    config(['lernweb.bo_sung' => $tep]);
}

it('chạy thử không ghi; ghi rồi chạy lại không đổi gì; số đúng như mong đợi', function () {
    expect(nhapBoSung([])['so'])->toMatchArray(config('lernweb.mong_doi.bo-sung'))
        ->and(DB::table('exercise_sets')->where('slug', 'bat-dau')->exists())->toBeFalse();

    $bc = nhapBoSung();
    expect($bc['loi'])->toBe([])->and($bc['ghi']['bai_nghe']['tao'])->toBe(17)->and($bc['ghi']['cau_hoi_nghe']['tao'])->toBe(17);

    foreach (nhapBoSung()['ghi'] as $muc => $g) {
        expect([$muc, $g['tao'], $g['sua']])->toBe([$muc, 0, 0]);
    }

    expect(DB::table('reading_texts')->where('code', 'like', 'kurz-%')->where('status', 'published')->count())->toBe(13)
        ->and(DB::table('listening_clips')->where('code', 'like', 'alltag-%')->where('status', 'published')->where('kind', 'tts')->count())->toBe(17);
});

it('bộ mở đầu luôn làm cả bộ đúng thứ tự; ôn câu sai thì không ép', function () {
    nhapBoSung();
    $this->actingAs(User::factory()->create(['ui_locale' => 'en']));
    $ds = $this->getJson('/api/v1/bai-tap/phien?bo=bat-dau&n=5')->assertOk()->json('data');

    expect($ds)->toHaveCount(20)->and($ds[0]['prompt'])->toStartWith('It is 8 a.m.')->and($ds[0]['ctx'])->toContain('**Guten Morgen!**')
        ->and($ds[1]['ctx'])->toBeNull()->and($ds[19]['options'])->toContain('Morgen habe ich Zeit.');
    expect($this->getJson('/api/v1/bai-tap/phien?bo=bat-dau&on=1')->assertOk()->json('data'))->toBe([]);
});

it('bài nghe có câu hỏi, người nói, bản dịch và việc nói viết (talk); bài khác không có talk', function () {
    nhapBoSung();
    $this->actingAs(User::factory()->create(['ui_locale' => 'vi']));
    $id = DB::table('listening_clips')->where('code', 'alltag-16')->value('id');
    $b = $this->getJson("/api/v1/nghe/{$id}")->assertOk()->json('data');

    expect($b['title'])->toBe('K16B · Schichtplan im Laden')->and($b['segments'][0])->toMatchArray(['speaker' => 'Sofia'])
        ->and($b['questions'][0]['options'])->toContain('Am Donnerstag')
        ->and($b['talk'])->toBe(['you' => 'Sofia', 'write' => 'Báo quản lý ai làm ca nào.', 'example' => 'Alex und ich tauschen die Schichten. Ich übernehme am Donnerstag die Spätschicht, Alex am Freitag die Frühschicht.']);

    DB::table('listening_clips')->where('id', $id)->update(['code' => 'khac']);
    expect($this->getJson("/api/v1/nghe/{$id}")->assertOk()->json('data'))->not->toHaveKey('talk');
});

it('sửa chữ trong file thì sửa đúng dòng; bớt câu thì xoá câu thừa', function () {
    nhapBoSung();
    datBoSung(function (array $d): array {
        $d['doc'][0]['title'] = 'Neuer Titel';
        $d['nghe'][0]['question'] = 'Neue Frage?';
        array_pop($d['nghe'][0]['segments']);

        return $d;
    });
    $bc = nhapBoSung();

    expect($bc['ghi']['bai_doc'])->toBe(['tao' => 0, 'sua' => 1, 'giu' => 12])->and($bc['ghi']['cau_hoi_nghe']['sua'])->toBe(1)
        ->and(DB::table('listening_segments as s')->join('listening_clips as c', 'c.id', '=', 's.clip_id')->where('c.code', 'alltag-01')->count())->toBe(3);
});

it('file hỏng thì dừng; dữ liệu sai thì báo lỗi và không ghi gì', function (callable $sua, string $chu) {
    datBoSung($sua);
    expect(implode("\n", nhapBoSung(['--ghi' => true], 1)['loi']))->toContain($chu)
        ->and(DB::table('exercise_sets')->where('slug', 'bat-dau')->exists())->toBeFalse();
})->with([
    'đáp án ngoài lựa chọn' => [fn (array $d) => array_replace_recursive($d, ['bat_dau' => [0 => ['correct' => 9]]]), 'bat-dau 01.1'],
    'câu chứng minh không có trong bài' => [fn (array $d) => array_replace_recursive($d, ['doc' => [0 => ['evidence' => 'Gibt es nicht']]]), 'kurz-01'],
    'thiếu người nói' => [fn (array $d) => array_replace_recursive($d, ['nghe' => [0 => ['segments' => [0 => ['speaker' => '']]]]]), 'alltag-01'],
    'mã trùng' => [fn (array $d) => array_replace_recursive($d, ['doc' => [1 => ['ma' => '01']]]), 'mã trùng'],
]);

it('thiếu file thì lệnh trả mã 2', function () {
    config(['lernweb.bo_sung' => '/khong/co.json']);
    nhapBoSung(['--ghi' => true], 2);
});

it('dữ liệu thật: chữ tiếng Anh nào hiện cho người học cũng có bản tiếng Việt, bài nghe nào cũng có talk đúng người nói', function () {
    $d = json_decode((string) file_get_contents(config('lernweb.bo_sung')), true);
    $talk = json_decode((string) file_get_contents(database_path('data/goi-y-bai-hoc/nghe.json')), true);
    [$dich] = DocBanDich::doc(database_path('data/ban-dich'), 'vi');

    foreach ($d['bat_dau'] as $c) {
        expect($dich)->toHaveKey(KhoBanDich::khoa($c['prompt']))->toHaveKey(KhoBanDich::khoa($c['explanation']));
    }
    foreach ($d['nghe'] as $b) {
        expect(array_column($b['segments'], 'speaker'))->toContain($talk[$b['ma']]['you'])->and(trim($talk[$b['ma']]['write']['vi']))->not->toBe('');
    }
    expect($talk)->toHaveCount(count($d['nghe']));
});
