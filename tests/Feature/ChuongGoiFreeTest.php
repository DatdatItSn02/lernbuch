<?php

use App\Models\User;
use App\Support\Goi\Goi;
use App\Support\Goi\KhoaNoiDung;
use App\Support\KhoaHocChuong;
use App\Support\LuyenTap\BaiTap;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

// Lộ trình học đợt 1b (docs/viec-lo-trinh-hoc-dot-1b.md mục 4): course_chapters.free_access, nội dung của chương đi theo chương.
// Mẫu tests/fixtures/lernweb: K01 (bộ bài tập, bài nghe, bài ngữ pháp), K03; cả hai cấp 1, đổi K03 thành cấp 2 khi cần.

beforeEach(function () {
    $this->seed();
    $this->artisan('app:nhap-lernweb', ['goi' => 'khoa-hoc', 'nguon' => base_path('tests/fixtures/lernweb'), '--ghi' => true])->assertExitCode(0)->run();
    $this->artisan('app:nhap-lernweb', ['goi' => 'nghe', 'nguon' => base_path('tests/fixtures/lernweb'), '--ghi' => true])->assertExitCode(0)->run();
    $this->free = nguoiFree();
    $this->actingAs($this->free);
    KhoaHocChuong::quenBoNho();
});

/** Id nội dung loại $cot của khối chương $ma. @return list<int> */
function noiDungChuong(string $ma, string $cot): array
{
    return DB::table('course_blocks')->join('course_chapters', 'course_chapters.id', '=', 'course_blocks.chapter_id')
        ->where('course_chapters.code', $ma)->whereNull('course_blocks.deleted_at')->whereNotNull("course_blocks.{$cot}")
        ->distinct()->pluck("course_blocks.{$cot}")->map(fn ($v) => (int) $v)->sort()->values()->all();
}

function datChuong(string $ma, array $doi): void
{
    DB::table('course_chapters')->where('code', $ma)->update($doi);
    KhoaHocChuong::quenBoNho();
}

/** Bảng của kind (dùng cho khoaTrong, loc). */
function thuVienLoai(string $kind): Builder
{
    [$bang] = KhoaNoiDung::bang($kind);

    return DB::table($bang)->whereNull("{$bang}.deleted_at");
}

/** @return array{khoa: list<int>, mo: list<int>} */
function demLoai(User $u, string $kind): array
{
    $goi = Goi::cua($u);
    [$bang] = KhoaNoiDung::bang($kind);
    $khoa = array_map('intval', array_keys(KhoaNoiDung::khoaTrong(thuVienLoai($kind), $goi, $kind)));
    sort($khoa);
    $mo = KhoaNoiDung::loc(thuVienLoai($kind), $goi, $kind)->orderBy("{$bang}.id")->pluck("{$bang}.id")->map(fn ($v) => (int) $v)->all();

    return ['khoa' => $khoa, 'mo' => $mo];
}

function boCuaChuong(string $ma): string
{
    return (string) DB::table('exercise_sets')->whereIn('id', noiDungChuong($ma, 'exercise_set_id'))->orderBy('id')->value('slug');
}

const LOAI_CHUONG = ['exercise', 'listen', 'grammar'];

it('mặc định (free_access null) không đổi gì: khoaTrong và loc như luật cũ, K03 cấp 1 và cấp 2', function () {
    foreach ([1, 2] as $cap) {
        datChuong('K03', ['level' => $cap]);
        DB::table('exercise_sets')->whereIn('id', noiDungChuong('K03', 'exercise_set_id'))->update(['level' => $cap]);
        DB::table('listening_clips')->whereIn('id', noiDungChuong('K03', 'clip_id'))->update(['level' => $cap]);
        DB::table('grammar_lessons')->whereIn('id', noiDungChuong('K03', 'grammar_lesson_id'))->update(['level' => $cap]);

        foreach (LOAI_CHUONG as $kind) {
            KhoaHocChuong::quenBoNho();
            $moi = demLoai($this->free, $kind);
            $bay = time();
            DB::table('course_blocks')->update(['deleted_at' => $bay]);
            KhoaHocChuong::quenBoNho();
            $cu = demLoai($this->free, $kind);
            DB::table('course_blocks')->where('deleted_at', $bay)->update(['deleted_at' => null]);
            expect($moi)->toBe($cu, "{$kind}, K03 cấp {$cap}");
        }
    }
});

it('K03 cấp 2 mặc định: chương khoá, bộ của K03 403; free_access 1: mở chương, phần, bộ, Học tiếp', function () {
    datChuong('K03', ['level' => 2]);
    $bo = boCuaChuong('K03');
    DB::table('exercise_sets')->where('slug', $bo)->update(['level' => 2]);

    $this->getJson('/api/v1/khoa-hoc/K03')->assertForbidden()->assertJsonPath('code', 'can_goi');
    $this->getJson("/api/v1/bai-tap/phien?bo={$bo}&thu_tu=1&n=20")->assertForbidden();
    expect(collect($this->getJson('/api/v1/khoa-hoc')->json('data.chapters'))->firstWhere('code', 'K03'))->toHaveKey('locked');

    datChuong('K03', ['free_access' => 1]);
    $this->getJson('/api/v1/khoa-hoc/K03')->assertOk();
    $this->getJson('/api/v1/khoa-hoc/K03/S01')->assertOk();
    $this->putJson('/api/v1/khoa-hoc/K03/S01/xong', ['done' => true])->assertOk();
    $this->getJson("/api/v1/bai-tap/phien?bo={$bo}&thu_tu=1&n=20")->assertOk();
    expect(collect($this->getJson('/api/v1/khoa-hoc')->json('data.chapters'))->firstWhere('code', 'K03'))->not->toHaveKey('locked')
        ->and(demLoai($this->free, 'exercise')['khoa'])->not->toContain((int) DB::table('exercise_sets')->where('slug', $bo)->value('id'));

    DB::table('user_block_progress')->delete();
    $this->putJson('/api/v1/khoa-hoc/trinh-do', ['level' => 2])->assertOk()->assertJsonPath('data.next.chapter', 'K03');
});

it('K01 cấp 1, free_access 0: chương, bộ, bài nghe, bài ngữ pháp của K01 khoá; Học tiếp bỏ qua K01', function () {
    datChuong('K01', ['free_access' => 0]);
    $goi = Goi::cua($this->free);
    $bo = boCuaChuong('K01');

    $this->getJson('/api/v1/khoa-hoc/K01')->assertForbidden();
    $this->getJson('/api/v1/khoa-hoc/K01/S01')->assertForbidden();
    $this->putJson('/api/v1/khoa-hoc/K01/S01/xong', ['done' => true])->assertForbidden();
    $this->getJson("/api/v1/bai-tap/phien?bo={$bo}&thu_tu=1&n=20")->assertForbidden();

    foreach (['exercise' => 'exercise_set_id', 'listen' => 'clip_id', 'grammar' => 'grammar_lesson_id'] as $kind => $cot) {
        $ids = noiDungChuong('K01', $cot);
        $kq = demLoai($this->free, $kind);
        expect(array_intersect($ids, $kq['khoa']))->toBe($ids, $kind)->and(array_intersect($ids, $kq['mo']))->toBe([], $kind);
        [$bang] = KhoaNoiDung::bang($kind);

        foreach ($ids as $id) {
            expect(KhoaNoiDung::biKhoa($goi, $kind, DB::table($bang)->where('id', $id)->first()))->toBeTrue();
        }
    }

    $clip = noiDungChuong('K01', 'clip_id')[0] ?? null;

    if ($clip !== null) {
        $this->getJson("/api/v1/nghe/{$clip}")->assertForbidden();
    }

    $this->putJson('/api/v1/khoa-hoc/trinh-do', ['level' => 1])->assertOk()->assertJsonPath('data.next.chapter', 'K03');
});

it('nội dung không thuộc chương: luật cũ (cấp 1 mở dù K01 khoá; cấp 2 khoá dù K03 mở)', function () {
    $dong = (array) DB::table('exercise_sets')->where('slug', boCuaChuong('K01'))->first();
    unset($dong['id']);
    $cap1 = (int) DB::table('exercise_sets')->insertGetId([...$dong, 'slug' => 'ngoai-chuong-1', 'level' => 1, 'access_tier' => 2]);
    $cap2 = (int) DB::table('exercise_sets')->insertGetId([...$dong, 'slug' => 'ngoai-chuong-2', 'level' => 2, 'access_tier' => 2]);
    datChuong('K01', ['free_access' => 0]);
    datChuong('K03', ['level' => 2, 'free_access' => 1]);

    $kq = demLoai($this->free, 'exercise');
    expect($kq['mo'])->toContain($cap1)->not->toContain($cap2)->and($kq['khoa'])->toContain($cap2)->not->toContain($cap1);
});

it('nội dung hai chương cùng trỏ: mở khi một chương mở, khoá khi cả hai khoá', function () {
    $bo = (int) DB::table('exercise_sets')->where('slug', boCuaChuong('K01'))->value('id');
    $k03 = DB::table('course_chapters')->where('code', 'K03')->first();
    $phan = (int) DB::table('course_sections')->where('chapter_id', $k03->id)->orderBy('sort')->value('id');
    DB::table('course_blocks')->insert(['chapter_id' => $k03->id, 'section_id' => $phan, 'code' => 'K03.S00.B99', 'kind' => 'exercises',
        'title_de' => 'Extra', 'exercise_set_id' => $bo, 'sort' => 99]);
    $goi = Goi::cua($this->free);
    $dong = DB::table('exercise_sets')->where('id', $bo)->first();

    datChuong('K01', ['free_access' => 0]);
    datChuong('K03', ['free_access' => 1]);
    expect(KhoaNoiDung::biKhoa($goi, 'exercise', $dong))->toBeFalse()->and(demLoai($this->free, 'exercise')['mo'])->toContain($bo);

    datChuong('K03', ['free_access' => 0]);
    expect(KhoaNoiDung::biKhoa($goi, 'exercise', $dong))->toBeTrue()->and(demLoai($this->free, 'exercise')['khoa'])->toContain($bo);
});

it('Premium và công tắc mở đủ chức năng: mở hết dù free_access 0', function () {
    datChuong('K01', ['free_access' => 0]);
    capGoi($this->free);
    $this->getJson('/api/v1/khoa-hoc/K01')->assertOk();
    expect(KhoaHocChuong::khoa(Goi::cua($this->free), DB::table('course_chapters')->where('code', 'K01')->first()))->toBeFalse();

    $khac = nguoiFree();
    datGoiMo(true);
    $this->actingAs($khac)->getJson('/api/v1/khoa-hoc/K01')->assertOk();
});

it('bài nghe riêng của người học và chương nháp có free_access 1', function () {
    datChuong('K01', ['free_access' => 0]);
    $goi = Goi::cua($this->free);
    expect(KhoaNoiDung::biKhoa($goi, 'listen', (object) ['id' => 999999, 'access_tier' => 2, 'level' => 6, 'owner_user_id' => $this->free->id]))->toBeFalse();

    // Chương nháp không tính: nội dung của nó không được mở theo
    datChuong('K03', ['level' => 2, 'free_access' => 1, 'status' => 'draft']);
    $bo = noiDungChuong('K03', 'exercise_set_id');
    DB::table('exercise_sets')->whereIn('id', $bo)->update(['level' => 2]);
    expect(array_intersect($bo, demLoai($this->free, 'exercise')['mo']))->toBe([]);
});

it('chủ đề từ vựng chỉ đi theo chương đã chọn: mặc định giữ luật cũ, chọn mở thì mở, chọn khoá thì khoá', function () {
    $this->artisan('app:nhap-lernweb', ['goi' => 'tu-vung', 'nguon' => base_path('tests/fixtures/lernweb'), '--ghi' => true])->assertExitCode(0)->run();
    $this->artisan('app:nhap-lernweb', ['goi' => 'khoa-hoc', 'nguon' => base_path('tests/fixtures/lernweb'), '--ghi' => true])->assertExitCode(0)->run();
    $chuDe = noiDungChuong('K01', 'topic_id');
    expect($chuDe)->not->toBeEmpty();
    DB::table('topics')->whereIn('id', $chuDe)->update(['access_tier' => 2]);
    $khoa = fn () => array_keys(KhoaNoiDung::chuDeKhoa(Goi::cua($this->free)));

    KhoaHocChuong::quenBoNho();
    expect(array_intersect($chuDe, $khoa()))->toBe($chuDe);

    datChuong('K01', ['free_access' => 1]);
    expect(array_intersect($chuDe, $khoa()))->toBe([]);

    DB::table('topics')->whereIn('id', $chuDe)->update(['access_tier' => 1]);
    datChuong('K01', ['free_access' => 0]);
    expect(array_values(array_intersect($chuDe, $khoa())))->toBe($chuDe);
});

it('bộ nhập không đè lựa chọn của quản trị; nhập lại không sửa dòng chương nào', function () {
    datChuong('K03', ['free_access' => 1]);
    datChuong('K01', ['free_access' => 0]);
    $json = tempnam(sys_get_temp_dir(), 'lw');
    $this->artisan('app:nhap-lernweb', ['goi' => 'khoa-hoc', 'nguon' => base_path('tests/fixtures/lernweb'), '--ghi' => true, '--json' => $json])->assertExitCode(0)->run();

    expect(DB::table('course_chapters')->where('code', 'K03')->value('free_access'))->toBe(1)
        ->and(DB::table('course_chapters')->where('code', 'K01')->value('free_access'))->toBe(0);
    $bc = json_decode((string) file_get_contents($json), true);
    expect($bc['ghi']['chuong'])->toMatchArray(['tao' => 0, 'sua' => 0]);
});

it('Luyện nhanh của người Free không bốc câu của bộ thuộc chương khoá', function () {
    datChuong('K01', ['free_access' => 0]);
    $bo = noiDungChuong('K01', 'exercise_set_id');
    $cau = BaiTap::phien($this->free, [], [], false, 60, false, Goi::cua($this->free));
    $boCuaCau = DB::table('exercises')->whereIn('id', array_column($cau, 'id'))->pluck('set_id')->map(fn ($v) => (int) $v)->all();
    expect(array_intersect($bo, $boCuaCau))->toBe([]);
});
