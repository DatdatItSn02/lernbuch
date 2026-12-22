<?php

use App\Support\NhapLernweb\ChuyenBaiTap;
use App\Support\NhapLernweb\ChuyenVanBan;

// Đức–Anh đợt 2, phần C: hàm thuần chuyển chữ và bài tập của gói khoa-hoc.

it('chữ của câu: đậm nghiêng thành đậm, bỏ nghiêng, gạch dưới thành ____; chữ trơn bỏ mọi dấu *', function () {
    expect(ChuyenVanBan::chuCau('Ich ___ *gern* ***sehr*** **gut** _ 2 * 3'))->toBe('Ich ____ gern **sehr** **gut** _ 2 * 3')
        ->and(ChuyenVanBan::tron(' Gute  *Nacht*! '))->toBe('Gute Nacht!')
        ->and(ChuyenVanBan::catDuoiLuaChon('Welche passt? (a: Ja. | b: Nein.)'))->toBe('Welche passt?')
        ->and(ChuyenVanBan::catDuoiLuaChon('Ordnen Sie (1–6). (a) Hallo! b) Tschüss!)'))->toBe('Ordnen Sie (1–6).')
        ->and(ChuyenVanBan::tachTieuDe('Hörtext · Audio script'))->toBe(['Hörtext', 'Audio script'])
        ->and(ChuyenVanBan::tachTieuDe('Text'))->toBe(['Text', null])
        ->and(ChuyenVanBan::md(['', '  ', '']))->toBeNull()
        ->and(ChuyenVanBan::md(['', 'a', '', 'b', '']))->toBe("a\n\nb");
});

it('khối Grammatik không có điểm đánh số thành một khối md; tên bài quá 200 ký tự thì bỏ bớt điểm và thêm …', function () {
    expect(ChuyenVanBan::khoiNguPhap(['', 'Nur Text.', '']))->toBe(['khoi' => [['t' => 'md', 'x' => 'Nur Text.']], 'diem' => []])
        ->and(ChuyenVanBan::khoiNguPhap([])['khoi'])->toBe([]);

    $ten = ChuyenVanBan::tenBaiNguPhap('K30A', array_fill(0, 10, str_repeat('x', 40)));
    expect(mb_strlen($ten))->toBeLessThanOrEqual(200)->and($ten)->toEndWith(' …')->toStartWith('K30A · xxxx');
});

it('nhóm: lỗi khi mode không hợp dạng, trắc nghiệm thiếu đáp án, match không có lựa chọn chung, câu mở không có mẫu', function () {
    $nhom = fn (string $type, array $item, array $them = []) => ChuyenBaiTap::nhom(['id' => 'Ü1', 'group_id' => 'K01.S01.B04.Ü1', 'type' => $type,
        'prompt' => 'P', 'items' => [['item_id' => 'K01.S01.B04.Ü1.01', 'q' => 'Q', ...$item]], ...$them]);

    expect($nhom('mc', ['answer_spec' => ['mode' => 'manual_review']])['loi'][0])->toContain('cách chấm "manual_review" lạ')
        ->and($nhom('mc', ['options' => [['id' => 'a', 'text' => 'A']], 'answer_spec' => ['mode' => 'option_id', 'correct_option_id' => 'a']])['loi'])->toHaveCount(1)
        ->and($nhom('match', ['answer_spec' => ['mode' => 'group_option_id', 'correct_option_id' => 'a']])['loi'][0])->toContain('group_options')
        ->and($nhom('write', ['answer_spec' => ['mode' => 'open_response', 'model_answer' => ' ']])['loi'][0])->toContain('model_answer')
        ->and($nhom('gap', ['answer_spec' => ['mode' => 'exact_candidates_with_manual_fallback', 'candidates' => []]])['loi'])->toHaveCount(1)
        ->and($nhom('gap', ['q' => '', 'answer_spec' => ['mode' => 'exact_candidates_with_manual_fallback', 'candidates' => ['x']]])['loi'][0])->toContain('không có đề')
        ->and(ChuyenBaiTap::nhom(['group_id' => 'G', 'type' => 'essay', 'items' => []])['loi'][0])->toContain('"essay" lạ');
});

it('sắp xếp có mảnh không khớp đáp án: đổi thành điền có tự chấm và cảnh báo', function () {
    $kq = ChuyenBaiTap::nhom(['id' => 'Ü4', 'group_id' => 'G', 'type' => 'order', 'prompt' => 'Ordnen Sie.', 'items' => [
        ['item_id' => 'K01.S01.B04.Ü4.01', 'q' => 'bin / ich', 'answer_spec' => ['mode' => 'manual_review', 'model_variants' => ['Ich heiße Ana.']]],
    ]]);

    expect($kq['loi'])->toBe([])->and($kq['canh'])->toHaveCount(1)
        ->and($kq['cau'][0])->toMatchArray(['sig' => 'lw:K01.S01.B04.Ü4.01', 'kind' => 'fill', 'prompt' => 'bin / ich', 'answers' => ['Ich heiße Ana.']])
        ->and($kq['cau'][0]['extra'])->toBe(['instr' => 'Ordnen Sie.', 'grp' => 'Ü4', 'case_sensitive' => true, 'self' => true]);
});

it('câu viết có đề giữ chỗ "Model answer.": đề để trống, giữ lời dặn và bài mẫu', function () {
    $kq = ChuyenBaiTap::nhom(['id' => 'Ü1', 'group_id' => 'K01.S01.B04.Ü1', 'type' => 'write', 'prompt' => 'Schreiben Sie. — Write.', 'items' => [
        ['item_id' => 'K01.S01.B04.Ü1.01', 'q' => 'Model answer.', 'answer_spec' => ['mode' => 'open_response', 'model_answer' => 'Ich heiße Mia.']],
    ]]);

    expect($kq['loi'])->toBe([])->and($kq['cau'][0])->toMatchArray(['kind' => 'open', 'prompt' => '', 'answers' => ['Ich heiße Mia.']])
        ->and($kq['cau'][0]['extra']['instr'])->toBe('Schreiben Sie. — Write.');
});
