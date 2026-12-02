<?php

use App\Models\User;
use App\Support\LuyenTap\BaiTap;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G3 tuần 1, mục tự kiểm 4: bộ dài có cỡ phiên; bộ chỉ cho người học qua tiếng Việt; chương có bài mà chưa có bộ bài.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao()->taoLuyenTap()->taoG3();
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

/** Người học giao diện tiếng Anh (bật cả hai tiếng). */
function nguoiHocTiengAnh(): User
{
    config(['app.ngon_ngu_giao_dien' => ['vi', 'en']]);

    return User::factory()->create(['ui_locale' => 'en']);
}

it('danh sách: bộ có cỡ phiên, tên và nhóm theo tiếng; bộ chưa đặt cỡ phiên là null', function () {
    $bo = collect($this->getJson('/api/v1/bai-tap')->assertOk()->json('data.sets'))->keyBy('slug');

    expect($bo['bt-dai'])->toMatchArray(['session' => 10, 'count' => 40, 'title' => 'Từ nối: bộ dài', 'group' => 'Nhóm dài', 'lesson' => 'g-B2-61'])
        ->and($bo['bt-LB3']['session'])->toBeNull()
        ->and($bo->has('dich-vi'))->toBeTrue();

    $this->actingAs(nguoiHocTiengAnh());
    $bo = collect($this->getJson('/api/v1/bai-tap')->json('data.sets'))->keyBy('slug');
    expect($bo['bt-dai'])->toMatchArray(['title' => 'Connectors: long set', 'group' => 'Long group'])
        // Chưa có tên tiếng Anh thì dùng tên tiếng Việt
        ->and($bo['bt-LB3']['title'])->toBe('Giống danh từ & mạo từ (der / die / das)');
});

it('danh sách: bài gắn bộ có tên Đức và tên theo tiếng giao diện; tiếng Anh dùng title_en', function () {
    $bai = collect($this->getJson('/api/v1/bai-tap')->json('data.lessons'))->keyBy('slug');
    expect($bai['g-B2-61'])->toMatchArray(['title_de' => 'Konnektoren', 'title_local' => 'Từ nối', 'title' => 'Konnektoren  ·  Từ nối']);

    $this->actingAs(nguoiHocTiengAnh());
    $bai = collect($this->getJson('/api/v1/bai-tap')->json('data.lessons'))->keyBy('slug');
    expect($bai['g-B2-61'])->toMatchArray(['title_de' => 'Konnektoren', 'title_local' => 'Connectors']);
});

it('danh sách: bài chưa có tên tiếng Anh thì title_local là null (app hiện title), không để chuỗi rỗng', function () {
    DB::table('grammar_lessons')->where('id', $this->m->bai['g-B2-61'])->update(['title_en' => '']);
    $this->actingAs(nguoiHocTiengAnh());
    $bai = collect($this->getJson('/api/v1/bai-tap')->json('data.lessons'))->keyBy('slug');
    expect($bai['g-B2-61']['title_local'])->toBeNull()->and($bai['g-B2-61']['title_de'])->toBe('Konnektoren');
});

it('phiên n = cỡ phiên: không lặp câu, câu đang sai trước rồi câu chưa làm', function () {
    $bay = time();
    $cau = fn (int $i) => $this->m->cau["bt-dai:$i"];
    // 3 câu đang sai, 30 câu đã thuộc, 7 câu chưa làm
    foreach (range(1, 40) as $i) {
        if ($i > 33) {
            continue;
        }
        DB::table('user_exercise_stats')->insert([
            'user_id' => $this->user->id, 'exercise_id' => $cau($i), 'correct_count' => $i <= 3 ? 0 : 2, 'wrong_count' => $i <= 3 ? 1 : 0,
            'correct_streak' => $i <= 3 ? 0 : 2, 'last_correct' => $i <= 3 ? 0 : 1, 'last_at' => $bay,
        ]);
    }

    $ds = $this->getJson('/api/v1/bai-tap/phien?bo=bt-dai&n=10')->assertOk()->json('data');
    $ids = array_column($ds, 'id');

    // Máy chủ chọn câu theo thứ tự ưu tiên rồi mới trộn: đủ 3 câu đang sai và 7 câu chưa làm, không câu đã thuộc nào
    expect($ds)->toHaveCount(10)
        ->and(array_unique($ids))->toHaveCount(10)
        ->and($ids)->toEqualCanonicalizing([$cau(1), $cau(2), $cau(3), ...array_map($cau, range(34, 40))]);

    // Chỉ còn 2 câu chưa làm: 3 câu sai, 2 câu chưa làm, rồi 5 câu đã thuộc
    DB::table('user_exercise_stats')->insert(array_map(fn (int $i) => ['user_id' => $this->user->id, 'exercise_id' => $cau($i), 'correct_streak' => 2, 'last_correct' => 1, 'last_at' => $bay], range(36, 40)));
    $ids = array_column($this->getJson('/api/v1/bai-tap/phien?bo=bt-dai&n=10')->json('data'), 'id');
    expect($ids)->toHaveCount(10)->and(array_unique($ids))->toHaveCount(10)
        ->and(array_intersect($ids, [$cau(1), $cau(2), $cau(3), $cau(34), $cau(35)]))->toHaveCount(5);
});

it('bộ chỉ cho người học qua tiếng Việt: ẩn ở danh sách, phiên, Luyện nhanh khi giao diện tiếng Anh; kết quả cũ không bị xoá', function () {
    $cauVi = $this->m->cau['dich-vi:1'];
    $nguoi = nguoiHocTiengAnh();
    DB::table('user_exercise_stats')->insert(['user_id' => $nguoi->id, 'exercise_id' => $cauVi, 'wrong_count' => 1, 'correct_streak' => 0, 'last_correct' => 0, 'last_at' => time()]);

    // Tiếng Việt: thấy bộ, xin phiên được
    expect($this->getJson('/api/v1/bai-tap/phien?bo=dich-vi')->json('data'))->toHaveCount(3);

    $this->actingAs($nguoi);
    expect(collect($this->getJson('/api/v1/bai-tap')->json('data.sets'))->pluck('slug'))->not->toContain('dich-vi')
        ->and($this->getJson('/api/v1/bai-tap/phien?bo=dich-vi')->assertOk()->json('data'))->toBe([])
        ->and(collect($this->getJson('/api/v1/bai-tap/phien?cap=1&n=50')->json('data'))->pluck('set.slug')->unique())->not->toContain('dich-vi')
        ->and(collect($this->getJson('/api/v1/bai-tap/phien?on=1&n=50')->json('data'))->pluck('id'))->not->toContain($cauVi)
        ->and(DB::table('user_exercise_stats')->where('user_id', $nguoi->id)->where('exercise_id', $cauVi)->exists())->toBeTrue();
});

it('empty_chapters: chương có bài chính đang xuất bản mà chưa có bộ bài nào', function () {
    $d = $this->getJson('/api/v1/bai-tap')->json('data');

    // A1-1 có bộ, B2-6 có bộ dài gắn bài g-B2-61; A2-1 có một bài chính chưa có bộ
    expect($d['empty_chapters'])->toBe([['code' => 'A2-1', 'level' => 'A2', 'no' => 1, 'name' => 'Động từ khuyết thiếu', 'lessons' => 1]]);

    // Bài chỉ còn vai trò tra cứu: chương không còn bài cần bộ
    DB::table('grammar_lessons')->where('id', $this->m->bai['g-A2-11'])->update(['role' => 'reference']);
    expect(BaiTap::chuongChuaCoBo())->toBe([]);

    // Bộ duy nhất của B2-6 bị ẩn (nháp): B2-6 thành chương trống, ba bài
    DB::table('exercise_sets')->where('slug', 'bt-dai')->update(['status' => 'draft']);
    expect(array_column(BaiTap::chuongChuaCoBo(), 'lessons', 'code'))->toBe(['B2-6' => 3]);
});
