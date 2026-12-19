<?php

use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

// Lộ trình học đợt 3b (docs/viec-lo-trinh-hoc-dot-3b.md mục 4): GET khoa-hoc/{ma}/{phan}/the, thẻ từ vựng của bài.
// Mẫu tests/fixtures/lernweb: gói tu-vung có từ của bài K01A, K01B; gói khoa-hoc gắn chủ đề lw-k01a vào phần K01.S01.

function nhapGoiThe(string $goi): void
{
    test()->artisan('app:nhap-lernweb', ['goi' => $goi, 'nguon' => base_path('tests/fixtures/lernweb'), '--ghi' => true])->assertExitCode(0)->run();
}

/** @return list<int> id thẻ chung của chủ đề gắn với phần, theo thứ tự trong chủ đề */
function theCuaPhan(string $ma): array
{
    $chuDe = DB::table('course_sections')->where('code', $ma)->value('topic_id');

    return DB::table('cards')->where('topic_id', $chuDe)->whereNull('owner_user_id')->where('status', 'published')->whereNull('deleted_at')
        ->orderByRaw('level IS NULL')->orderBy('level_min')->orderBy('id')->pluck('id')->map(fn ($v) => (int) $v)->all();
}

beforeEach(function () {
    $this->seed();
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

it('thẻ của bài: đủ, đúng thứ tự, có box 0, nghĩa, ví dụ; chấm một thẻ thì box tăng, có hạn ôn', function () {
    nhapGoiThe('tu-vung');
    nhapGoiThe('khoa-hoc');
    $ids = theCuaPhan('K01.S01');
    expect($ids)->not->toBeEmpty();

    $the = $this->getJson('/api/v1/khoa-hoc/K01/S01/the')->assertOk()->json('data.cards');
    expect(array_column($the, 'id'))->toBe($ids)
        ->and($the[0])->toHaveKeys(['id', 'front', 'meanings', 'box', 'example'])
        ->and(array_unique(array_column($the, 'box')))->toBe([0]);

    $this->postJson('/api/v1/hoc/luot-cham', ['reviews' => [luot($ids[0], 2, CarbonImmutable::now())]])->assertOk();
    $sau = collect($this->getJson('/api/v1/khoa-hoc/K01/S01/the')->assertOk()->json('data.cards'))->keyBy('id');
    expect($sau[$ids[0]]['box'])->toBeGreaterThan(0)->and($sau[$ids[0]]['due_at'])->not->toBeNull()
        ->and(DB::table('card_progress')->where('user_id', $this->user->id)->where('card_id', $ids[0])->exists())->toBeTrue();
});

it('thẻ riêng của người khác cùng chủ đề không lọt vào', function () {
    nhapGoiThe('tu-vung');
    nhapGoiThe('khoa-hoc');
    $ids = theCuaPhan('K01.S01');
    $dong = (array) DB::table('cards')->where('id', $ids[0])->first();
    unset($dong['id']);
    $khac = User::factory()->create();
    $rieng = (int) DB::table('cards')->insertGetId([...$dong, 'owner_user_id' => $khac->id, 'front' => 'Privatwort', 'card_key' => $dong['card_key'].'-rieng']);

    expect(array_column($this->getJson('/api/v1/khoa-hoc/K01/S01/the')->assertOk()->json('data.cards'), 'id'))->not->toContain($rieng)->toBe($ids);
});

it('phần không có chủ đề, chưa nhập từ vựng: rỗng; phần lạ 404; chưa đăng nhập 401', function () {
    nhapGoiThe('khoa-hoc');
    auth()->logout();
    $this->app['auth']->forgetGuards();
    $this->getJson('/api/v1/khoa-hoc/K01/S01/the')->assertUnauthorized();

    $this->actingAs($this->user);
    $this->getJson('/api/v1/khoa-hoc/K01/S00/the')->assertOk()->assertJsonPath('data.cards', []);
    $this->getJson('/api/v1/khoa-hoc/K01/S01/the')->assertOk()->assertJsonPath('data.cards', []);
    $this->getJson('/api/v1/khoa-hoc/K01/S09/the')->assertNotFound();
    $this->getJson('/api/v1/khoa-hoc/K99/S01/the')->assertNotFound();
});

it('chương khoá với gói Free: 403', function () {
    nhapGoiThe('tu-vung');
    nhapGoiThe('khoa-hoc');
    DB::table('course_chapters')->where('code', 'K03')->update(['level' => 2]);
    $this->actingAs(nguoiFree());
    $this->getJson('/api/v1/khoa-hoc/K03/S01/the')->assertForbidden();
});
