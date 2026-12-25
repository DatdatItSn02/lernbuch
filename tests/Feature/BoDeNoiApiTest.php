<?php

use App\Http\Middleware\KhachXemThu;
use Illuminate\Support\Facades\DB;

// Đức–Anh đợt 6 (docs/viec-de-en-dot-6.md mục 3.4): bộ đề nói tự luyện: danh sách, một bộ (khối đề, khối mẫu, đề nói dài
// cùng bộ), đánh dấu đã luyện, khoá theo gói. Dữ liệu từ mẫu tests/fixtures/lernweb/sprechen.

beforeEach(function () {
    $this->seed();
    $this->artisan('app:nhap-lernweb', ['goi' => 'noi', 'nguon' => base_path('tests/fixtures/lernweb'), '--ghi' => true])->assertExitCode(0)->run();
    $this->u = nguoiHocAi();
    $this->actingAs($this->u);
});

it('danh sách theo cấp; lối vào ở GET /noi', function () {
    $this->getJson('/api/v1/noi/bo-de')->assertOk()->assertJsonPath('data', [
        ['code' => 'lw-sp-goe-a1-01', 'title' => 'Alltag', 'certificate' => 'Goethe-Zertifikat A1', 'level' => 'A1', 'parts' => 3, 'done' => 0],
        ['code' => 'lw-sp-goe-b1-01', 'title' => 'Arbeit', 'certificate' => 'Goethe-Zertifikat B1', 'level' => 'B1', 'parts' => 3, 'done' => 0],
    ]);
    $this->getJson('/api/v1/noi')->assertJsonPath('extra', ['sentences' => true, 'sets' => true]);
});

it('một bộ: thời gian, phần theo thứ tự, khối đề và mẫu, đề nói dài cùng bộ; mã lạ 404', function () {
    $r = $this->getJson('/api/v1/noi/bo-de/lw-sp-goe-a1-01')->assertOk();
    expect($r->json('data.time'))->toBe(['prep' => 0, 'exam' => 15, 'mode' => 'group'])
        ->and(array_column($r->json('data.parts'), 'type'))->toBe(['self_introduction', 'information_exchange', 'request_response'])
        ->and($r->json('data.parts.0.blocks'))->toEqual([['k' => 'list', 'l' => 'cards', 'i' => ['Name', 'Alter', 'Land']],
            ['k' => 'list', 'l' => 'follow_up', 'i' => ['Wie ist Ihre Telefonnummer?', 'Was ist Ihr Hobby?']]])
        ->and(array_column($r->json('data.parts.1.sample'), 'l'))->toBe(['dialogue', 'dialogue', 'extra', 'note'])
        ->and($r->json('data.parts.1.sample.0.turns.1'))->toBe(['s' => 'B', 't' => 'Ja, sehr gern.'])
        ->and($r->json('data.tasks'))->toHaveCount(1)->and($r->json('data.tasks.0.title'))->toBe('Mein Morgen');
    $this->getJson('/api/v1/noi/bo-de/lw-sp-nope-01')->assertNotFound();
    $this->getJson('/api/v1/noi/bo-de/LW_SP')->assertNotFound();
});

it('đánh dấu: done hiện ở bộ và danh sách; bỏ dấu; đánh hai lần giữ lúc cũ; phần lạ 404; thiếu done 422', function () {
    $this->putJson('/api/v1/noi/bo-de/lw-sp-goe-b1-01/phan/1/xong', ['done' => true])->assertOk()->assertJsonPath('data.done', true);
    $luc = DB::table('user_speaking_progress')->value('done_at');
    $this->travel(5)->minutes();
    $this->putJson('/api/v1/noi/bo-de/lw-sp-goe-b1-01/phan/1/xong', ['done' => true])->assertOk();
    expect(DB::table('user_speaking_progress')->value('done_at'))->toBe($luc);

    $this->getJson('/api/v1/noi/bo-de/lw-sp-goe-b1-01')->assertJsonPath('data.parts.0.done', true)->assertJsonPath('data.parts.1.done', false);
    $this->getJson('/api/v1/noi/bo-de')->assertJsonPath('data.1.done', 1);

    $this->putJson('/api/v1/noi/bo-de/lw-sp-goe-b1-01/phan/1/xong', ['done' => false])->assertOk()->assertJsonPath('data.done', false);
    expect(DB::table('user_speaking_progress')->count())->toBe(0);
    $this->putJson('/api/v1/noi/bo-de/lw-sp-goe-b1-01/phan/7/xong', ['done' => true])->assertNotFound();
    $this->putJson('/api/v1/noi/bo-de/lw-sp-goe-b1-01/phan/1/xong', [])->assertUnprocessable();
});

it('gói Free: bộ B1 khoá (locked, 403 khi mở và đánh dấu), A1 mở; khách không đánh dấu được', function () {
    datGoiMo(false);
    $this->actingAs(nguoiFree());
    $ds = collect($this->getJson('/api/v1/noi/bo-de')->json('data'))->keyBy('code');
    expect($ds['lw-sp-goe-a1-01'])->not->toHaveKey('locked')->and($ds['lw-sp-goe-b1-01']['locked'])->toBeTrue();
    $this->getJson('/api/v1/noi/bo-de/lw-sp-goe-b1-01')->assertForbidden()->assertJson(['code' => 'can_goi', 'kind' => 'speak']);
    $this->putJson('/api/v1/noi/bo-de/lw-sp-goe-b1-01/phan/1/xong', ['done' => true])->assertForbidden();
    $this->getJson('/api/v1/noi/bo-de/lw-sp-goe-a1-01')->assertOk();

    $this->actingAs(KhachXemThu::khach());
    $this->putJson('/api/v1/noi/bo-de/lw-sp-goe-a1-01/phan/1/xong', ['done' => true])->assertForbidden();
    expect(DB::table('user_speaking_progress')->count())->toBe(0);
});
