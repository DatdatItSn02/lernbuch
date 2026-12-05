<?php

use App\Support\Viet\DeViet;

// G5 tuần 6, mục tự kiểm 1: đọc bảng tiêu chí và các ý cần có từ chữ nhập ở quản trị.

it('bảng mặc định ra 4 tiêu chí tổng 20 điểm; viết rồi đọc lại ra đúng mảng; mô tả có dấu |', function () {
    [$tc, $loi] = DeViet::docTieuChi(DeViet::TIEU_CHI_MAC_DINH);
    expect($loi)->toBeNull()
        ->and(array_column($tc, 'code'))->toBe(['task', 'coherence', 'vocab', 'grammar'])
        ->and(array_sum(array_column($tc, 'max')))->toBe(20)
        ->and(DeViet::docTieuChi(DeViet::vietTieuChi($tc))[0])->toBe($tc);

    [$tc2] = DeViet::docTieuChi("\n  a_1 | Tên |  3 | mô tả có | ở giữa  \n\nb2 | Hai | 10\n");
    expect($tc2)->toBe([
        ['code' => 'a_1', 'name' => 'Tên', 'max' => 3, 'desc' => 'mô tả có | ở giữa'],
        ['code' => 'b2', 'name' => 'Hai', 'max' => 10, 'desc' => ''],
    ])->and(DeViet::docTieuChi(DeViet::vietTieuChi($tc2))[0])->toBe($tc2);
});

it('bảng tiêu chí sai báo lỗi có số dòng', function (string $chu, string $loi) {
    [$tc, $bao] = DeViet::docTieuChi($chu);
    expect($tc)->toBe([])->and($bao)->toContain($loi);
})->with([
    '0 dòng' => ["\n  \n", 'Cần ít nhất một tiêu chí'],
    '7 dòng' => [implode("\n", array_map(fn ($i) => "m{$i} | Tên | 2", range(1, 7))), 'Tối đa 6 tiêu chí'],
    'mã sai dạng' => ["Grammar | Ngữ pháp | 5", 'Dòng 1: mã "Grammar"'],
    'mã một ký tự' => ["a | Ngữ pháp | 5", 'Dòng 1: mã "a"'],
    'mã trùng' => ["task | A | 5\n\ntask | B | 5", 'Dòng 3: mã "task" bị trùng'],
    'tên rỗng' => ['task |  | 5', 'Dòng 1: tên tiêu chí'],
    'điểm 0' => ['task | A | 0', 'Dòng 1: điểm tối đa'],
    'điểm 11' => ["task | A | 5\nvocab | B | 11", 'Dòng 2: điểm tối đa'],
    'điểm không phải số' => ['task | A | năm', 'Dòng 1: điểm tối đa'],
    'thiếu cột' => ['task | A', 'Dòng 1: cần ít nhất 3 phần'],
    'mô tả quá dài' => ['task | A | 5 | '.str_repeat('x', 301), 'Dòng 1: mô tả'],
]);

it('các ý: bỏ dòng trống, trim; 7 dòng hay dòng 201 ký tự là lỗi', function () {
    expect(DeViet::docY("  Warum?  \n\n Wann? \n"))->toBe([['Warum?', 'Wann?'], null])
        ->and(DeViet::docY(''))->toBe([[], null])
        ->and(DeViet::docY(implode("\n", range(1, 7)))[1])->toBe('Tối đa 6 ý.')
        ->and(DeViet::docY(str_repeat('a', 201))[1])->toBe('Mỗi ý tối đa 200 ký tự.')
        ->and(DeViet::docY(str_repeat('ä', 200))[1])->toBeNull();
});
