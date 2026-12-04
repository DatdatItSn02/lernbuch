<?php

use App\Support\CongKhai\ChuNguPhap;
use App\Support\CongKhai\CongKhai;

// G5 tuần 2, mục tự kiểm 6: chữ ngữ pháp của trang công khai khớp bản TypeScript (bảng ca chung), phần mở đầu của bài.

function bangChuNguPhap(string $ham): array
{
    $bang = json_decode((string) file_get_contents(base_path('tests/chung/ngu-phap-chu.json')), true);

    return array_map(fn (array $ca) => [$ca['vao'], $ca['ra']], $bang[$ham]);
}

it('tachTieng khớp bản TypeScript', fn (string $vao, array $ra) => expect(ChuNguPhap::tachTieng($vao))->toEqual($ra))
    ->with(fn () => bangChuNguPhap('tachTieng'));

it('tieuDePhan khớp bản TypeScript', fn (string $vao, string $ra) => expect(ChuNguPhap::tieuDePhan($vao))->toBe($ra))
    ->with(fn () => bangChuNguPhap('tieuDePhan'));

it('tieuDeNho khớp bản TypeScript', fn (string $vao, string $ra) => expect(ChuNguPhap::tieuDeNho($vao))->toBe($ra))
    ->with(fn () => bangChuNguPhap('tieuDeNho'));

it('tenBai khớp bản TypeScript', fn (array $vao, array $ra) => expect(ChuNguPhap::tenBai($vao))->toEqual($ra))
    ->with(fn () => bangChuNguPhap('tenBai'));

/** @return list<array{t: string, x: string}> */
function khoiThu(string ...$loai): array
{
    return array_map(fn (string $t, int $i) => ['t' => $t, 'x' => "k{$i}"], $loai, array_keys($loai));
}

it('moDau: cắt trước h2 thứ hai, đếm h2 còn lại', function () {
    [$dau, $con] = CongKhai::moDau(khoiThu('fm', 'tipl', 'h2', 'ex', 'ex', 'h2', 'tbl', 'h2', 'recap'));

    expect(array_column($dau, 'x'))->toBe(['k0', 'k1', 'k2', 'k3', 'k4'])->and($con)->toBe(2);
});

it('moDau: không có h2 thì nửa đầu; một khối giữ nguyên; một h2 thì vẫn nửa đầu', function () {
    expect(CongKhai::moDau(khoiThu('p', 'p', 'p', 'p', 'p'))[0])->toHaveCount(2)
        ->and(CongKhai::moDau(khoiThu('p')))->toBe([khoiThu('p'), 0])
        ->and(CongKhai::moDau([]))->toBe([[], 0])
        ->and(CongKhai::moDau(khoiThu('h2', 'p', 'p', 'p'))[0])->toHaveCount(2);
});

it('moDau: 30 khối trước h2 thứ hai thì cắt còn 10; h2 thứ hai trở đi đều tính là phần còn lại', function () {
    $khoi = [...khoiThu('h2'), ...array_fill(0, 29, ['t' => 'p', 'x' => 'p']), ['t' => 'h2', 'x' => 'h'], ['t' => 'p', 'x' => 'p']];
    [$dau, $con] = CongKhai::moDau($khoi);

    expect($dau)->toHaveCount(10)->and($con)->toBe(1);
});
