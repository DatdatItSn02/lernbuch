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

it('khối khoá học: bài giọng máy có tts và lời thoại; có file thì về dạng file; bài ẩn thì không có clip', function () {
    $k = khoiCuaPhan('S01', 'dialog');
    expect($k['clip'])->toMatchArray(['audio_url' => null, 'tts' => true, 'lines' => [['speaker' => 'Ana', 'text' => 'Hallo!']]])
        ->and(khoiCuaPhan('S05', 'script')['clip']['lines'])->toBe([['speaker' => 'Frau', 'text' => 'Maier.']]);

    $id = coFileNghe('K01.S01.B02');
    DB::table('listening_clips')->where('id', $id)->update(['kind' => 'file']);
    $k = khoiCuaPhan('S01', 'dialog');
    expect($k['clip']['id'])->toBe($id)->and($k['clip']['audio_url'])->toEndWith('lernweb/K01.S01.B02.wav')->and($k['clip'])->not->toHaveKeys(['tts', 'lines']);

    // Bài bị ẩn thì thôi; bài file chưa có file thì thôi
    DB::table('listening_clips')->where('id', $id)->update(['status' => 'archived']);
    expect(khoiCuaPhan('S01', 'dialog'))->not->toHaveKey('clip');
    DB::table('listening_clips')->where('code', 'K01.S05.B02')->update(['kind' => 'file']);
    expect(khoiCuaPhan('S05', 'script'))->not->toHaveKey('clip');
});

it('bộ câu hỏi nghe: set.audio của bài giọng máy có tts và lời thoại; có file thì có url', function () {
    $slug = DB::table('exercise_sets')->whereNotNull('clip_id')->value('slug');
    $set = $this->getJson("/api/v1/bai-tap/tai/{$slug}")->assertOk()->json('data.0.set');
    $idNghe = (int) DB::table('listening_clips')->where('code', 'K01.S05.B02')->value('id');
    expect($set['audio'])->toBe(['clip_id' => $idNghe, 'url' => null, 'tts' => true, 'lines' => [['speaker' => 'Frau', 'text' => 'Maier.']]]);

    $id = coFileNghe('K01.S05.B02');
    DB::table('listening_clips')->where('id', $id)->update(['kind' => 'file']);
    $set = $this->getJson("/api/v1/bai-tap/tai/{$slug}")->assertOk()->json('data.0.set');
    expect($set['audio']['clip_id'])->toBe($id)->and($set['audio']['url'])->toEndWith('lernweb/K01.S05.B02.wav')
        ->and($set['audio'])->not->toHaveKey('tts')->and($set['script'])->not->toBeNull();
});

it('bài giọng máy: kind tts, timed, mốc ảo từng câu; câu có người nói, bản dịch; có ở thư viện; bài cũ không có hai khoá này', function () {
    DB::table('course_blocks')->where('code', 'K01.S01.B02')->update(['body' => "| Wer | Deutsch | English |\n|---|---|---|\n| Ana | Hallo! | Hi! |\n| Ben | Tschüss. | Bye. |"]);
    nhapGoiLw(['--ghi' => true], goi: 'nghe');
    $id = (int) DB::table('listening_clips')->where('code', 'K01.S01.B02')->value('id');
    $cu = taoBaiNghe();

    $ct = $this->getJson("/api/v1/nghe/{$id}")->assertOk()->json('data');
    expect($ct)->toMatchArray(['kind' => 'tts', 'timed' => true, 'audio_url' => null, 'video_id' => null, 'title' => 'K01A · Guten Tag! · Dialog'])
        ->and($ct['segments'][0])->toMatchArray(['text' => 'Hallo!', 'speaker' => 'Ana', 'translation' => 'Hi!', 'start_ms' => 0, 'end_ms' => 9999])
        ->and($ct['segments'][1])->toMatchArray(['start_ms' => 10000, 'end_ms' => 19999])
        ->and($this->getJson("/api/v1/nghe/{$cu}")->json('data.segments.0'))->not->toHaveKeys(['speaker', 'translation'])
        ->and(DB::table('listening_segments')->where('clip_id', $id)->whereNotNull('start_ms')->count())->toBe(0);

    $ds = collect($this->getJson('/api/v1/nghe')->assertOk()->json('data.library'));
    expect($ds->pluck('id')->all())->toContain($id)
        ->and($ds->firstWhere('id', $id))->toMatchArray(['kind' => 'tts', 'timed' => true]);
});
