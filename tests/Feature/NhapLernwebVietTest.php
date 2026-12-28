<?php

use App\Models\User;
use Illuminate\Support\Facades\DB;

// Đức–Anh đợt 5 (docs/viec-de-en-dot-5.md mục 4): gói viet của app:nhap-lernweb trên mẫu tự viết tests/fixtures/lernweb/schreiben
// (4 bảng tiêu chí, 4 đề: 2 free, 1 form, 1 rewrite; 6 câu dịch trong 2 chủ đề).

beforeEach(fn () => $this->seed());

/**
 * @param  array<string, mixed>  $them
 * @return array<string, mixed>
 */
function nhapVietLw(array $them = [], int $maThoat = 0, ?string $nguon = null): array
{
    $json = tempnam(sys_get_temp_dir(), 'lwv');
    test()->artisan('app:nhap-lernweb', ['goi' => 'viet', 'nguon' => $nguon ?? base_path('tests/fixtures/lernweb'), '--json' => $json, ...$them])
        ->assertExitCode($maThoat)->run();

    return json_decode((string) file_get_contents($json), true) ?? [];
}

function chepMauViet(?callable $sua = null, ?string $nguyenVan = null): string
{
    $d = json_decode((string) file_get_contents(base_path('tests/fixtures/lernweb/schreiben/Lernweb_Schreiben_A1-C2_v4.json')), true);
    $dich = sys_get_temp_dir().'/lwv-'.uniqid();
    mkdir($dich, 0777, true);
    file_put_contents("{$dich}/Lernweb_Schreiben_A1-C2_v4.json", $nguyenVan ?? json_encode($sua !== null ? $sua($d) : $d, JSON_UNESCAPED_UNICODE));

    return $dich;
}

it('chạy thử: đếm, không ghi dòng nào', function () {
    $bc = nhapVietLw();

    expect($bc['loi'])->toBe([])->and($bc['da_ghi'])->toBeFalse()
        ->and($bc['so'])->toMatchArray(['bang_tieu_chi' => 4, 'de' => 4, 'de free' => 2, 'de form' => 1, 'de rewrite' => 1, 'cap A1' => 3, 'cap B1' => 1,
            'bo_dich' => 2, 'cau_dich' => 6, 'dap_an_dich' => 12])
        ->and(DB::table('rubrics')->count())->toBe(0)->and(DB::table('writing_tasks')->where('code', 'like', 'schreiben-%')->count())->toBe(0);
});

it('ghi: bảng, đề xuất bản nối bảng, bộ dịch cho mọi giao diện, tên đọc được; người học nộp đề biểu mẫu đủ điểm', function () {
    $bc = nhapVietLw(['--ghi' => true]);
    expect($bc['da_ghi'])->toBeTrue()->and($bc['ghi']['de_viet']['tao'])->toBe(4)->and($bc['ghi']['cau_dich']['tao'])->toBe(6);

    $de = DB::table('writing_tasks')->where('code', 'schreiben-goethe-b1-new-01')->first();
    expect($de)->toMatchObject(['kind' => 'free', 'status' => 'published', 'level' => 3, 'min_words' => 60, 'max_words' => 80])
        ->and((int) $de->rubric_id)->toBe((int) DB::table('rubrics')->where('code', 'G-B1-P1')->value('id'))
        ->and($de->published_at)->not->toBeNull()
        ->and((int) $de->source_id)->toBe((int) DB::table('content_sources')->where('code', 'lernweb-schreiben')->value('id'));

    $bo = DB::table('exercise_sets')->where('slug', 'lw-tr-a1-01')->first();
    expect($bo)->toMatchObject(['needs_base_lang' => null, 'title_en' => 'Family life', 'group_name' => 'Dịch sang tiếng Đức · A1', 'base_lang' => 'en', 'session_size' => 10, 'status' => 'published', 'item_count' => 3])
        ->and(json_decode((string) DB::table('exercises')->where('sig', 'lw:TR-A1-001')->value('extra'), true))->toMatchArray(['self' => true]);

    $this->actingAs(User::factory()->create());
    $form = DB::table('writing_tasks')->where('code', 'schreiben-goethe-a1-new-02')->value('id');
    $this->postJson("/api/v1/viet/{$form}/nop", ['fields' => ['1' => 'Peter', '2' => 'Lang', '3' => '05.03.1990', '4' => '+49 30 12345', '5' => 'bonn']])
        ->assertCreated()->assertJsonPath('data.score', 5)->assertJsonPath('data.max', 5);
});

it('chạy lại: không tạo, không sửa; sửa một câu dịch thì đúng một dòng sửa; bỏ một đề thì chỉ báo', function () {
    nhapVietLw(['--ghi' => true]);
    $bc = nhapVietLw(['--ghi' => true]);

    foreach ($bc['ghi'] as $muc => $g) {
        expect([$muc, $g['tao'], $g['sua']])->toBe([$muc, 0, 0]);
    }

    $thu = chepMauViet(function (array $d) {
        $d['translation_tasks'][0]['accepted_answers_de'][] = 'Mein Bruder ist sehr groß.';
        array_pop($d['tasks']);

        return $d;
    });
    $bc = nhapVietLw(['--ghi' => true], nguon: $thu);

    expect($bc['ghi']['cau_dich'])->toMatchArray(['tao' => 0, 'sua' => 1])
        ->and(DB::table('writing_tasks')->where('code', 'schreiben-goethe-c2-new-01')->whereNull('deleted_at')->exists())->toBeTrue()
        ->and(implode("\n", $bc['canh_bao']))->toContain('1 đề viết schreiben-');
});

it('--ban-nhap ghi nháp; đề đã xuất bản không bị kéo về nháp', function () {
    nhapVietLw(['--ghi' => true, '--ban-nhap' => true]);
    expect(DB::table('writing_tasks')->where('code', 'like', 'schreiben-%')->where('status', 'published')->count())->toBe(0);

    nhapVietLw(['--ghi' => true]);
    nhapVietLw(['--ghi' => true, '--ban-nhap' => true]);
    expect(DB::table('writing_tasks')->where('code', 'like', 'schreiben-%')->where('status', 'draft')->count())->toBe(0);
});

it('lỗi: không có file thì mã 2; JSON hỏng mã 2; một đề trỏ bảng lạ thì mã 1, không ghi gì', function () {
    $trong = sys_get_temp_dir().'/lwv-trong-'.uniqid();
    mkdir($trong);
    nhapVietLw(['--ghi' => true], 2, $trong);
    nhapVietLw(['--ghi' => true], 2, chepMauViet(nguyenVan: '{"x": '));

    $bc = nhapVietLw(['--ghi' => true], 1, chepMauViet(function (array $d) {
        $d['tasks'][1]['rubric_id'] = 'NO-SUCH';

        return $d;
    }));

    expect(implode("\n", $bc['loi']))->toContain('GOETHE-B1-NEW-01')->and(DB::table('rubrics')->count())->toBe(0);
});

it('Đức–Anh đợt 8: bộ đề viết thành đề luyện: đếm, ghi, chạy lại, sửa phút, đề lạ; làm trọn đề A1 ra thô 15, quy đổi 25, không kết luận', function () {
    $bc = nhapVietLw();
    expect($bc['so'])->toMatchArray(['de_luyen' => 2, 'de_luyen A1' => 1, 'de_luyen B1' => 1, 'phan_de_luyen' => 3]);

    $bc = nhapVietLw(['--ghi' => true]);
    expect($bc['ghi']['de_luyen']['tao'])->toBe(2)->and($bc['ghi']['phan_de_luyen']['tao'])->toBe(3);
    $a1 = DB::table('exam_sets')->where('code', 'schreiben-goethe-a1-mock-01')->first();
    expect($a1)->toMatchObject(['title' => 'Goethe-Zertifikat A1 · Schreiben 01', 'level' => 1, 'minutes' => 20, 'status' => 'published', 'certificate' => 'Goethe-Zertifikat A1'])
        ->and(json_decode((string) $a1->scoring, true))->toEqual(['raw_max' => 15, 'scaled_max' => 25, 'factor' => 1.66, 'pass_points' => null])
        ->and(DB::table('exam_parts')->where('set_id', $a1->id)->orderBy('sort')->get(['content_id', 'points'])->map(fn ($p) => [(int) $p->content_id, (int) $p->points])->all())
        ->toBe([[(int) DB::table('writing_tasks')->where('code', 'schreiben-goethe-a1-new-02')->value('id'), 5],
            [(int) DB::table('writing_tasks')->where('code', 'schreiben-goethe-a1-new-01')->value('id'), 10]]);

    $bc = nhapVietLw(['--ghi' => true]);
    expect([$bc['ghi']['de_luyen']['tao'], $bc['ghi']['de_luyen']['sua'], $bc['ghi']['phan_de_luyen']['tao'], $bc['ghi']['phan_de_luyen']['sua']])->toBe([0, 0, 0, 0]);

    $bc = nhapVietLw(['--ghi' => true], nguon: chepMauViet(function (array $d) {
        $d['mock_sets'][1]['duration_minutes'] = 65;

        return $d;
    }));
    expect($bc['ghi']['de_luyen'])->toMatchArray(['tao' => 0, 'sua' => 1]);

    $bc = nhapVietLw(['--ghi' => true], 1, chepMauViet(function (array $d) {
        $d['mock_sets'][0]['task_ids'][] = 'GOETHE-X-NEW-99';

        return $d;
    }));
    expect(implode("\n", $bc['loi']))->toContain('GOETHE-X-NEW-99');

    // Làm trọn đề A1 qua API
    batAi();
    $this->actingAs(nguoiHocAi());
    $luot = $this->postJson("/api/v1/de-luyen/{$a1->id}/bat-dau")->assertCreated()->json('data');
    [$pForm, $pViet] = array_column($luot['parts'], 'id');
    [$form, $viet] = array_column($luot['parts'], 'content_id');
    $this->postJson("/api/v1/viet/{$form}/nop", ['fields' => ['1' => 'Peter', '2' => 'Lang', '3' => '5.3.1990', '4' => '030 12345', '5' => 'Bonn'],
        'exam_attempt' => $luot['id'], 'exam_part' => $pForm])->assertCreated()->assertJsonPath('exam.recorded', true);
    $this->postJson("/api/v1/viet/{$viet}/nop", ['text' => 'Hallo Tom, ich gehe gern mit dir ins Kino, deshalb treffen wir uns um acht Uhr vor dem Kino.',
        'exam_attempt' => $luot['id'], 'exam_part' => $pViet])->assertCreated()->assertJsonPath('exam.recorded', true);
    $kq = $this->postJson("/api/v1/de-luyen/luot/{$luot['id']}/nop")->assertOk()->json('data');
    expect($kq['score'])->toBe(15)->and($kq['scaled'])->toBe(['score' => 25, 'max' => 25, 'pass_points' => null])->and($kq['passed'])->toBeNull();
});
