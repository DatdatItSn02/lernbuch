<?php

use Illuminate\Support\Facades\DB;

// Đức–Anh đợt 8 (docs/viec-de-en-dot-8.md mục 3.2): đề luyện theo chứng chỉ: quy đổi điểm, ngưỡng đạt theo điểm quy đổi,
// không kết luận khi không có ngưỡng; đề cũ không đổi; danh sách không truy vấn theo từng đề.

const BAI_CO_DESHALB = 'Liebe Lena, ich komme gern zu deiner Party am Samstag, deshalb bringe ich einen Kuchen mit. Viele Grüße';

beforeEach(function () {
    $this->seed();
    batAi();
    $this->u = nguoiHocAi();
    $this->actingAs($this->u);
    $this->viet = taoDeViet();
});

function deChungChi(int $viet, array $scoring, array $doi = []): int
{
    return taoDeLuyen([['write', $viet, 20]], ['level' => 3, 'certificate' => 'Goethe-Zertifikat B1', 'code' => 'schreiben-x-'.uniqid(),
        'scoring' => json_encode($scoring), ...$doi]);
}

function lamTronDe(int $de, ?int $viet, string $bai = BAI_CO_DESHALB): array
{
    $luot = test()->postJson("/api/v1/de-luyen/{$de}/bat-dau")->assertSuccessful()->json('data');

    if ($viet !== null) {
        $phan = (int) DB::table('exam_parts')->where('set_id', $de)->value('id');
        test()->postJson("/api/v1/viet/{$viet}/nop", ['text' => $bai, 'exam_attempt' => $luot['id'], 'exam_part' => $phan])->assertCreated()
            ->assertJsonPath('exam.recorded', true);
    }

    return test()->postJson("/api/v1/de-luyen/luot/{$luot['id']}/nop")->assertOk()->json('data');
}

it('B1: thô 20 quy đổi 100, đạt; lượt sau không làm phần nào: 0, chưa đạt; chi tiết có thang và ngưỡng', function () {
    $de = deChungChi($this->viet, ['raw_max' => 20, 'scaled_max' => 100, 'factor' => 5, 'pass_points' => 60]);

    $l1 = lamTronDe($de, $this->viet);
    expect($l1['score'])->toBe(20)->and($l1['passed'])->toBeTrue()->and($l1['scaled'])->toBe(['score' => 100, 'max' => 100, 'pass_points' => 60]);

    $l2 = lamTronDe($de, null);
    expect($l2['passed'])->toBeFalse()->and($l2['scaled']['score'])->toBe(0);

    $d = $this->getJson("/api/v1/de-luyen/{$de}")->assertOk()->json('data');
    expect($d['certificate'])->toBe('Goethe-Zertifikat B1')->and($d['scoring'])->toBe(['raw_max' => 20, 'scaled_max' => 100, 'pass_points' => 60])
        ->and(array_column($d['attempts'], 'passed'))->toBe([false, true]);
});

it('A1 không có ngưỡng: passed null ở lượt, ở các lượt đã làm, ở danh sách; quy đổi theo hệ số 1,66', function () {
    $de = deChungChi($this->viet, ['raw_max' => 20, 'scaled_max' => 33, 'factor' => 1.66, 'pass_points' => null], ['level' => 1]);

    $l = lamTronDe($de, $this->viet);
    expect($l['passed'])->toBeNull()->and($l['scaled'])->toBe(['score' => 33, 'max' => 33, 'pass_points' => null])
        ->and(DB::table('exam_attempts')->value('passed'))->toBeNull();
    expect($this->getJson("/api/v1/de-luyen/{$de}")->json('data.attempts.0.passed'))->toBeNull();

    $ds = collect($this->getJson('/api/v1/de-luyen')->json('data'))->keyBy('id');
    expect($ds[$de]['best'])->toBe(['percent' => 100, 'passed' => null])->and($ds[$de]['certificate'])->toBe('Goethe-Zertifikat B1');
});

it('đề cũ không có scoring: luật pass_percent, không có khoá mới', function () {
    $de = taoDeLuyen([['write', $this->viet, 20]]);
    $l = lamTronDe($de, $this->viet);

    expect($l['passed'])->toBeTrue()->and($l)->not->toHaveKey('scaled');
    $d = $this->getJson("/api/v1/de-luyen/{$de}")->json('data');
    expect($d)->not->toHaveKeys(['certificate', 'scoring']);
    expect(collect($this->getJson('/api/v1/de-luyen')->json('data'))->firstWhere('id', $de))->not->toHaveKey('certificate');
});

it('danh sách: số truy vấn không tăng theo số đề', function () {
    $dem = function (): int {
        DB::flushQueryLog();
        DB::enableQueryLog();
        $this->getJson('/api/v1/de-luyen')->assertOk();
        $n = count(DB::getQueryLog());
        DB::disableQueryLog();

        return $n;
    };

    foreach (range(1, 3) as $i) {
        taoDeLuyen([['write', $this->viet, 20]], ['title' => "Đề {$i}"]);
    }

    $ba = $dem();

    foreach (range(4, 30) as $i) {
        taoDeLuyen([['write', $this->viet, 20]], ['title' => "Đề {$i}"]);
    }

    expect(count($this->getJson('/api/v1/de-luyen')->json('data')))->toBe(30)->and($dem())->toBe($ba);
});

it('đợt 21, ngưỡng theo nhóm kỹ năng: tổng đủ mà một nhóm thiếu thì chưa đạt; mọi nhóm đủ thì đạt; đề không có nhóm như cũ', function () {
    $doc = taoBaiDoc();
    taoCauHoiDoc($doc);
    $thang = ['raw_max' => 100, 'scaled_max' => 100, 'factor' => 1, 'pass_points' => 60];
    $nhom = [['skills' => ['read', 'listen'], 'min' => 60], ['skills' => ['write'], 'min' => 60], ['skills' => ['speak'], 'min' => 60]];
    $tao = fn (array $scoring) => taoDeLuyen([['read', $doc, 80], ['write', $this->viet, 20]], ['certificate' => 'Format', 'scoring' => json_encode($scoring)]);
    $lam = function (int $de, int $doc, int $viet): array {
        $luot = $this->postJson("/api/v1/de-luyen/{$de}/bat-dau")->assertSuccessful()->json('data');

        foreach ([$doc, $viet] as $i => $diem) {
            $p = $luot['parts'][$i];
            DB::table('exam_part_results')->insert(['attempt_id' => $luot['id'], 'part_id' => $p['id'], 'user_id' => $this->u->id, 'skill' => $p['skill'],
                'points' => $p['points'], 'score' => $diem, 'detail' => '{}', 'created_at' => time()]);
        }

        return $this->postJson("/api/v1/de-luyen/luot/{$luot['id']}/nop")->assertOk()->json('data');
    };

    $de = $tao([...$thang, 'groups' => $nhom]);
    $l = $lam($de, 80, 11);
    // Nhóm Nói không có phần nào trong đề: bỏ qua; nhóm đầu chỉ còn Đọc
    expect($l['scaled']['score'])->toBe(91)->and($l['passed'])->toBeFalse()->and($l['groups'])->toBe([
        ['skills' => ['read'], 'percent' => 100, 'min' => 60, 'passed' => true],
        ['skills' => ['write'], 'percent' => 55, 'min' => 60, 'passed' => false],
    ]);
    expect($lam($de, 60, 12)['passed'])->toBeTrue();
    // Nhóm nào cũng đủ nhưng tổng thiếu thì vẫn chưa đạt
    expect($lam($tao([...$thang, 'pass_points' => 90, 'groups' => $nhom]), 60, 12)['passed'])->toBeFalse();

    $cu = $lam($tao($thang), 80, 0);
    expect($cu['passed'])->toBeTrue()->and($cu)->not->toHaveKey('groups');
});
