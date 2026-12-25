<?php

use App\Models\User;
use App\Support\De\DinhDangThi;
use Illuminate\Support\Facades\DB;

// Đề thi thử đợt 26 (docs/viec-de-thi-dot-26.md mục 3 và 5.1): phần thi, số phút từng phần thi, số lần nghe từng Teil.

/** @param  list<string>  $kyNang */
function phanGia(array $kyNang): array
{
    return array_map(fn (string $k, int $i) => ['id' => 100 + $i, 'skill' => $k], $kyNang, array_keys($kyNang));
}

function deGia(?string $ma, int $phut): stdClass
{
    return (object) ['code' => $ma, 'minutes' => $phut];
}

it('A1: bốn phần thi 20, 25, 20, 15 phút theo thứ tự của đề; nghe 2, 1, 2 lần', function () {
    $f = DinhDangThi::cua(deGia('dt-goethe-a1-01', 80), phanGia(['listen', 'listen', 'listen', 'read', 'read', 'read', 'write', 'write', 'speak', 'speak', 'speak']));

    expect($f['modules'])->toBe([
        ['skill' => 'listen', 'minutes' => 20, 'parts' => [100, 101, 102]],
        ['skill' => 'read', 'minutes' => 25, 'parts' => [103, 104, 105]],
        ['skill' => 'write', 'minutes' => 20, 'parts' => [106, 107]],
        ['skill' => 'speak', 'minutes' => 15, 'parts' => [108, 109, 110]],
    ])->and($f['plays'])->toBe([100 => 2, 101 => 1, 102 => 2]);
});

it('A2: Lesen trước Hören, 30, 30, 30, 15 phút; nghe 2, 1, 1, 2 lần', function () {
    $f = DinhDangThi::cua(deGia('dt-goethe-a2-03', 105), phanGia(['read', 'read', 'read', 'read', 'listen', 'listen', 'listen', 'listen', 'write', 'write', 'speak']));

    expect(array_column($f['modules'], 'minutes', 'skill'))->toBe(['read' => 30, 'listen' => 30, 'write' => 30, 'speak' => 15])
        ->and($f['plays'])->toBe([104 => 2, 105 => 1, 106 => 1, 107 => 2]);
});

it('B1 theo mô-đun: một phần thi lấy số phút của đề; Hören nghe 2, 1, 1, 2 lần', function () {
    $h = DinhDangThi::cua(deGia('dt-goethe-b1-02-h', 40), phanGia(['listen', 'listen', 'listen', 'listen']));
    $p = DinhDangThi::cua(deGia('dt-goethe-b1-02-p', 30), phanGia(['speak', 'speak', 'speak']));

    expect($h['modules'])->toBe([['skill' => 'listen', 'minutes' => 40, 'parts' => [100, 101, 102, 103]]])
        ->and($h['plays'])->toBe([100 => 2, 101 => 1, 102 => 1, 103 => 2])
        ->and($p['modules'])->toBe([['skill' => 'speak', 'minutes' => 30, 'parts' => [100, 101, 102]]])
        ->and($p['plays'])->toEqual(new stdClass);
});

it('đề không thuộc họ nào: một phần thi thì số phút của đề; nhiều phần thi thì null; nghe 2 lần', function () {
    $viet = DinhDangThi::cua(deGia('schreiben-goethe-a1-mock-01', 20), phanGia(['write', 'write']));
    $la = DinhDangThi::cua(deGia(null, 60), phanGia(['read', 'listen', 'listen', 'write']));

    expect($viet['modules'])->toBe([['skill' => 'write', 'minutes' => 20, 'parts' => [100, 101]]])
        ->and(array_column($la['modules'], 'minutes'))->toBe([null, null, null])
        ->and($la['plays'])->toBe([101 => 2, 102 => 2]);
});

it('thuộc họ có trong bảng nhưng không khớp bảng thì không chia đồng hồ: tổng phút khác, kỹ năng lặp lại, Teil nghe thừa', function () {
    // Tổng bảng 80 phút, đề ghi 90
    $khac = DinhDangThi::cua(deGia('dt-goethe-a1-07', 90), phanGia(['listen', 'read', 'write', 'speak']));
    // Kỹ năng Đọc xuất hiện ở hai chỗ không liền nhau
    $lap = DinhDangThi::cua(deGia('dt-goethe-a1-07', 80), phanGia(['read', 'listen', 'read', 'write', 'speak']));
    // Teil nghe thứ tư không có trong bảng của A1
    $thua = DinhDangThi::cua(deGia('dt-goethe-a1-07', 80), phanGia(['listen', 'listen', 'listen', 'listen', 'read', 'write', 'speak']));

    expect(array_column($khac['modules'], 'minutes'))->toBe([null, null, null, null])
        ->and(array_column($lap['modules'], 'minutes'))->toBe([null, null, null, null, null])
        ->and(array_column($thua['modules'], 'minutes'))->toBe([20, 25, 20, 15])
        ->and($thua['plays'])->toBe([100 => 2, 101 => 1, 102 => 2, 103 => 2]);
});

it('họ đề đọc từ mã', function (?string $ma, string $ho) {
    expect(DinhDangThi::ho(deGia($ma, 60)))->toBe($ho);
})->with([
    ['dt-goethe-a1-01', 'goethe-a1'], ['dt-goethe-b1-05-s', 'goethe-b1'], ['dt-telc-b1-02', 'telc-b1'],
    ['schreiben-goethe-a1-mock-01', ''], ['dt-goethe-a1', ''], [null, ''],
]);

it('GET de-luyen/{id} trả format; phần mà nội dung đã gỡ không còn trong phần thi', function () {
    $this->seed();
    $this->actingAs(User::factory()->create());
    $nghe = [taoBaiNghe(), taoBaiNghe(['title' => 'Zwei']), taoBaiNghe(['title' => 'Drei'])];
    array_map(fn (int $b) => taoCauHoiNghe($b), $nghe);
    $doc = taoBaiDoc();
    taoCauHoiDoc($doc);
    $de = taoDeLuyen([['listen', $nghe[0], 6], ['listen', $nghe[1], 4], ['listen', $nghe[2], 5], ['read', $doc, 15], ['write', taoDeViet(), 15], ['speak', taoDeNoi(), 15]],
        ['code' => 'dt-goethe-a1-09', 'minutes' => 80]);
    $ma = DB::table('exam_parts')->where('set_id', $de)->orderBy('sort')->pluck('id')->map(fn ($i) => (int) $i)->all();

    $f = $this->getJson("/api/v1/de-luyen/{$de}")->assertOk()->json('data.format');
    expect($f['modules'])->toBe([
        ['skill' => 'listen', 'minutes' => 20, 'parts' => [$ma[0], $ma[1], $ma[2]]], ['skill' => 'read', 'minutes' => 25, 'parts' => [$ma[3]]],
        ['skill' => 'write', 'minutes' => 20, 'parts' => [$ma[4]]], ['skill' => 'speak', 'minutes' => 15, 'parts' => [$ma[5]]],
    ])->and($f['plays'])->toEqual([$ma[0] => 2, $ma[1] => 1, $ma[2] => 2]);

    // Gỡ bài nghe thứ hai: Teil sau nó thành Teil nghe thứ hai của đề
    DB::table('listening_clips')->where('id', $nghe[1])->update(['status' => 'archived']);
    $f = $this->getJson("/api/v1/de-luyen/{$de}")->assertOk()->json('data.format');
    expect($f['modules'][0]['parts'])->toBe([$ma[0], $ma[2]])->and($f['plays'])->toEqual([$ma[0] => 2, $ma[2] => 1]);
});
