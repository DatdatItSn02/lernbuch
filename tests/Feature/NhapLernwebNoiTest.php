<?php

use App\Support\NhapLernweb\GoiNoi;
use App\Support\NhapLernweb\NguonMacDinh;
use Illuminate\Support\Facades\DB;

// Đức–Anh đợt 6 (docs/viec-de-en-dot-6.md mục 4): gói noi của app:nhap-lernweb trên mẫu tự viết tests/fixtures/lernweb/sprechen
// (8 câu trong 3 nhóm, 2 bảng tiêu chí, 2 đề nói dài, 2 bộ đề × 3 phần).

beforeEach(fn () => $this->seed());

/**
 * @param  array<string, mixed>  $them
 * @return array<string, mixed>
 */
function nhapNoiLw(array $them = [], int $maThoat = 0, ?string $nguon = null): array
{
    $json = tempnam(sys_get_temp_dir(), 'lwn');
    test()->artisan('app:nhap-lernweb', ['goi' => 'noi', 'nguon' => $nguon ?? base_path('tests/fixtures/lernweb'), '--json' => $json, ...$them])
        ->assertExitCode($maThoat)->run();

    return json_decode((string) file_get_contents($json), true) ?? [];
}

/** Chép sáu file mẫu sang thư mục tạm; $sua(tên file, dữ liệu) đổi dữ liệu, $bo bỏ một file. */
function chepMauNoi(?callable $sua = null, ?string $bo = null): string
{
    $dich = sys_get_temp_dir().'/lwn-'.uniqid();
    mkdir($dich.'/sprechen', 0777, true);

    foreach (glob(base_path('tests/fixtures/lernweb/sprechen/*.json')) ?: [] as $f) {
        $ten = basename($f);

        if ($ten === $bo) {
            continue;
        }

        $d = json_decode((string) file_get_contents($f), true);
        file_put_contents("{$dich}/sprechen/{$ten}", json_encode($sua !== null ? $sua($ten, $d) : $d, JSON_UNESCAPED_UNICODE));
    }

    return $dich;
}

it('chạy thử: đếm đủ, không ghi dòng nào', function () {
    $bc = nhapNoiLw();

    expect($bc['loi'])->toBe([])->and($bc['da_ghi'])->toBeFalse()
        ->and($bc['so'])->toMatchArray(['cau' => 8, 'cau A1' => 5, 'cau B1' => 3, 'nhom_cau' => 3, 'bang_tieu_chi' => 2, 'de_dai' => 2, 'bo_de' => 2, 'phan' => 6,
            'khoi_de' => 14, 'muc_de' => 23, 'khoi_mau' => 25, 'luot_thoai' => 14, 'cap_hoi_dap' => 9,
            'bang_thi_noi' => 2, 'dong_diem_thi_noi' => 8, 'bo_de_co_bang' => 2])
        ->and(DB::table('speaking_sentences')->count())->toBe(0)->and(DB::table('speaking_sets')->count())->toBe(0);
});

it('ghi: câu, bảng skill speak, bộ đề và phần, đề dài nối bảng và bộ, xuất bản, nguồn lernweb-sprechen', function () {
    $bc = nhapNoiLw(['--ghi' => true]);
    expect($bc['da_ghi'])->toBeTrue()->and($bc['ghi']['cau_doc_theo']['tao'])->toBe(8)->and($bc['ghi']['phan_noi']['tao'])->toBe(6);

    $nguon = (int) DB::table('content_sources')->where('code', 'lernweb-sprechen')->value('id');
    expect(DB::table('speaking_sentences')->where('code', 'LW-REP-A1-901-01')->first())->toMatchObject(['group_key' => 'a1-food', 'level' => 1, 'status' => 'published', 'source_id' => $nguon])
        ->and(DB::table('speaking_sentences')->whereNull('published_at')->count())->toBe(0)
        ->and(DB::table('rubrics')->where('skill', 'speak')->count())->toBe(2);

    $de = DB::table('speaking_tasks')->where('code', 'sprechen-lw-sp-goe-b1-01-long-01')->first();
    $bo = DB::table('speaking_sets')->where('code', 'lw-sp-goe-b1-01')->first();
    expect($de)->toMatchObject(['kind' => 'long', 'level' => 3, 'min_seconds' => 120, 'long_seconds' => 180, 'min_words' => 40, 'status' => 'published'])
        ->and((int) $de->rubric_id)->toBe((int) DB::table('rubrics')->where('code', 'LW-LONG-TEXT-B1')->value('id'))
        ->and((int) $de->set_id)->toBe((int) $bo->id)
        ->and(json_decode((string) $bo->meta, true))->toEqual(['prep_minutes' => 15, 'exam_minutes' => 15, 'mode' => 'pair', 'format' => 'adult']);

    $phan2 = DB::table('speaking_parts')->where('set_id', $bo->id)->where('part', 2)->first();
    expect($phan2->type)->toBe('presentation')
        ->and(array_column(json_decode((string) $phan2->content, true), 'l'))->toBe(['option', 'option'])
        ->and(json_decode((string) $phan2->sample, true)[0]['b'][2])->toEqual(['k' => 'qa', 'l' => 'feedback', 'i' => [['q' => 'Reisen Sie allein?', 'a' => 'Nein, mit Freunden.']]]);
});

it('chạy lại: không tạo, không sửa; sửa một câu thì đúng một dòng sửa; bỏ một bộ đề thì chỉ báo', function () {
    nhapNoiLw(['--ghi' => true]);
    $bc = nhapNoiLw(['--ghi' => true]);

    foreach ($bc['ghi'] as $muc => $g) {
        expect([$muc, $g['tao'], $g['sua']])->toBe([$muc, 0, 0]);
    }

    $thu = chepMauNoi(function (string $ten, array $d) {
        if ($ten === 'speaking_sentences.json') {
            $d['records'][0]['translation_en'] = 'I really like eating bread.';
        }

        if ($ten === 'speaking_exams.json' || $ten === 'speaking_model_answers.json') {
            array_pop($d['records']);
        }

        return $d;
    });
    $bc = nhapNoiLw(['--ghi' => true], nguon: $thu);

    expect($bc['ghi']['cau_doc_theo'])->toMatchArray(['tao' => 0, 'sua' => 1])
        ->and(DB::table('speaking_sets')->where('code', 'lw-sp-goe-b1-01')->whereNull('deleted_at')->exists())->toBeTrue()
        ->and(implode("\n", $bc['canh_bao']))->toContain('1 bộ đề nói');
});

it('--ban-nhap ghi nháp; đã xuất bản thì không kéo về nháp', function () {
    nhapNoiLw(['--ghi' => true, '--ban-nhap' => true]);
    expect(DB::table('speaking_sentences')->where('status', 'published')->count())->toBe(0)
        ->and(DB::table('speaking_sets')->where('status', 'published')->count())->toBe(0);

    nhapNoiLw(['--ghi' => true]);
    nhapNoiLw(['--ghi' => true, '--ban-nhap' => true]);
    expect(DB::table('speaking_tasks')->where('kind', 'long')->where('status', 'draft')->count())->toBe(0);
});

it('lỗi: thiếu file mã 2 và kể tên; JSON hỏng mã 2; phần lệch bài mẫu mã 1, không ghi gì; nguồn cấm thì ghi nháp', function () {
    nhapNoiLw(['--ghi' => true], 2, chepMauNoi(bo: 'speaking_long_rubrics.json'));
    $thieu = sys_get_temp_dir().'/lwn-hong-'.uniqid();
    mkdir($thieu);
    foreach (array_keys(GoiNoi::TEP) as $ten) {
        file_put_contents("{$thieu}/{$ten}", '{"x": ');
    }
    nhapNoiLw(['--ghi' => true], 2, $thieu);

    $bc = nhapNoiLw(['--ghi' => true], 1, chepMauNoi(function (string $ten, array $d) {
        if ($ten === 'speaking_model_answers.json') {
            $d['records'][0]['parts'][1]['type'] = 'discussion';
        }

        return $d;
    }));
    expect(implode("\n", $bc['loi']))->toContain('LW-SP-GOE-A1-01 phần 2')
        ->and(DB::table('speaking_sentences')->count())->toBe(0)->and(DB::table('rubrics')->count())->toBe(0);

    NguonMacDinh::bao('lernweb-sprechen', true);
    DB::table('content_sources')->where('code', 'lernweb-sprechen')->update(['commercial_use' => 'forbidden']);
    $bc = nhapNoiLw(['--ghi' => true]);
    expect(implode("\n", $bc['canh_bao']))->toContain('ghi nháp')
        ->and(DB::table('speaking_sentences')->where('status', 'published')->count())->toBe(0);
});

it('Đức–Anh đợt 8: bảng điểm thi nói ghi skill speak_exam, bộ đề nối bảng; bảng lỗi thì mã 1, không ghi gì', function () {
    $bc = nhapNoiLw(['--ghi' => true]);
    expect($bc['ghi']['bang_thi_noi']['tao'])->toBe(2)->and($bc['ghi']['bang_tieu_chi']['tao'])->toBe(2);
    $b1 = DB::table('rubrics')->where('code', 'LW-B1-TEST-v1')->first();
    expect($b1)->toMatchObject(['skill' => 'speak_exam', 'max_points' => 50])
        ->and(json_decode((string) $b1->rules, true)['scaled_max'])->toBe(100)
        ->and((int) DB::table('speaking_sets')->where('code', 'lw-sp-goe-b1-01')->value('rubric_id'))->toBe((int) $b1->id);

    DB::table('rubrics')->delete();
    DB::table('speaking_sets')->delete();
    $bc = nhapNoiLw(['--ghi' => true], 1, chepMauNoi(function (string $ten, array $d) {
        if ($ten === 'speaking_exam_rubrics.json') {
            $d['records'][1]['official_max_points'] = 90;
        }

        return $d;
    }));
    expect(implode("\n", $bc['loi']))->toContain('LW-B1-TEST-v1')->and(DB::table('rubrics')->count())->toBe(0);
});
