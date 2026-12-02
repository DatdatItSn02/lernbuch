<?php

use App\Support\DichMay\KhoBanDich;
use App\Support\DichMay\NguonDich;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G3 tuần 3, mục tự kiểm 3: gom chuỗi tiếng Việt của nội dung đang xuất bản, đủ 12 loại, bỏ những gì không được dịch.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao()->taoLuyenTap();
    // Dữ liệu cho các loại mà nội dung mẫu chưa có
    DB::table('exercises')->where('id', $this->m->cau['lb3:2'])->update(['prompt' => '____ Lampe ist hell. (cái đèn)']);
    DB::table('exercises')->where('id', $this->m->cau['lb3:3'])->update(['prompt' => 'Viết lại câu: ____ Buch.']);
    DB::table('cards')->where('id', $this->m->the['das Brot'])->update(['note' => 'Ghi chú: bánh mì đen phổ biến ở Đức.']);
});

/** @return array<string, list<string>> loại → các chuỗi */
function theoLoai(?string $loai = null): array
{
    $ra = [];

    foreach (NguonDich::tatCa($loai) as $c) {
        $ra[$c['kind']][] = $c['text'];
    }

    return $ra;
}

it('lấy đủ 12 loại theo đúng thứ tự dịch, kèm nơi gặp', function () {
    $ds = iterator_to_array(NguonDich::tatCa(), false);
    $loai = array_values(array_unique(array_column($ds, 'kind')));

    expect($loai)->toBe(['grammar_text', 'grammar_cell', 'ex_explanation', 'ex_label', 'ex_instr', 'set_title', 'set_group', 'set_note', 'ex_hint', 'ex_prompt', 'card_tip', 'card_note']);

    $g = theoLoai();
    expect($g['grammar_text'])->toContain('Ví dụ', 'Bảng mạo từ', 'Học danh từ luôn kèm mạo từ: der Tisch, die Lampe, das Buch.', 'Thế nào? Khoẻ không? (chào hỏi thân mật)')
        ->and($g['grammar_cell'])->toContain('giống đực', 'giống cái', 'giống trung')
        ->and($g['ex_explanation'])->toContain('Tisch là giống đực: der Tisch.')
        ->and($g['ex_label'])->toContain('Chọn đáp án đúng')
        ->and($g['ex_instr'])->toBe(['Điền der, die hoặc das.'])
        ->and($g['set_title'])->toContain('Giống danh từ & mạo từ (der / die / das)')
        ->and($g['set_group'])->toContain('Chương 1 · Artikel & Genus')
        ->and($g['set_note'])->toContain('Mạo từ xác định ở Nominativ: der, die, das.')
        ->and($g['ex_hint'])->toContain('Sửa lại cho đúng')
        ->and($g['ex_prompt'])->toBe(['____ Lampe ist hell. (cái đèn)'])
        ->and($g['card_tip'])->toContain('Số nhiều giống số ít: ein Brötchen, zwei Brötchen.')
        ->and($g['card_note'])->toBe(['Ghi chú: bánh mì đen phổ biến ở Đức.']);

    $lb3 = collect($ds)->firstWhere('text', 'Tisch là giống đực: der Tisch.');
    expect($lb3['ref'])->toBe('bt-LB3')
        ->and(collect($ds)->firstWhere('text', 'Ví dụ')['ref'])->toBe('g-A1-22');
});

it('bỏ: bài nháp, câu và bộ nháp, bộ chỉ cho người học qua tiếng Việt, khối ví dụ có L, chuỗi không phải tiếng Việt, đề bài có tiếng Việt ngoài ngoặc, bộ đã có title_en', function () {
    DB::table('exercise_sets')->where('id', $this->m->bo['dx-g1-1A'])->update(['needs_base_lang' => 'vi']);
    DB::table('exercise_sets')->where('id', $this->m->bo['bt-LB3'])->update(['title_en' => 'Noun gender']);
    $g = theoLoai();
    $tatCa = array_merge(...array_values($g));

    expect($tatCa)->not->toContain('Chưa xuất bản.')
        ->not->toContain('Câu nháp ____.')
        ->not->toContain('Bộ nháp')
        ->not->toContain('Bánh mì còn tươi.')
        ->not->toContain('der Tisch → die Tische · der Hund → die Hunde')
        ->not->toContain('Viết lại câu: ____ Buch.')
        ->not->toContain('Giống danh từ & mạo từ (der / die / das)')
        // bộ dx-g1-1A chỉ cho người học qua tiếng Việt: cả câu, tên, nhóm, ghi chú đều bỏ
        ->not->toContain('Điền der, die hoặc das.')
        ->not->toContain('Chương 1 · Artikel & Genus')
        ->not->toContain('Frau là giống cái → die Frau.')
        ->and($g)->not->toHaveKey('ex_instr');
});

it('canDich: bỏ trùng theo khoá (giữ chỗ gặp đầu), bỏ chuỗi đã có bản dịch dù chưa duyệt; lọc được theo loại', function () {
    // "Chọn đáp án đúng" gặp ở hai câu, "Điền vào chỗ trống" ở nhiều câu: mỗi chuỗi chỉ một lần
    $con = NguonDich::canDich('en');
    $khoa = array_column($con, 'khoa');
    expect($khoa)->toBe(array_values(array_unique($khoa)))
        ->and(array_count_values(array_column($con, 'text'))['Chọn đáp án đúng'])->toBe(1);

    DB::table('content_translations')->insert(['lang' => 'en', 'src_hash' => KhoBanDich::khoa('Ví dụ'), 'src_text' => 'Ví dụ', 'text' => 'Examples',
        'kind' => 'grammar_text', 'origin' => 'machine', 'created_at' => time(), 'updated_at' => time()]);
    expect(array_column(NguonDich::canDich('en'), 'text'))->not->toContain('Ví dụ')
        ->and(array_unique(array_column(NguonDich::canDich('en', 'grammar_cell'), 'kind')))->toBe(['grammar_cell']);
});

it('doiKhoi đổi đúng các trường, giữ khối có L và mọi trường khác; deTrongNgoac và boNgoac', function () {
    $doi = fn (string $chu, string $loai) => "<{$loai}>";

    expect(NguonDich::doiKhoi(['t' => 'p', 'x' => 'a'], $doi))->toBe(['t' => 'p', 'x' => '<grammar_text>'])
        ->and(NguonDich::doiKhoi(['t' => 'kv', 'k' => 'a', 'x' => 'b'], $doi))->toBe(['t' => 'kv', 'k' => '<grammar_text>', 'x' => '<grammar_text>'])
        ->and(NguonDich::doiKhoi(['t' => 'ex', 'x' => 'Das Brot.', 'tr' => 'a'], $doi))->toBe(['t' => 'ex', 'x' => 'Das Brot.', 'tr' => '<grammar_text>'])
        ->and(NguonDich::doiKhoi(['t' => 'ex', 'x' => 'Das Brot.', 'tr' => 'a', 'L' => ['vi' => 'a']], $doi))->toBe(['t' => 'ex', 'x' => 'Das Brot.', 'tr' => 'a', 'L' => ['vi' => 'a']])
        ->and(NguonDich::doiKhoi(['t' => 'fm', 'x' => 'der · die'], $doi))->toBe(['t' => 'fm', 'x' => 'der · die'])
        ->and(NguonDich::doiKhoi(['t' => 'tbl', 'rows' => [[['a', 1, 0], ['b', 2, 1]]]], $doi))->toBe(['t' => 'tbl', 'rows' => [[['<grammar_cell>', 1, 0], ['<grammar_cell>', 2, 1]]]])
        ->and(NguonDich::deTrongNgoac('Ich ____ gern. (thích (rất))'))->toBeTrue()
        ->and(NguonDich::deTrongNgoac('Tôi ____ gern. (thích)'))->toBeFalse()
        ->and(NguonDich::deTrongNgoac('Ich ____ gern.'))->toBeFalse()
        ->and(NguonDich::boNgoac('a (b (c)) d'))->toBe('a  d');
});
