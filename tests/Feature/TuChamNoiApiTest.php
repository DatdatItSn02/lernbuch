<?php

use App\Http\Middleware\KhachXemThu;
use Illuminate\Support\Facades\DB;

// Đức–Anh đợt 8 (docs/viec-de-en-dot-8.md mục 4.3): tự chấm bộ đề nói theo bảng điểm kỳ thi; dữ liệu từ mẫu
// tests/fixtures/lernweb/sprechen (bảng B1 thô tối đa 50, quy đổi 100; bảng A1 dựng từ hằng, 15 quy đổi 25).

const BO_B1 = 'lw-sp-goe-b1-01';
const BO_A1 = 'lw-sp-goe-a1-01';

beforeEach(function () {
    $this->seed();
    $this->artisan('app:nhap-lernweb', ['goi' => 'noi', 'nguon' => base_path('tests/fixtures/lernweb'), '--ghi' => true])->assertExitCode(0)->run();
    $this->u = nguoiHocAi();
    $this->actingAs($this->u);
});

function tuCham(string $bo, int $phan, array $bac)
{
    return test()->putJson("/api/v1/noi/bo-de/{$bo}/tu-cham", ['part' => $phan, 'ratings' => $bac]);
}

it('chi tiết bộ: rubric có nhóm theo phần và nhóm cả bài, phần chưa chấm; bộ không có bảng thì không có khoá', function () {
    $d = $this->getJson('/api/v1/noi/bo-de/'.BO_B1)->assertOk()->json('data');
    expect($d['rubric'])->toMatchArray(['code' => 'LW-B1-TEST-v1', 'guide' => 'Test bands A to E.', 'pass_rule' => 'Test pass rule B1.', 'raw_max' => 50, 'scaled_max' => 100])
        ->and(array_column($d['rubric']['groups'], 'part'))->toBe([1, 2, 3, null])
        ->and($d['rubric']['groups'][0]['criteria'][0])->toMatchArray(['code' => 'p1_1', 'name' => 'Erfüllung'])
        ->and($d['parts'][0])->toMatchArray(['rating' => null, 'self_score' => null])
        ->and($d['self'])->toMatchArray(['all' => null, 'rated' => 0, 'groups' => 4, 'complete' => false]);

    DB::table('speaking_sets')->where('code', BO_A1)->update(['rubric_id' => null]);
    $a1 = $this->getJson('/api/v1/noi/bo-de/'.BO_A1)->json('data');
    expect($a1)->not->toHaveKeys(['rubric', 'self'])->and($a1['parts'][0])->not->toHaveKey('rating');
    tuCham(BO_A1, 1, ['p1_1' => 0])->assertNotFound();
});

it('B1: bốn nhóm ra thô 37,5/50, quy đổi 75; phần tự chấm thành đã luyện; danh sách có score; chấm lại ghi đè', function () {
    tuCham(BO_B1, 1, ['p1_1' => 1, 'p1_2' => 0])->assertOk()->assertJsonPath('data.score', 10.0)->assertJsonPath('data.self.rated', 1);
    tuCham(BO_B1, 2, ['p2_1' => 0])->assertOk();
    tuCham(BO_B1, 3, ['p3_1' => 1])->assertOk()->assertJsonPath('data.score', 7.5);
    $r = tuCham(BO_B1, 0, ['all_1' => 2])->assertOk()->json('data');
    expect($r['self'])->toMatchArray(['raw' => 37.5, 'raw_max' => 50, 'scaled' => 75, 'scaled_max' => 100, 'complete' => true])
        ->and($r['self']['all'])->toBe(['rating' => ['all_1' => 2], 'score' => 8.0]);

    $d = $this->getJson('/api/v1/noi/bo-de/'.BO_B1)->json('data');
    expect($d['parts'][0])->toMatchArray(['done' => true, 'rating' => ['p1_1' => 1, 'p1_2' => 0], 'self_score' => 10]);
    $ds = collect($this->getJson('/api/v1/noi/bo-de')->json('data'))->keyBy('code');
    expect($ds[BO_B1]['score'])->toBe(['scaled' => 75, 'max' => 100])->and($ds[BO_B1]['done'])->toBe(3)->and($ds[BO_A1])->not->toHaveKey('score');

    tuCham(BO_B1, 2, ['p2_1' => 4])->assertOk()->assertJsonPath('data.self.raw', 25.5);
    expect(DB::table('user_speaking_progress')->where('kind', 'part')->count())->toBe(3);
});

it('A1: ba phần mức cao nhất ra 15/15, quy đổi 25; không có nhóm cả bài', function () {
    foreach ([1, 2, 3] as $p) {
        $r = tuCham(BO_A1, $p, ["p{$p}_1" => 0])->assertOk()->json('data');
    }

    expect($r['self'])->toMatchArray(['raw' => 15, 'raw_max' => 15, 'scaled' => 25, 'scaled_max' => 25, 'complete' => true]);
    tuCham(BO_A1, 0, ['all_1' => 0])->assertNotFound();
});

it('lỗi: thiếu mã, mã lạ, bậc 5, bậc 3 ở tiêu chí ba mức 422; phần lạ 404; bỏ dấu đã luyện xoá tự chấm; người khác không thấy', function () {
    tuCham(BO_B1, 1, ['p1_1' => 0])->assertUnprocessable()->assertJsonValidationErrors('ratings');
    tuCham(BO_B1, 1, ['p1_1' => 0, 'p1_2' => 0, 'x' => 0])->assertUnprocessable();
    tuCham(BO_B1, 2, ['p2_1' => 5])->assertUnprocessable();
    tuCham(BO_A1, 1, ['p1_1' => 3])->assertUnprocessable();
    tuCham(BO_B1, 7, ['p7_1' => 0])->assertNotFound();
    $this->putJson('/api/v1/noi/bo-de/'.BO_B1.'/tu-cham', ['part' => 1])->assertUnprocessable();

    tuCham(BO_B1, 2, ['p2_1' => 0])->assertOk();
    $this->putJson('/api/v1/noi/bo-de/'.BO_B1.'/phan/2/xong', ['done' => false])->assertOk();
    expect($this->getJson('/api/v1/noi/bo-de/'.BO_B1)->json('data.parts.1.rating'))->toBeNull();

    tuCham(BO_B1, 2, ['p2_1' => 0])->assertOk();
    $this->actingAs(nguoiHocAi());
    expect($this->getJson('/api/v1/noi/bo-de/'.BO_B1)->json('data.self.rated'))->toBe(0);
});

it('khách 403; gói Free với bộ B1 403', function () {
    $this->actingAs(KhachXemThu::khach());
    tuCham(BO_A1, 1, ['p1_1' => 0])->assertForbidden();

    datGoiMo(false);
    $this->actingAs(nguoiFree());
    tuCham(BO_B1, 2, ['p2_1' => 0])->assertForbidden()->assertJsonPath('code', 'can_goi');
    expect(DB::table('user_speaking_progress')->count())->toBe(0);
});
