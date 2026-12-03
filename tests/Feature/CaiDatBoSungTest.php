<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Models\UserSetting;
use Illuminate\Support\Facades\DB;

// G3 tuần 5, mục tự kiểm 2: bốn khoá cài đặt mới (ngày học, giới hạn ôn, tương phản cao, giảm chuyển động) và cấp muốn đạt.

beforeEach(function () {
    $this->seed();
    $this->actingAs($this->u = User::factory()->create());
});

it('mặc định: học mọi ngày, không giới hạn ôn, hai ô trợ năng tắt', function () {
    $this->getJson('/api/v1/toi/cai-dat')->assertOk()
        ->assertJsonPath('data.study_days', [1, 2, 3, 4, 5, 6, 7])->assertJsonPath('data.review_limit', 0)
        ->assertJsonPath('data.high_contrast', false)->assertJsonPath('data.reduced_motion', false);
});

it('lưu và đọc lại: ngày học xếp tăng, giới hạn, trợ năng; gửi khoá nào đổi khoá đó', function () {
    $this->putJson('/api/v1/toi/cai-dat', ['study_days' => [7, 1, 3], 'review_limit' => 100, 'high_contrast' => true])->assertOk()
        ->assertJsonPath('data.study_days', [1, 3, 7])->assertJsonPath('data.review_limit', 100)->assertJsonPath('data.high_contrast', true)
        ->assertJsonPath('data.reduced_motion', false);
    $this->putJson('/api/v1/toi/cai-dat', ['reduced_motion' => true])->assertOk()->assertJsonPath('data.study_days', [1, 3, 7])
        ->assertJsonPath('data.reduced_motion', true);

    expect(UserSetting::cua($this->u))->toMatchArray(['study_days' => [1, 3, 7], 'review_limit' => 100, 'high_contrast' => true, 'reduced_motion' => true]);
});

it('dữ liệu sai thì 422 và không lưu', function (array $vao, string $o) {
    $this->putJson('/api/v1/toi/cai-dat', $vao)->assertStatus(422)->assertJsonValidationErrors($o);
    expect(UserSetting::cua($this->u)['study_days'])->toBe([1, 2, 3, 4, 5, 6, 7])->and(UserSetting::cua($this->u)['review_limit'])->toBe(0);
})->with([
    'ngày rỗng' => [['study_days' => []], 'study_days'],
    'ngày trùng' => [['study_days' => [1, 1]], 'study_days.1'],
    'ngày 0' => [['study_days' => [0, 2]], 'study_days.0'],
    'ngày 8' => [['study_days' => [8]], 'study_days.0'],
    'quá 7 ngày' => [['study_days' => [1, 2, 3, 4, 5, 6, 7, 1]], 'study_days'],
    'giới hạn 75' => [['review_limit' => 75], 'review_limit'],
    'tương phản là chữ' => [['high_contrast' => 'có'], 'high_contrast'],
]);

it('khách xem thử: không ghi vào tài khoản dùng chung', function () {
    $this->actingAs($k = KhachXemThu::khach());
    $this->putJson('/api/v1/toi/cai-dat', ['review_limit' => 50, 'high_contrast' => true])->assertOk();
    expect(DB::table('user_settings')->where('user_id', $k->id)->value('prefs'))->toBeNull();
});

it('cấp muốn đạt: lưu, đọc ở /toi, xoá về null, ngoài khoảng thì 422', function () {
    $this->putJson('/api/v1/toi/ho-so', ['target_level' => 3])->assertOk()->assertJsonPath('data.course.target_level', 3)
        ->assertJsonPath('data.course.level', null);
    $this->getJson('/api/v1/toi')->assertJsonPath('data.course.target_level', 3);
    expect(DB::table('user_courses')->where('user_id', $this->u->id)->value('level_goal'))->toBe(3);

    $this->putJson('/api/v1/toi/ho-so', ['target_level' => 9])->assertStatus(422)->assertJsonValidationErrors('target_level');
    $this->putJson('/api/v1/toi/ho-so', ['target_level' => null])->assertOk()->assertJsonPath('data.course.target_level', null);
});
