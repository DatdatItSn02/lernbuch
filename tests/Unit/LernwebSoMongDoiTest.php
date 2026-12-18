<?php

use App\Console\Commands\NhapLernwebTatCa;

// Đức–Anh đợt 9 (docs/viec-de-en-dot-9.md mục 2, 3): số mong đợi của sáu gói và cách so.

it('config lernweb có đủ sáu gói, mọi số là số nguyên dương', function () {
    $cfg = require __DIR__.'/../../config/lernweb.php';

    expect(array_keys($cfg['mong_doi']))->toBe(array_keys(NhapLernwebTatCa::GOI));

    foreach ($cfg['mong_doi'] as $goi => $muc) {
        expect($muc)->not->toBe([]);
        foreach ($muc as $ten => $n) {
            expect($n)->toBeInt()->toBeGreaterThan(0, "{$goi}.{$ten}");
        }
    }
});

it('so khớp: không có dòng lệch; tong: cộng đúng tiền tố có dấu cách', function () {
    $so = ['cau mc' => 2, 'cau fill' => 3, 'cau_tu_cham' => 9, 'cau_dich' => 7, 'bai' => 4];

    expect(NhapLernwebTatCa::lechSo('doc', $so, ['bai' => 4, 'tong:cau ' => 5]))->toBe([]);
});

it('so lệch: báo số sai, mục không có và tổng sai', function () {
    $so = ['cau mc' => 2, 'bai' => 4];

    expect(NhapLernwebTatCa::lechSo('doc', $so, ['bai' => 5, 'muc_tu' => 1, 'tong:cau ' => 3, 'tong:x ' => 1]))->toBe([
        '✘ doc.bai: mong đợi 5, đọc được 4',
        '✘ doc.muc_tu: mong đợi 1, báo cáo không có mục này',
        '✘ doc.tong:cau : mong đợi 3, đọc được 2',
        '✘ doc.tong:x : mong đợi 1, báo cáo không có mục này',
    ]);
});
