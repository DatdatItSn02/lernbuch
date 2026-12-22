<?php

use App\Http\Middleware\KhachXemThu;
use App\Support\PhatAm\BoChamGia;
use App\Support\PhatAm\CaiDatPhatAm;
use App\Support\PhatAm\KetQuaCham;
use Illuminate\Support\Facades\DB;

// Đức–Anh đợt 6 (docs/viec-de-en-dot-6.md mục 3.2): câu đọc theo: nhóm, tiến độ, chấm qua đường phát âm (Azure giả và trình
// duyệt), luật hơn một nửa số từ, khoá theo gói. Dữ liệu tự viết.

beforeEach(function () {
    $this->seed();
    batAi();
    $this->u = nguoiHocAi();
    $this->actingAs($this->u);
    $this->c1 = cauDocTheo(['code' => 'T-A1-1', 'text' => 'Ich trinke heute Tee.', 'sort' => 0]);
    $this->c2 = cauDocTheo(['code' => 'T-A1-2', 'text' => 'Wir essen Brot.', 'sort' => 1]);
    cauDocTheo(['code' => 'T-A1-3', 'text' => 'Nháp', 'status' => 'draft']);
    cauDocTheo(['code' => 'T-B1-1', 'text' => 'Ich arbeite im Büro.', 'level' => 3, 'group_key' => 'b1-work', 'topic' => 'Work']);
});

/** Một câu đọc theo đã xuất bản (nhóm a1-food). */
function cauDocTheo(array $doi = []): int
{
    $bay = time();

    return (int) DB::table('speaking_sentences')->insertGetId([
        'code' => 'X', 'lang' => 'de', 'level' => 1, 'group_key' => 'a1-food', 'topic' => 'Food', 'grammar' => 'Präsens', 'text' => 'Ich esse.',
        'meaning_en' => 'Meaning', 'status' => 'published', 'access_tier' => 2, 'sort' => 0, 'created_at' => $bay, 'updated_at' => $bay, ...$doi,
    ]);
}

it('danh sách nhóm theo cấp; một nhóm xếp theo sort, không có câu nháp; nhóm lạ 404, mã sai mẫu 404', function () {
    $this->getJson('/api/v1/noi/doc-theo')->assertOk()
        ->assertJsonPath('data.groups', [
            ['key' => 'a1-food', 'level' => 'A1', 'topic' => 'Food', 'total' => 2, 'passed' => 0],
            ['key' => 'b1-work', 'level' => 'B1', 'topic' => 'Work', 'total' => 1, 'passed' => 0],
        ])->assertJsonPath('data.total', 3);

    $this->getJson('/api/v1/noi/doc-theo/a1-food')->assertOk()->assertJsonPath('data.topic', 'Food')
        ->assertJsonPath('data.sentences.0', ['id' => $this->c1, 'text' => 'Ich trinke heute Tee.', 'en' => 'Meaning', 'grammar' => 'Präsens',
            'passed' => false, 'best' => null, 'audio_url' => null])
        ->assertJsonCount(2, 'data.sentences');
    $this->getJson('/api/v1/noi/doc-theo/a1-nothing')->assertNotFound();
    $this->getJson('/api/v1/noi/doc-theo/A1_Food')->assertNotFound();
    $this->getJson('/api/v1/noi')->assertJsonPath('extra', ['sentences' => true, 'sets' => false]);
});

it('Azure giả: mọi từ đúng thì đạt, lần đầu first; lần hai không đổi done_at; tiến độ hiện ở danh sách', function () {
    $r = $this->postJson('/api/v1/ai/phat-am', ['sentence_id' => $this->c1, 'audio' => wav64()])->assertOk()
        ->assertJsonPath('data.pass', ['matched' => 4, 'total' => 4, 'passed' => true, 'first' => true]);
    expect(chamGia()->daNhan[0]['cauMau'])->toBe('Ich trinke heute Tee.')
        ->and(DB::table('pronunciation_attempts')->value('sentence_id'))->toBe($this->c1);
    $luc = DB::table('user_speaking_progress')->value('done_at');

    $this->travel(5)->minutes();
    $this->postJson('/api/v1/ai/phat-am', ['sentence_id' => $this->c1, 'audio' => wav64()])->assertJsonPath('data.pass.first', false);
    expect(DB::table('user_speaking_progress')->first(['attempts', 'best', 'done_at']))->toEqual((object) ['attempts' => 2, 'best' => 100, 'done_at' => $luc]);
    $this->getJson('/api/v1/noi/doc-theo')->assertJsonPath('data.groups.0.passed', 1)->assertJsonPath('data.passed', 1);
    $this->getJson('/api/v1/noi/doc-theo/a1-food')->assertJsonPath('data.sentences.0.passed', true)->assertJsonPath('data.sentences.0.best', 100);
});

it('Azure: đúng một nửa chưa đạt; im lặng không tính lượt tiến độ', function () {
    chamGia()->kich([new KetQuaCham(KetQuaCham::OK, null, 60, 60, 60, 50, [
        ['word' => 'Ich', 'score' => 90, 'error' => 'none'], ['word' => 'trinke', 'score' => 90, 'error' => 'none'],
        ['word' => 'heute', 'score' => 20, 'error' => 'mispronounced'], ['word' => 'Tee', 'score' => 0, 'error' => 'omitted'],
        ['word' => 'ja', 'score' => 0, 'error' => 'inserted'],
    ])]);
    $this->postJson('/api/v1/ai/phat-am', ['sentence_id' => $this->c1, 'audio' => wav64()])->assertJsonPath('data.pass', ['matched' => 2, 'total' => 4, 'passed' => false, 'first' => false]);
    expect(DB::table('user_speaking_progress')->first(['attempts', 'best', 'done_at']))->toEqual((object) ['attempts' => 1, 'best' => 50, 'done_at' => null]);

    $this->postJson('/api/v1/ai/phat-am', ['sentence_id' => $this->c1, 'audio' => wav64(2.0, 0)])->assertOk()->assertJsonPath('data.pass.passed', false);
    expect(DB::table('user_speaking_progress')->value('attempts'))->toBe(1);
});

it('trình duyệt: so theo thứ tự, hơn một nửa mới đạt; rỗng không tính', function () {
    CaiDatPhatAm::luu(['provider' => 'browser'], null);
    $this->postJson('/api/v1/ai/phat-am/du-phong', ['sentence_id' => $this->c1, 'heard' => 'heute Tee'])->assertOk()
        ->assertJsonPath('data.pass', ['matched' => 2, 'total' => 4, 'passed' => false, 'first' => false]);
    $this->postJson('/api/v1/ai/phat-am/du-phong', ['sentence_id' => $this->c1, 'heard' => 'trinke heute Tee'])->assertOk()
        ->assertJsonPath('data.pass.passed', true)->assertJsonPath('data.pass.first', true);
    $this->postJson('/api/v1/ai/phat-am/du-phong', ['sentence_id' => $this->c2, 'heard' => ''])->assertOk()->assertJsonPath('data.status', 'empty')
        ->assertJsonPath('data.pass.passed', false);
    expect(DB::table('user_speaking_progress')->where('item_id', $this->c2)->exists())->toBeFalse()
        ->and(DB::table('pronunciation_attempts')->whereNotNull('sentence_id')->count())->toBe(3);
});

it('lỗi: câu nháp 404, hai mục cùng lúc 422, sai chế độ 409, thẻ không có pass', function () {
    $nhap = DB::table('speaking_sentences')->where('status', 'draft')->value('id');
    $this->postJson('/api/v1/ai/phat-am', ['sentence_id' => $nhap, 'audio' => wav64()])->assertNotFound();
    $this->postJson('/api/v1/ai/phat-am', ['sentence_id' => $this->c1, 'card_id' => 1, 'audio' => wav64()])->assertUnprocessable();
    $this->postJson('/api/v1/ai/phat-am', ['audio' => wav64()])->assertUnprocessable();
    $this->postJson('/api/v1/ai/phat-am/du-phong', ['sentence_id' => $this->c1, 'heard' => 'x'])->assertStatus(409);
    expect(chamGia()->daNhan)->toBe([])->and(BoChamGia::CHU_NGAN)->not->toBe('');
});

it('tự đánh dấu câu đã đạt: ghi, bỏ dấu, không đổi phần trăm máy chấm; sai dạng 422, câu nháp 404, nhóm khoá 403, khách không ghi', function () {
    $duong = "/api/v1/noi/doc-theo/cau/{$this->c1}/dat";
    $this->putJson($duong, ['passed' => true])->assertOk()->assertExactJson(['data' => ['passed' => true]]);
    $luc = DB::table('user_speaking_progress')->value('done_at');
    $this->travel(5)->minutes();
    $this->putJson($duong, ['passed' => true])->assertOk();
    expect(DB::table('user_speaking_progress')->first(['attempts', 'best', 'done_at']))->toEqual((object) ['attempts' => 0, 'best' => null, 'done_at' => $luc]);
    $this->getJson('/api/v1/noi/doc-theo/a1-food')->assertJsonPath('data.sentences.0.passed', true);
    $this->putJson($duong, ['passed' => false])->assertOk();
    $this->getJson('/api/v1/noi/doc-theo')->assertJsonPath('data.passed', 0);

    $this->putJson($duong, [])->assertUnprocessable()->assertJsonValidationErrors('passed');
    $nhap = DB::table('speaking_sentences')->where('status', 'draft')->value('id');
    $this->putJson("/api/v1/noi/doc-theo/cau/{$nhap}/dat", ['passed' => true])->assertNotFound();

    datGoiMo(false);
    $this->actingAs(nguoiHocAi());
    $b1 = DB::table('speaking_sentences')->where('group_key', 'b1-work')->value('id');
    $this->putJson("/api/v1/noi/doc-theo/cau/{$b1}/dat", ['passed' => true])->assertForbidden()->assertJsonPath('code', 'can_goi');

    $truoc = DB::table('user_speaking_progress')->count();
    $this->actingAs(KhachXemThu::khach());
    $this->putJson($duong, ['passed' => true])->assertOk();
    expect(DB::table('user_speaking_progress')->count())->toBe($truoc);
});

it('gói Free: nhóm cấp B1 khoá (locked, 403 khi mở và khi chấm), A1 mở; khách xem được nhưng không ghi tiến độ', function () {
    datGoiMo(false);
    $free = nguoiHocAi();
    $this->actingAs($free);
    $ds = collect($this->getJson('/api/v1/noi/doc-theo')->json('data.groups'))->keyBy('key');
    expect($ds['a1-food'])->not->toHaveKey('locked')->and($ds['b1-work']['locked'])->toBeTrue();
    $this->getJson('/api/v1/noi/doc-theo/b1-work')->assertForbidden()->assertJson(['code' => 'can_goi', 'kind' => 'speak']);
    $b1 = DB::table('speaking_sentences')->where('group_key', 'b1-work')->value('id');
    $this->postJson('/api/v1/ai/phat-am', ['sentence_id' => $b1, 'audio' => wav64()])->assertForbidden()->assertJsonPath('code', 'can_goi');

    $this->actingAs(KhachXemThu::khach());
    $this->getJson('/api/v1/noi/doc-theo')->assertOk()->assertJsonPath('data.passed', 0);
});
