<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Testing\TestResponse;

// Mục tự kiểm 15: báo lỗi ở 5 loại nội dung, gắn đúng mục; mục không xem được thì 404; tối đa 10 mỗi ngày; khách không gửi.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao()->taoLuyenTap();
    $this->user = User::factory()->create(['timezone' => 'Asia/Ho_Chi_Minh']);
    $this->actingAs($this->user);
});

function baoLoi(string $loai, int $ma, array $doi = []): TestResponse
{
    return test()->postJson('/api/v1/bao-loi', $doi + ['target_type' => $loai, 'target_id' => $ma, 'reason' => 'typo', 'message' => 'Sai một chữ.']);
}

it('gửi được ở cả 5 loại, gắn đúng mục, trạng thái đang mở', function () {
    $muc = [
        'card' => theMau('das Brötchen'),
        'card_example' => viDuMau('das Brötchen'),
        'exercise' => $this->m->cau['lb3:4'],
        'grammar_lesson' => $this->m->bai['g-A1-22'],
        'verb' => (int) DB::table('verbs')->where('infinitive', 'backen')->value('id'),
    ];

    foreach ($muc as $loai => $ma) {
        $id = baoLoi($loai, $ma)->assertCreated()->json('data.id');
        expect(DB::table('content_reports')->where('id', $id)->first(['user_id', 'created_by', 'target_type', 'target_id', 'reason', 'message', 'status']))
            ->toEqual((object) ['user_id' => $this->user->id, 'created_by' => $this->user->id, 'target_type' => $loai, 'target_id' => $ma, 'reason' => 'typo', 'message' => 'Sai một chữ.', 'status' => 'open']);
    }
});

it('lý do Khác cần mô tả; lý do khác thì mô tả không bắt buộc', function () {
    baoLoi('card', theMau('das Brötchen'), ['reason' => 'other', 'message' => null])->assertUnprocessable()->assertJsonValidationErrors('message');
    baoLoi('card', theMau('das Brötchen'), ['reason' => 'audio', 'message' => null])->assertCreated();
});

it('mục không có, thẻ riêng của người khác, câu bài tập nháp, bài nháp: 404', function () {
    $m = new NoiDungThuSeeder;
    $m->chuDe = $this->m->chuDe;
    $m->the = $this->m->the;
    $m->themThe('t-banh.v', 'der Hefezopf', 'noun', 'die Hefezöpfe', 2, 2, 2, ['vi' => 'bánh mì bện'], [], 'der', chu: User::factory()->create()->id);

    baoLoi('card', 999999)->assertNotFound();
    baoLoi('card', theMau('der Hefezopf'))->assertNotFound();
    baoLoi('card_example', 999999)->assertNotFound();
    baoLoi('exercise', $this->m->cau['lb3:nhap'])->assertNotFound();
    baoLoi('grammar_lesson', $this->m->bai['g-A1-99'])->assertNotFound();
    baoLoi('verb', 999999)->assertNotFound();

    expect(DB::table('content_reports')->count())->toBe(0);
});

it('loại lạ, lý do lạ, mô tả 1.001 ký tự, mã không phải số: 422', function (array $doi) {
    baoLoi('card', theMau('das Brötchen'), $doi)->assertUnprocessable();
})->with([
    'loại lạ' => [['target_type' => 'image']],
    'lý do lạ' => [['reason' => 'boring']],
    'dài quá' => [['message' => str_repeat('a', 1001)]],
    'mã chữ' => [['target_id' => 'abc']],
]);

it('lượt thứ 11 trong ngày bị chặn; sang ngày mới theo múi giờ người học thì gửi lại được', function () {
    $this->travelTo(lucHoc('2026-12-01 23:00'));

    for ($i = 0; $i < 10; $i++) {
        baoLoi('card', theMau('das Brötchen'))->assertCreated();
    }

    baoLoi('card', theMau('das Brötchen'))->assertStatus(429)->assertJsonPath('code', 'bao_loi_het_luot');

    $this->travelTo(lucHoc('2026-12-02 00:05'));
    baoLoi('card', theMau('das Brötchen'))->assertCreated();
});

it('khách xem thử không gửi được', function () {
    $this->actingAs(KhachXemThu::khach());

    baoLoi('card', theMau('das Brötchen'))->assertForbidden()->assertJsonPath('code', 'khach_khong_gui');
});

it('bài ngữ pháp trả thêm id để app báo lỗi', function () {
    $this->getJson('/api/v1/ngu-phap/g-A1-22')->assertOk()->assertJsonPath('data.id', $this->m->bai['g-A1-22']);
});
