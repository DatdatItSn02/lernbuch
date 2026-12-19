<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Testing\TestResponse;

// Lộ trình học đợt 4 (docs/viec-lo-trinh-hoc-dot-4.md mục 4): GET khoa-hoc/xep-trinh-do, câu trắc nghiệm của bài tự kiểm theo cấp.
// Mẫu tests/fixtures/lernweb không có câu trắc nghiệm 3 lựa chọn: chèn bằng themTracNghiem. Bộ tự kiểm lw-k01-s06-b00,
// bộ bài thường lw-k01-s01-b04; K01 và K03 cùng cấp 1.

beforeEach(function () {
    $this->seed();
    $this->artisan('app:nhap-lernweb', ['goi' => 'khoa-hoc', 'nguon' => base_path('tests/fixtures/lernweb'), '--ghi' => true])->assertExitCode(0)->run();
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

/**
 * Chép câu đầu của bộ thành $soCau câu trắc nghiệm; trả id các câu mới.
 *
 * @param  array<string, mixed>  $doi
 * @return list<int>
 */
function themTracNghiem(string $slugBo, int $soCau, array $doi = [], int $soLuaChon = 3): array
{
    $boId = (int) DB::table('exercise_sets')->where('slug', $slugBo)->value('id');
    $dong = (array) DB::table('exercises')->where('set_id', $boId)->orderBy('sort')->first();
    unset($dong['id']);
    $luaChon = array_slice(['Haus', 'Hund', 'Katze', 'Maus'], 0, $soLuaChon);
    $ids = [];

    for ($i = 0; $i < $soCau; $i++) {
        $ids[] = (int) DB::table('exercises')->insertGetId([...$dong, 'kind' => 'mc', 'prompt' => "Frage {$i}: Das ist ein ____.",
            'answers' => json_encode(['Haus']), 'choices' => json_encode($luaChon), 'hint' => 'Gợi ý', 'explanation' => 'Giải thích',
            'extra' => '{}', 'sig' => "xtd-{$slugBo}-{$i}-".$soLuaChon.'-'.count($doi), 'sort' => 1000 + $i, ...$doi]);
    }

    return $ids;
}

function goiXep(int|string $cap): TestResponse
{
    return test()->getJson('/api/v1/khoa-hoc/xep-trinh-do?cap='.$cap);
}

const BO_XEP = 'lw-k01-s06-b00';

it('chưa đăng nhập 401; thiếu cap, cap lạ 422', function () {
    auth()->logout();
    $this->app['auth']->forgetGuards();
    goiXep(1)->assertUnauthorized();

    $this->actingAs($this->user);
    $this->getJson('/api/v1/khoa-hoc/xep-trinh-do')->assertUnprocessable();
    goiXep(9)->assertUnprocessable();
    goiXep('abc')->assertUnprocessable();
});

it('10 câu ở bộ tự kiểm: trả 8 câu trắc nghiệm 3 lựa chọn, bỏ gợi ý và giải thích, need 6', function () {
    $ids = themTracNghiem(BO_XEP, 10);
    $r = goiXep(1)->assertOk();
    $cau = $r->json('data.questions');

    expect($cau)->toHaveCount(8)->and($r->json('meta.need'))->toBe(6)->and($r->json('meta.levels'))->toContain(1)->and($r->json('data.level'))->toBe(1);

    foreach ($cau as $c) {
        expect($ids)->toContain($c['id'])->and($c['kind'])->toBe('mc')->and($c['hint'])->toBeNull()->and($c['explanation'])->toBeNull();
        $lc = $c['options'];
        sort($lc);
        expect($lc)->toBe(['Haus', 'Hund', 'Katze']);
    }
});

it('không lấy câu 2 lựa chọn, câu có ngữ cảnh, câu của bộ bài thường, câu đã xoá', function () {
    themTracNghiem(BO_XEP, 2, [], 2);
    themTracNghiem(BO_XEP, 2, ['extra' => json_encode(['ctx' => 'Im Café.'])]);
    themTracNghiem('lw-k01-s01-b04', 5);
    $xoa = themTracNghiem(BO_XEP, 2, ['deleted_at' => time()]);

    expect(goiXep(1)->assertOk()->json('data.questions'))->toBe([])->and(goiXep(1)->json('meta.need'))->toBe(0);
    expect($xoa)->toHaveCount(2);
});

it('bộ có ngữ cảnh chung hay bài nghe: không lấy', function () {
    themTracNghiem(BO_XEP, 3);
    expect(goiXep(1)->json('data.questions'))->toHaveCount(3)->and(goiXep(1)->json('meta.need'))->toBe(3);

    DB::table('exercise_sets')->where('slug', BO_XEP)->update(['context' => 'Lesen Sie.']);
    expect(goiXep(1)->json('data.questions'))->toBe([]);

    DB::table('exercise_sets')->where('slug', BO_XEP)->update(['context' => null, 'clip_id' => 1]);
    expect(goiXep(1)->json('data.questions'))->toBe([]);
});

it('cấu hình số câu và mức vững', function () {
    themTracNghiem(BO_XEP, 10);
    config(['lernweb.xep_trinh_do' => ['cau' => 4, 'dat' => 50]]);
    $r = goiXep(1)->assertOk();

    expect($r->json('data.questions'))->toHaveCount(4)->and($r->json('meta.need'))->toBe(2);
});

it('chương nháp không tính', function () {
    themTracNghiem(BO_XEP, 5);
    DB::table('course_chapters')->where('code', 'K01')->update(['status' => 'draft']);

    expect(goiXep(1)->assertOk()->json('data.questions'))->toBe([]);
});

it('người Free nhận câu của cấp chưa mở, locked đúng; Premium locked rỗng; chương vẫn 403 với Free', function () {
    themTracNghiem(BO_XEP, 5);
    DB::table('course_chapters')->where('code', 'K01')->update(['level' => 2]);
    $free = nguoiFree();
    $this->actingAs($free);

    $r = goiXep(2)->assertOk();
    expect($r->json('data.questions'))->toHaveCount(5)->and($r->json('meta.locked'))->toBe([2]);
    $this->getJson('/api/v1/khoa-hoc/K01')->assertForbidden();

    capGoi($free);
    expect(goiXep(2)->assertOk()->json('meta.locked'))->toBe([]);
});

it('không ghi gì; khách xem thử gọi được', function () {
    themTracNghiem(BO_XEP, 5);
    $dem = fn () => [DB::table('exercise_runs')->count(), DB::table('user_exercise_stats')->count(), DB::table('user_block_progress')->count()];
    $truoc = $dem();
    goiXep(1)->assertOk();
    expect($dem())->toBe($truoc);

    $this->actingAs(KhachXemThu::khach());
    goiXep(1)->assertOk();
});
