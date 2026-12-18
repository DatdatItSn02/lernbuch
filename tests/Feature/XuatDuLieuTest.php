<?php

use App\Models\User;
use App\Support\TaiKhoan\XuatDuLieu;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G3 tuần 8, mục tự kiểm 5: tải dữ liệu của tôi (một file JSON).

beforeEach(function () {
    $this->seed();
});

/** @return array<string, mixed> */
function taiVe(User $u): array
{
    $tra = test()->actingAs($u)->get('/api/v1/toi/du-lieu')->assertOk();
    expect($tra->headers->get('Content-Disposition'))->toContain('attachment; filename=lernbuch-du-lieu-'.now()->format('Ymd').'.json')
        ->and($tra->headers->get('Content-Type'))->toContain('application/json');

    $d = json_decode($tra->streamedContent(), true, 512, JSON_THROW_ON_ERROR);
    expect($d)->toBeArray();

    return $d;
}

it('đủ khoá, đúng dạng, không lộ mật khẩu, mã 2FA, IP, endpoint push, user_id; ghi data_requests', function () {
    $u = User::factory()->create(['email' => 'xuat@example.com', 'name' => 'Người Xuất']);
    $u->forceFill(['two_factor_secret' => 'bi-mat-2fa', 'remember_token' => 'nho-toi-123'])->save();
    dienDuLieuHoc($u, 'a');
    DB::table('user_speaking_progress')->insert(['user_id' => $u->id, 'kind' => 'part', 'item_id' => 3, 'attempts' => 0, 'done_at' => 1000, 'updated_at' => 1000]);

    $d = taiVe($u);
    $chu = json_encode($d, JSON_UNESCAPED_UNICODE);

    expect($d['format'])->toBe('lernbuch-export-1')
        ->and($d['user'])->toMatchArray(['public_id' => $u->public_id, 'email' => 'xuat@example.com', 'name' => 'Người Xuất'])
        ->and($d['user'])->not->toHaveKeys(['id', 'password'])
        ->and(array_keys($d))->toContain(...array_keys(XuatDuLieu::BANG), ...['ai_conversations', 'support_tickets', 'decks', 'social_accounts', 'push_devices'])
        ->and($d['card_progress'][0])->toMatchArray(['card_id' => 900000 + $u->id, 'box' => 2])->not->toHaveKey('user_id')
        ->and($d['user_speaking_progress'][0])->toMatchArray(['kind' => 'part', 'item_id' => 3, 'done_at' => 1000])->not->toHaveKey('user_id')
        ->and($d['user_card_notes'][0]['note'])->toBe('ghi chú a')
        ->and($d['login_events'][0])->toMatchArray(['event' => 'login', 'user_agent' => 'Trình duyệt a'])->not->toHaveKey('ip')
        ->and($d['user_devices'][0])->not->toHaveKey('last_ip')
        ->and($d['consents'][0])->not->toHaveKey('ip')
        ->and($d['ai_conversations'][0]['messages'][0]['content'])->toBe('Hallo a')
        ->and($d['support_tickets'][0]['messages'][0]['body'])->toBe('Nội dung a')
        ->and($d['decks'][0]['card_ids'])->toBe([900000 + $u->id])
        ->and($d['push_devices'])->toBe(1)
        ->and($chu)->not->toContain('bi-mat-2fa')->not->toContain('nho-toi-123')->not->toContain('fcm.googleapis.com')
        ->not->toContain('"user_id"')->not->toContain('$2y$');

    expect(DB::table('data_requests')->where('user_id', $u->id)->first(['kind', 'status']))->toEqual((object) ['kind' => 'export', 'status' => 'done']);
});

it('không lộ dữ liệu của người khác', function () {
    $a = User::factory()->create();
    $b = User::factory()->create();
    dienDuLieuHoc($a, 'cua-a');
    dienDuLieuHoc($b, 'cua-b');

    $chu = json_encode(taiVe($a), JSON_UNESCAPED_UNICODE);
    expect($chu)->toContain('cua-a')->not->toContain('cua-b')->not->toContain($b->email);
});

it('người chưa có dữ liệu gì vẫn ra JSON hợp lệ, các bảng là mảng rỗng', function () {
    $d = taiVe(User::factory()->create());
    expect($d['review_logs'])->toBe([])->and($d['ai_conversations'])->toBe([])->and($d['decks'])->toBe([])->and($d['push_devices'])->toBe(0);
});

it('đọc theo lô: nhiều hơn một lô vẫn đủ dòng, không trùng', function () {
    $u = User::factory()->create();
    $bay = now()->getTimestamp();
    DB::table('review_logs')->insert(array_map(fn (int $i) => ['user_id' => $u->id, 'card_id' => $i, 'mode' => 'flashcard', 'rating' => 2, 'box_before' => 0, 'box_after' => 1, 'reviewed_at' => $bay + $i], range(1, XuatDuLieu::LO + 5)));

    $d = taiVe($u);
    expect($d['review_logs'])->toHaveCount(XuatDuLieu::LO + 5)
        ->and(collect($d['review_logs'])->pluck('card_id')->unique()->count())->toBe(XuatDuLieu::LO + 5);
});

it('khách xem thử 403; lần thứ 4 trong một giờ 429', function () {
    config(['app.xem_thu' => true]);
    $this->getJson('/api/v1/toi/du-lieu')->assertForbidden()->assertJsonPath('code', 'khach_khong_gui');

    config(['app.xem_thu' => false]);
    $u = User::factory()->create();
    for ($i = 0; $i < 3; $i++) {
        $this->actingAs($u)->get('/api/v1/toi/du-lieu')->assertOk();
    }
    $this->actingAs($u)->getJson('/api/v1/toi/du-lieu')->assertStatus(429);
});

it('G5 tuần 1: có own_cards (thẻ tự viết chưa xoá, kèm nghĩa và câu ví dụ) và bộ thẻ kèm mã thẻ', function () {
    (new NoiDungThuSeeder)->tao();
    $this->actingAs($u = User::factory()->create());
    $bo = taoBo($this, 'Bộ xuất');
    $the = (int) $this->postJson("/api/v1/bo-cua-toi/{$bo}/the-rieng", ['front' => 'Brezel', 'article' => 'die', 'meaning' => 'bánh xoắn', 'example' => 'Die Brezel ist gut.'])->json('data.id');
    $xoa = (int) $this->postJson("/api/v1/bo-cua-toi/{$bo}/the-rieng", ['front' => 'Semmel', 'meaning' => 'bánh mì'])->json('data.id');
    $this->deleteJson("/api/v1/bo-cua-toi/{$bo}/the/{$xoa}")->assertOk();

    $d = taiVe($u);
    expect($d['own_cards'])->toHaveCount(1)
        ->and($d['own_cards'][0])->toMatchArray(['id' => $the, 'front' => 'die Brezel', 'article' => 'die', 'meanings' => ['vi' => 'bánh xoắn']])
        ->and($d['own_cards'][0]['example']['sentence'])->toBe('Die Brezel ist gut.')
        ->and($d['decks'][0])->toMatchArray(['name' => 'Bộ xuất', 'card_ids' => [$the]]);
});

it('G5 tuần 1: hạn mức tải dữ liệu (3 lần/giờ) đếm riêng, không bị các lần ghi bộ thẻ ăn mất', function () {
    $this->actingAs($u = User::factory()->create());
    $bo = taoBo($this, 'Bộ hạn mức');
    foreach (range(1, 4) as $i) {
        $this->putJson("/api/v1/bo-cua-toi/{$bo}", ['name' => "Bộ {$i}"])->assertOk();
    }
    foreach (range(1, 3) as $i) {
        $this->get('/api/v1/toi/du-lieu')->assertOk();
    }
    $this->get('/api/v1/toi/du-lieu')->assertStatus(429);
    // Hết lượt tải dữ liệu vẫn sửa bộ được
    $this->putJson("/api/v1/bo-cua-toi/{$bo}", ['name' => 'Bộ cuối'])->assertOk();
});

it('G5 tuần 3: có listening_links (đường dẫn riêng chưa xoá, kèm lời thoại) và listening_progress (đếm theo bài, có cả bài thư viện)', function () {
    $thuVien = taoBaiNghe();
    $this->actingAs($u = User::factory()->create());
    $this->postJson('/api/v1/nghe', ['url' => 'https://youtu.be/dQw4w9WgXcQ', 'title' => 'Mein Video', 'transcript' => LOI_THOAI_MAU])->assertCreated();
    $xoa = (int) $this->postJson('/api/v1/nghe', ['url' => 'https://youtu.be/dQw4w9WgXcQ', 'title' => 'Weg', 'transcript' => 'Hallo.'])->assertCreated()->json('data.id');
    $this->deleteJson("/api/v1/nghe/{$xoa}")->assertNoContent();
    $cau = DB::table('listening_segments')->where('clip_id', $thuVien)->orderBy('sort')->pluck('id');
    $this->postJson("/api/v1/nghe/{$thuVien}/ket-qua", ['results' => [
        ['segment_id' => $cau[0], 'passed' => true, 'score' => 100], ['segment_id' => $cau[1], 'passed' => false, 'score' => 40],
    ]])->assertOk();
    $khac = User::factory()->create();
    $this->actingAs($khac)->postJson('/api/v1/nghe', ['url' => 'https://youtu.be/dQw4w9WgXcQ', 'title' => 'Fremd', 'transcript' => 'Hallo.'])->assertCreated();

    $d = taiVe($u);
    expect($d['listening_links'])->toHaveCount(1)
        ->and($d['listening_links'][0])->toMatchArray(['title' => 'Mein Video', 'video_id' => 'dQw4w9WgXcQ', 'transcript' => LOI_THOAI_MAU])
        ->and($d['listening_progress'])->toBe([['clip_id' => $thuVien, 'title' => 'Im Café', 'tried' => 2, 'passed' => 1]]);
});

it('G5 tuần 5: có reading_progress (tên bài khi bài còn xem được)', function () {
    $bai = taoBaiDoc(['title' => 'Im Supermarkt']);
    $an = taoBaiDoc(['title' => 'Ẩn', 'status' => 'archived']);
    $u = User::factory()->create();
    DB::table('reading_progress')->insert([
        ['user_id' => $u->id, 'text_id' => $bai, 'read_at' => 100, 'quiz_correct' => 2, 'quiz_total' => 3, 'quiz_at' => 200],
        ['user_id' => $u->id, 'text_id' => $an, 'read_at' => 50, 'quiz_correct' => null, 'quiz_total' => null, 'quiz_at' => null],
        ['user_id' => User::factory()->create()->id, 'text_id' => $bai, 'read_at' => 1, 'quiz_correct' => null, 'quiz_total' => null, 'quiz_at' => null],
    ]);

    expect(taiVe($u)['reading_progress'])->toBe([
        ['text_id' => $bai, 'title' => 'Im Supermarkt', 'read_at' => 100, 'quiz_correct' => 2, 'quiz_total' => 3, 'quiz_at' => 200],
        ['text_id' => $an, 'title' => null, 'read_at' => 50, 'quiz_correct' => null, 'quiz_total' => null, 'quiz_at' => null],
    ]);
});

it('G5 tuần 6: writing_submissions có task_id, attempt, score, content của bài viết theo đề', function () {
    $u = User::factory()->create();
    $de = taoDeViet();
    DB::table('writing_submissions')->insert([
        'user_id' => $u->id, 'kind' => 'exam_writing', 'content' => 'Liebe Lena', 'task_id' => $de, 'attempt' => 2,
        'score' => 16, 'score_max' => 20, 'word_count' => 2, 'result' => '{}', 'created_at' => 100,
    ]);

    $dong = collect(taiVe($u)['writing_submissions'])->firstWhere('kind', 'exam_writing');
    expect($dong)->toMatchArray(['task_id' => $de, 'attempt' => 2, 'score' => 16, 'score_max' => 20, 'content' => 'Liebe Lena']);
});

it('G5 tuần 7: có speaking_attempts (lời chép, điểm), không có user_id', function () {
    $u = User::factory()->create();
    $de = taoDeNoi();
    DB::table('speaking_attempts')->insert(['user_id' => $u->id, 'task_id' => $de, 'attempt' => 1, 'provider' => 'azure', 'status' => 'ok',
        'transcript' => 'Ich heiße Anna.', 'overall_score' => 78, 'created_at' => 100]);

    $dong = taiVe($u)['speaking_attempts'][0];
    expect($dong)->toMatchArray(['task_id' => $de, 'attempt' => 1, 'transcript' => 'Ich heiße Anna.', 'overall_score' => 78])->not->toHaveKey('user_id');
});
