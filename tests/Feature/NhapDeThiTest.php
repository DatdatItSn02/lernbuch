<?php

use App\Support\De\DeThi;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

// Đợt 20 (docs/viec-de-thi-a1.md): đề thi thử tự soạn, app:nhap-de-thi.

const MA_DE = 'dt-goethe-a1-01';

function deThiMau(): array
{
    return json_decode((string) file_get_contents(database_path('data/de-thi/goethe-a1-01.json')), true);
}

/** Ghi các đề ra một thư mục tạm, trả đường dẫn. */
function thuMucDe(array ...$de): string
{
    $t = sys_get_temp_dir().'/de-thi-'.uniqid();
    mkdir($t);

    foreach ($de as $i => $d) {
        file_put_contents("{$t}/de-{$i}.json", json_encode($d, JSON_UNESCAPED_UNICODE));
    }

    return $t;
}

it('mọi file đề trong kho đều đạt phép kiểm; A1 đủ 15 câu nghe, 15 câu đọc, 60 điểm', function () {
    foreach (glob(database_path('data/de-thi/*.json')) as $f) {
        expect(DeThi::kiem(json_decode((string) file_get_contents($f), true)))->toBe([], basename($f));
    }

    $phan = collect(deThiMau()['phan']);
    expect($phan->where('ky_nang', 'listen')->sum(fn ($p) => count($p['cau'])))->toBe(15)
        ->and($phan->where('ky_nang', 'read')->sum(fn ($p) => count($p['cau'])))->toBe(15)
        ->and($phan->sum('diem'))->toBe(60);
});

it('mỗi cấp năm đề: cùng cấu trúc, mã khác nhau, câu đúng sai không dồn một phía, không câu nào lặp giữa các đề', function (string $mau, array $dungSai, int $soCau) {
    $de = collect(glob(database_path("data/de-thi/goethe-{$mau}.json")))->map(fn (string $f) => [...json_decode((string) file_get_contents($f), true), 'tep' => basename($f, '.json')]);
    $khung = fn (array $d) => array_map(fn (array $p) => [$p['ma'], $p['ky_nang'], $p['diem'], count($p['cau'] ?? $p['o'] ?? $p['y'])], $d['phan']);
    $cau = [];

    foreach ($de as $d) {
        expect($d['ma'])->toBe($d['tep'])->and($khung($d))->toBe($khung($de[0]))->and($d['thang'])->toBe($de[0]['thang']);

        foreach ($dungSai as $ma) {
            $cua = collect(collect($d['phan'])->firstWhere('ma', $ma)['cau']);
            expect($cua->whereIn('a', ['Richtig', 'Ja'])->count())->toBeGreaterThanOrEqual((int) ceil($cua->count() / 3))->toBeLessThanOrEqual(intdiv($cua->count() * 2, 3));
        }

        foreach ($d['phan'] as $p) {
            foreach ($p['cau'] ?? [] as $c) {
                $cau[] = preg_replace('/^\d+\. /', '', $c['q']);
            }
        }
    }

    expect($de)->toHaveCount(5)->and($de->pluck('ten')->unique())->toHaveCount(5)->and(array_unique($cau))->toHaveCount($soCau);
})->with([
    ['a1-*', ['h2', 'l1', 'l3'], 150], ['a2-*', ['h4'], 200],
    ['b1-*-l', ['l1', 'l4'], 150], ['b1-*-h', ['h3'], 150], ['b1-*-s', [], 0], ['b1-*-p', [], 0],
]);

it('B1: một bộ là bốn đề theo mô-đun, mỗi đề 100 điểm quy đổi; danh sách gom được; mười quảng cáo xếp A đến J', function () {
    $this->seed();
    batAi();
    $this->actingAs(nguoiHocAi());

    foreach (['l', 'h', 's', 'p'] as $m) {
        $this->artisan('app:nhap-de-thi', ['ma' => "goethe-b1-01-{$m}", '--ghi' => true, '--xuat-ban' => true])->assertExitCode(0);
    }

    $ds = collect($this->getJson('/api/v1/de-luyen')->assertOk()->json('data'))->where('series', 'goethe-b1-01')->keyBy('module');
    expect($ds->keys()->sort()->values()->all())->toBe(['listen', 'read', 'speak', 'write'])
        ->and($ds->map(fn ($d) => $d['minutes'])->all())->toEqual(['read' => 65, 'listen' => 40, 'write' => 60, 'speak' => 30])
        ->and($ds->pluck('family')->unique()->all())->toBe(['Goethe-Format B1']);

    foreach ($ds as $d) {
        expect($this->getJson("/api/v1/de-luyen/{$d['id']}")->assertOk()->json('data.scoring'))->toMatchArray(['scaled_max' => 100, 'pass_points' => 60]);
    }

    $bai = (int) DB::table('reading_texts')->where('code', 'dt-goethe-b1-01-l-l3')->value('id');
    expect($this->getJson("/api/v1/doc/{$bai}")->assertOk()->json('data.questions.0.options'))
        ->toBe([...array_map(fn (string $c) => "Anzeige {$c}", range('A', 'J')), 'Keine Anzeige passt.']);
});

it('A2: 13 phần, 80 điểm quy đổi 100; chọn quảng cáo xếp A đến F rồi Keine, câu không khớp quảng cáo nào không có câu chứng minh', function () {
    $this->seed();
    batAi();
    $this->actingAs(nguoiHocAi());
    $this->artisan('app:nhap-de-thi', ['ma' => 'goethe-a2-01', '--ghi' => true, '--xuat-ban' => true])->assertExitCode(0);
    $id = (int) DB::table('exam_sets')->where('code', 'dt-goethe-a2-01')->value('id');
    $d = $this->getJson("/api/v1/de-luyen/{$id}")->assertOk()->json('data');
    expect($d['parts'])->toHaveCount(13)->and($d['max'])->toBe(80)->and($d['minutes'])->toBe(105)->and($d['scoring'])->toBe(['raw_max' => 80, 'scaled_max' => 100, 'pass_points' => 60]);

    // Đợt 21: ngưỡng theo nhóm kỹ năng nằm ở scoring.groups
    $scoring = json_decode((string) DB::table('exam_sets')->where('id', $id)->value('scoring'), true);
    expect($scoring)->not->toHaveKey('nhom')->and($scoring['groups'])->toEqual([['skills' => ['read', 'listen', 'write'], 'min' => 60], ['skills' => ['speak'], 'min' => 60]]);

    $bai = (int) DB::table('reading_texts')->where('code', 'dt-goethe-a2-01-l4')->value('id');
    $cau = $this->getJson("/api/v1/doc/{$bai}")->assertOk()->json('data.questions');
    expect($cau[2]['options'])->toBe([...array_map(fn (string $c) => "Anzeige {$c}", range('A', 'F')), 'Keine Anzeige passt.']);
    $kq = $this->postJson("/api/v1/doc/{$bai}/tra-loi", ['answers' => array_map(fn (array $q) => ['question_id' => $q['id'], 'choice' => 'Keine Anzeige passt.'], $cau)])->assertOk()->json('data');
    expect($kq['correct'])->toBe(1)->and($kq['results'][2]['correct'])->toBeTrue()->and($kq['results'][2]['evidence'])->toBeNull();
});

it('kiểm bắt được: câu chứng minh lạ, lựa chọn trùng, tổng điểm lệch, thiếu người nói, ô biểu mẫu thiếu, kỹ năng lạ', function (Closure $doi, string $chu) {
    $d = deThiMau();
    $doi($d);
    expect(implode("\n", DeThi::kiem($d)))->toContain($chu);
})->with([
    'chứng minh' => [function (array &$d) {
        $d['phan'][0]['cau'][0]['ev'] = 'Das steht nicht im Text.';
    }, 'phan/h1/cau/1: câu chứng minh'],
    'thiếu chứng minh' => [function (array &$d) {
        unset($d['phan'][0]['cau'][0]['ev']);
    }, 'phan/h1/cau/1: câu chứng minh'],
    'quá nhiều lựa chọn' => [function (array &$d) {
        $d['phan'][0]['cau'][0]['sai'] = array_map('strval', range(1, 11));
    }, 'phan/h1/cau/1: cần 2 đến 11 lựa chọn'],
    'trùng' => [function (array &$d) {
        $d['phan'][3]['cau'][1]['sai'] = [$d['phan'][3]['cau'][1]['a']];
    }, 'phan/l1/cau/2: lựa chọn trùng'],
    'điểm' => [function (array &$d) {
        $d['phan'][0]['diem'] = 7;
    }, 'tổng điểm các phần (61)'],
    'người nói' => [function (array &$d) {
        $d['phan'][1]['loi_thoai'][0][0] = '';
    }, 'phan/h2: câu 1 thiếu người nói'],
    'biểu mẫu' => [function (array &$d) {
        array_pop($d['phan'][6]['o']);
    }, 'phan/s1: biểu mẫu'],
    'kỹ năng' => [function (array &$d) {
        $d['phan'][0]['ky_nang'] = 'sing';
    }, 'phan/h1: ky_nang lạ'],
    'nói dài sai giây' => [function (array &$d) {
        $d['phan'][8] = [...$d['phan'][8], 'kieu' => 'long', 'giay_min' => 90, 'giay_max' => 60, 'so_tu' => 60, 'bang' => 'LW-LONG-TEXT-B1'];
    }, 'phan/p1: giay_min'],
    'nói dài thiếu bảng' => [function (array &$d) {
        $d['phan'][8] = [...$d['phan'][8], 'kieu' => 'long', 'giay_min' => 60, 'giay_max' => 90, 'so_tu' => 10];
    }, 'phan/p1: thiếu bang'],
    'nói kiểu lạ' => [function (array &$d) {
        $d['phan'][8]['kieu'] = 'medium';
    }, 'phan/p1: kieu'],
    'nhóm rỗng' => [function (array &$d) {
        $d['thang']['nhom'] = [];
    }, 'thang.nhom/1'],
    'nhóm kỹ năng lạ' => [function (array &$d) {
        $d['thang']['nhom'] = [['ky_nang' => ['read'], 'dat' => 60], ['ky_nang' => ['sing'], 'dat' => 60]];
    }, 'thang.nhom/2'],
    'nhóm sai mức' => [function (array &$d) {
        $d['thang']['nhom'] = [['ky_nang' => ['read'], 'dat' => 101]];
    }, 'thang.nhom/1'],
    'rỗng' => [function (array &$d) {
        $d = [];
    }, 'phan: cần 1 đến'],
]);

it('chạy thử không ghi gì; file hỏng hay mã lạ thì báo lỗi, không ghi', function () {
    $truoc = DB::table('reading_texts')->count();
    $this->artisan('app:nhap-de-thi')->expectsOutputToContain('chưa ghi gì')->assertExitCode(0);
    $this->artisan('app:nhap-de-thi', ['ma' => 'khong-co', '--ghi' => true])->assertExitCode(2);
    $this->artisan('app:nhap-de-thi', ['ma' => '../x', '--ghi' => true])->assertExitCode(2);

    // Một đề hỏng thì cả lượt không ghi
    $hong = deThiMau();
    $hong['ma'] = 'hong-01';
    $hong['phan'][0]['cau'] = [];
    $this->artisan('app:nhap-de-thi', ['--thu-muc' => thuMucDe(deThiMau(), $hong), '--ghi' => true])
        ->expectsOutputToContain('phan/h1: chưa có câu hỏi')->assertExitCode(1);

    $t = thuMucDe();
    file_put_contents("{$t}/x.json", '{hỏng');
    $this->artisan('app:nhap-de-thi', ['--thu-muc' => $t, '--ghi' => true])->assertExitCode(1);

    expect(DB::table('reading_texts')->count())->toBe($truoc)->and(DB::table('exam_sets')->where('code', MA_DE)->exists())->toBeFalse()
        ->and(DB::table('content_sources')->where('code', DeThi::NGUON)->exists())->toBeFalse();
});

it('ghi nháp thì người học chưa thấy; xuất bản thì thấy đề, đủ 11 phần; chạy lại không đổi gì', function () {
    $this->seed();
    batAi();
    $this->actingAs(nguoiHocAi());

    $this->artisan('app:nhap-de-thi', ['ma' => 'goethe-a1-01', '--ghi' => true])->assertExitCode(0);
    $id = (int) DB::table('exam_sets')->where('code', MA_DE)->value('id');
    expect(DB::table('exam_sets')->where('id', $id)->value('status'))->toBe('draft')
        ->and(DB::table('listening_questions')->where('status', 'published')->whereIn('clip_id', DB::table('listening_clips')->where('code', 'like', MA_DE.'%')->pluck('id'))->count())->toBe(0);
    $this->getJson("/api/v1/de-luyen/{$id}")->assertNotFound();

    $this->artisan('app:nhap-de-thi', ['--ghi' => true, '--xuat-ban' => true])->assertExitCode(0);
    $d = $this->getJson("/api/v1/de-luyen/{$id}")->assertOk()->json('data');
    expect(array_column($d['parts'], 'skill'))->toBe([...array_fill(0, 3, 'listen'), ...array_fill(0, 3, 'read'), 'write', 'write', 'speak', 'speak', 'speak'])
        ->and($d['max'])->toBe(60)->and($d['minutes'])->toBe(80)->and($d['parts'][0]['title'])->toBe('Hören, Teil 1: Kurze Gespräche');

    Artisan::call('app:nhap-de-thi', ['--ghi' => true, '--xuat-ban' => true]);
    preg_match_all('/mới (\d+), sửa (\d+), giữ nguyên (\d+)/', Artisan::output(), $m);
    expect(array_sum($m[1]))->toBe(0)->and(array_sum($m[2]))->toBe(0)->and(array_sum($m[3]))->toBeGreaterThan(50);

    // Ghi nháp sau khi đã xuất bản không gỡ đề xuống
    $this->artisan('app:nhap-de-thi', ['--ghi' => true])->assertExitCode(0);
    $this->getJson("/api/v1/de-luyen/{$id}")->assertOk();
});

it('nội dung của đề không hiện ở thư viện Đọc, Nghe, Viết, Nói', function () {
    $this->seed();
    batAi();
    $this->actingAs(nguoiHocAi());
    $this->artisan('app:nhap-de-thi', ['--ghi' => true, '--xuat-ban' => true])->assertExitCode(0);

    foreach (['doc', 'nghe', 'viet', 'noi'] as $duong) {
        expect($this->getJson("/api/v1/{$duong}")->assertOk()->getContent())->not->toContain(', Teil 1: ');
    }

    $bai = (int) DB::table('reading_texts')->where('code', MA_DE.'-l1')->value('id');
    $this->getJson("/api/v1/doc/{$bai}")->assertOk();
});

it('làm đề: đúng hết Nghe, Đọc, biểu mẫu được 35 điểm thô, quy đổi 58, chưa đạt', function () {
    $this->seed();
    batAi();
    $this->actingAs(nguoiHocAi());
    $this->artisan('app:nhap-de-thi', ['--ghi' => true, '--xuat-ban' => true])->assertExitCode(0);
    $id = (int) DB::table('exam_sets')->where('code', MA_DE)->value('id');
    $luot = $this->postJson("/api/v1/de-luyen/{$id}/bat-dau")->assertSuccessful()->json('data');
    $mau = collect(deThiMau()['phan'])->values();

    foreach ($luot['parts'] as $i => $p) {
        $thi = ['exam_attempt' => $luot['id'], 'exam_part' => $p['id']];

        if (in_array($p['skill'], ['read', 'listen'], true)) {
            $duong = $p['skill'] === 'read' ? 'doc' : 'nghe';
            $cau = $this->getJson("/api/v1/{$duong}/{$p['content_id']}")->assertOk()->json('data.questions');
            expect(array_column($cau, 'question'))->toBe(array_column($mau[$i]['cau'], 'q'));
            $tl = array_map(fn (array $q, array $c) => ['question_id' => $q['id'], 'choice' => $c['a']], $cau, $mau[$i]['cau']);
            $this->postJson("/api/v1/{$duong}/{$p['content_id']}/tra-loi", ['answers' => $tl, ...$thi])->assertOk()
                ->assertJsonPath('data.exam.recorded', true)->assertJsonPath('data.correct', count($tl));
        }
    }

    $form = $luot['parts'][6];
    $this->postJson("/api/v1/viet/{$form['content_id']}/nop", ['fields' => ['1' => 'Rossi', '2' => 'Gartenstr. 8', '3' => 'Freiburg', '4' => 'Köchin', '5' => 'abends'],
        'exam_attempt' => $luot['id'], 'exam_part' => $form['id']])->assertSuccessful()->assertJsonPath('exam.recorded', true);

    $kq = $this->postJson("/api/v1/de-luyen/luot/{$luot['id']}/nop")->assertOk()->json('data');
    expect($kq['score'])->toBe(35)->and($kq['scaled'])->toBe(['score' => 58, 'max' => 100, 'pass_points' => 60])->and($kq['passed'])->toBeFalse();
});

it('sửa file rồi nhập lại: cập nhật tại chỗ, câu bớt đi được cất, mã phần của đề giữ nguyên', function () {
    $this->seed();
    $this->artisan('app:nhap-de-thi', ['--ghi' => true, '--xuat-ban' => true])->assertExitCode(0);
    $phan = DB::table('exam_parts')->where('set_id', DB::table('exam_sets')->where('code', MA_DE)->value('id'))->orderBy('sort')->pluck('id')->all();
    $d = deThiMau();
    $d['phan'][0]['cau'][0]['q'] = '1. Wo arbeitet Frau Keller?';
    array_pop($d['phan'][0]['cau']);
    array_pop($d['phan'][3]['cau']);
    $d['phan'][1]['loi_thoai'][] = ['Ansage', 'Ende.'];
    $this->artisan('app:nhap-de-thi', ['--thu-muc' => thuMucDe($d), '--ghi' => true])->assertExitCode(0);

    $h1 = DB::table('listening_clips')->where('code', MA_DE.'-h1')->value('id');
    $h2 = DB::table('listening_clips')->where('code', MA_DE.'-h2')->first();
    $l1 = DB::table('reading_texts')->where('code', MA_DE.'-l1')->value('id');
    expect(DB::table('listening_questions')->where('clip_id', $h1)->where('status', 'published')->count())->toBe(5)
        ->and(DB::table('listening_questions')->where('clip_id', $h1)->where('sort', 1)->value('question'))->toBe('1. Wo arbeitet Frau Keller?')
        ->and(DB::table('reading_questions')->where('text_id', $l1)->where('status', 'published')->count())->toBe(4)
        ->and((int) $h2->segment_count)->toBe(DB::table('listening_segments')->where('clip_id', $h2->id)->count())
        ->and(DB::table('exam_parts')->where('set_id', DB::table('exam_sets')->where('code', MA_DE)->value('id'))->orderBy('sort')->pluck('id')->all())->toBe($phan);
});

it('đợt 22: đề nói dài ghi đủ cột, nối bảng tiêu chí khi có; thiếu bảng thì cảnh báo và để trống; 11 lựa chọn đạt', function () {
    $this->seed();
    batAi();
    $this->actingAs(nguoiHocAi());
    $d = deThiMau();
    $d['phan'][0]['cau'][0]['sai'] = array_map('strval', range(1, 10));
    expect(DeThi::kiem($d))->toBe([]);
    $d['phan'][8] = [...$d['phan'][8], 'kieu' => 'long', 'giay_min' => 90, 'giay_max' => 180, 'so_tu' => 60, 'bang' => 'THU-LONG'];
    $nhap = fn () => $this->artisan('app:nhap-de-thi', ['--thu-muc' => thuMucDe($d), '--ghi' => true, '--xuat-ban' => true]);
    $dong = fn (string $ma) => DB::table('speaking_tasks')->where('code', MA_DE.$ma)->first();

    $nhap()->expectsOutputToContain('chưa có bảng tiêu chí THU-LONG')->assertExitCode(0);
    expect($dong('-p1')->rubric_id)->toBeNull();

    // Bảng của phần Viết trùng mã thì không nhận
    $bang = (int) DB::table('rubrics')->insertGetId(['code' => 'THU-LONG', 'skill' => 'write', 'certificate' => 'Thử', 'max_points' => 100,
        'criteria' => json_encode([['code' => 'task', 'name' => 'Aufgabe', 'levels' => [['band' => 'A', 'points' => 100, 'desc' => 'Gut.']]]]), 'created_at' => time()]);
    $nhap()->assertExitCode(0);
    expect($dong('-p1')->rubric_id)->toBeNull();
    DB::table('rubrics')->where('id', $bang)->update(['skill' => 'speak']);
    $nhap()->assertExitCode(0);

    $p1 = $dong('-p1');
    expect([(int) $p1->rubric_id, $p1->kind, (int) $p1->min_seconds, (int) $p1->long_seconds, (int) $p1->min_words, (int) $p1->max_seconds])->toBe([$bang, 'long', 90, 180, 60, 30]);
    $this->getJson("/api/v1/noi/{$p1->id}")->assertOk()->assertJsonPath('data.kind', 'long')->assertJsonPath('data.long_seconds', 180);
    $p2 = $dong('-p2');
    expect([$p2->kind, $p2->min_seconds, $p2->long_seconds, $p2->min_words])->toBe(['short', null, null, null]);
});
