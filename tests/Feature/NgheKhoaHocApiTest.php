<?php

use App\Models\User;
use Illuminate\Support\Facades\DB;

// Đức–Anh đợt 7a (docs/viec-de-en-dot-7a.md mục 6): API trả âm thanh của bài nghe nhập từ khoá học: khối khoá học (clip), bộ câu
// hỏi nghe (set.audio), câu có người nói và bản dịch. Bài còn nháp hay chưa có file thì không trả gì thêm.

beforeEach(function () {
    $this->seed();
    nhapGoiLw(['--ghi' => true]);
    nhapGoiLw(['--ghi' => true], goi: 'nghe');
    $this->actingAs(User::factory()->create());
});

function coFileNghe(string $ma): int
{
    DB::table('listening_clips')->where('code', $ma)->update(['audio_path' => "lernweb/{$ma}.wav", 'status' => 'published', 'published_at' => time(), 'timed' => 1]);

    return (int) DB::table('listening_clips')->where('code', $ma)->value('id');
}

/** @return array<string, mixed> */
function khoiCuaPhan(string $phan, string $kind): array
{
    return collect(test()->getJson("/api/v1/khoa-hoc/K01/{$phan}")->assertOk()->json('data.blocks'))->firstWhere('kind', $kind);
}

it('khối khoá học: bài nháp không có clip; có file và xuất bản thì có id, audio_url', function () {
    expect(khoiCuaPhan('S01', 'dialog'))->not->toHaveKey('clip')
        ->and(khoiCuaPhan('S05', 'script'))->not->toHaveKey('clip');

    $id = coFileNghe('K01.S01.B02');
    $k = khoiCuaPhan('S01', 'dialog');
    expect($k['clip']['id'])->toBe($id)->and($k['clip']['audio_url'])->toEndWith('lernweb/K01.S01.B02.wav')
        ->and(khoiCuaPhan('S05', 'script'))->not->toHaveKey('clip');

    // Bài bị ẩn thì thôi
    DB::table('listening_clips')->where('id', $id)->update(['status' => 'archived']);
    expect(khoiCuaPhan('S01', 'dialog'))->not->toHaveKey('clip');
});

it('bộ câu hỏi nghe: set.audio khi bài nghe của bộ có file; chưa có thì không có khoá audio', function () {
    $slug = DB::table('exercise_sets')->whereNotNull('clip_id')->value('slug');
    expect($slug)->not->toBeNull()
        ->and($this->getJson("/api/v1/bai-tap/tai/{$slug}")->assertOk()->json('data.0.set'))->not->toHaveKey('audio');

    $id = coFileNghe('K01.S05.B02');
    $set = $this->getJson("/api/v1/bai-tap/tai/{$slug}")->assertOk()->json('data.0.set');
    expect($set['audio']['clip_id'])->toBe($id)->and($set['audio']['url'])->toEndWith('lernweb/K01.S05.B02.wav')
        ->and($set['script'])->not->toBeNull();
});

it('câu bài nghe nhập có người nói, bản dịch; bài cũ không có hai khoá này', function () {
    $id = coFileNghe('K01.S01.B02');
    $cu = taoBaiNghe();

    expect($this->getJson("/api/v1/nghe/{$id}")->assertOk()->json('data.segments.0'))->toMatchArray(['text' => 'Hallo!', 'speaker' => 'Ana', 'translation' => 'Hi!'])
        ->and($this->getJson("/api/v1/nghe/{$id}")->json('data.title'))->toBe('K01A · Guten Tag! · Dialog')
        ->and($this->getJson("/api/v1/nghe/{$cu}")->json('data.segments.0'))->not->toHaveKeys(['speaker', 'translation']);

    $ds = $this->getJson('/api/v1/nghe')->assertOk()->json('data.library');
    expect(collect($ds)->pluck('id')->all())->toContain($id)->not->toContain((int) DB::table('listening_clips')->where('code', 'K01.S05.B02')->value('id'));
});
