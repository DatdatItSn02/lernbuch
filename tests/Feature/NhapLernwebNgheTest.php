<?php

use App\Models\User;
use Illuminate\Support\Facades\DB;

// Đức–Anh đợt 7a (docs/viec-de-en-dot-7a.md mục 4): gói nghe dựng bài nghe từ khối dialog, script của khoá học đã nhập (mẫu K01:
// một Dialog một lượt, một Hörtext một lượt nối với khối Hören). Dùng nhapGoiLw của NhapLernwebKhoaHocTest.

beforeEach(fn () => $this->seed());

function baiNgheLw(string $ma): ?stdClass
{
    return DB::table('listening_clips')->where('code', $ma)->first();
}

/** @return list<array<string, mixed>> */
function cauNgheLw(string $ma): array
{
    return DB::table('listening_segments')->where('clip_id', baiNgheLw($ma)?->id)->orderBy('sort')
        ->get(['sort', 'text', 'speaker', 'translation', 'start_ms'])->map(fn ($c) => (array) $c)->all();
}

it('chưa nhập khoá học: mã 2, không ghi gì', function () {
    test()->artisan('app:nhap-lernweb', ['goi' => 'nghe', 'nguon' => base_path('tests/fixtures/lernweb'), '--ghi' => true])
        ->expectsOutputToContain('chạy gói khoa-hoc trước')->assertExitCode(2);

    expect(DB::table('listening_clips')->whereNotNull('code')->count())->toBe(0);
});

it('chạy thử: đếm bài, lượt, câu, người nói, nối; không ghi dòng nào', function () {
    nhapGoiLw(['--ghi' => true]);
    $bc = nhapGoiLw(goi: 'nghe');

    expect($bc['loi'])->toBe([])->and($bc['da_ghi'])->toBeFalse()
        ->and($bc['so'])->toMatchArray(['bai_nghe' => 2, 'bai_nghe dialog' => 1, 'bai_nghe script' => 1, 'luot_loi' => 2, 'luot_tach' => 0,
            'cau_nghe' => 2, 'nguoi_noi' => 2, 'bo_noi_bai_nghe' => 1, 'khoi_noi_bai_nghe' => 2])
        ->and(DB::table('listening_clips')->whereNotNull('code')->count())->toBe(0);
});

it('ghi: hai bài giọng máy (tts) xuất bản, đúng tên, cấp, nguồn, câu; khối và bộ câu hỏi nghe nối bài; chạy lại không đổi', function () {
    nhapGoiLw(['--ghi' => true]);
    $bc = nhapGoiLw(['--ghi' => true], goi: 'nghe');

    expect($bc['da_ghi'])->toBeTrue()->and($bc['loi'])->toBe([])
        ->and($bc['ghi']['bai_nghe'])->toBe(['tao' => 2, 'sua' => 0, 'giu' => 0])
        ->and($bc['ghi']['cau_nghe'])->toBe(['tao' => 2, 'sua' => 0, 'giu' => 0]);

    $ch = DB::table('course_chapters')->where('code', 'K01')->first();
    $hoi = baiNgheLw('K01.S01.B02');
    $nghe = baiNgheLw('K01.S05.B02');
    expect($hoi)->toMatchObject(['title' => 'K01A · Guten Tag! · Dialog', 'level' => 1, 'kind' => 'tts', 'lang' => 'de', 'status' => 'published',
        'owner_user_id' => null, 'audio_path' => null, 'segment_count' => 1, 'timed' => 0, 'access_tier' => $ch->access_tier])
        ->and($hoi->published_at)->not->toBeNull()
        ->and($hoi->source_id)->toBe(DB::table('content_sources')->where('code', 'lernweb-kurs')->value('id'))
        ->and($nghe->title)->toBe('K01 · Hallo! · Hörtext')
        ->and([$hoi->sort, $nghe->sort])->toBe([101, 102])
        ->and(cauNgheLw('K01.S01.B02'))->toBe([['sort' => 1, 'text' => 'Hallo!', 'speaker' => 'Ana', 'translation' => 'Hi!', 'start_ms' => null]])
        ->and(cauNgheLw('K01.S05.B02'))->toBe([['sort' => 1, 'text' => 'Maier.', 'speaker' => 'Frau', 'translation' => null, 'start_ms' => null]]);

    $khoi = DB::table('course_blocks')->where('chapter_id', $ch->id)->get()->keyBy('code');
    expect($khoi['K01.S01.B02']->clip_id)->toBe($hoi->id)
        ->and($khoi['K01.S05.B02']->clip_id)->toBe($nghe->id)
        ->and(DB::table('exercise_sets')->where('id', $khoi['K01.S05.B01']->exercise_set_id)->value('clip_id'))->toBe($nghe->id)
        ->and(DB::table('course_blocks')->whereNotNull('clip_id')->count())->toBe(2)
        ->and(DB::table('audit_logs')->where('action', 'noi_dung.nhap_lernweb')->get()->contains(fn ($l) => str_contains((string) $l->changes, '"nghe"')))->toBeTrue();

    $lai = nhapGoiLw(['--ghi' => true], goi: 'nghe');
    expect($lai['ghi']['bai_nghe'])->toBe(['tao' => 0, 'sua' => 0, 'giu' => 2])
        ->and($lai['ghi']['cau_nghe'])->toBe(['tao' => 0, 'sua' => 0, 'giu' => 2])
        ->and($lai['ghi']['noi_khoi'])->toBe(['tao' => 0, 'sua' => 0, 'giu' => 2])
        ->and($lai['ghi']['noi_bo'])->toBe(['tao' => 0, 'sua' => 0, 'giu' => 1]);
});

it('thân đổi: đồng bộ câu (thêm, tách câu dài, bỏ lời dẫn), xoá câu thừa cùng tiến độ của nó', function () {
    nhapGoiLw(['--ghi' => true]);
    nhapGoiLw(['--ghi' => true], goi: 'nghe');
    $dai = trim(str_repeat('Wir treffen uns morgen um acht Uhr vor dem alten Bahnhof im Zentrum der Stadt. ', 6));
    DB::table('course_blocks')->where('code', 'K01.S01.B02')->update(['body' => "| Wer | Deutsch | English |\n|---|---|---|\n| Ana | Hallo! | Hi! |\n| Ben | *(lacht)* Hi Ana. | |\n| Ana | {$dai} | Long. |"]);
    nhapGoiLw(['--ghi' => true], goi: 'nghe');

    $c = cauNgheLw('K01.S01.B02');
    expect(count($c))->toBe(4)
        ->and($c[1])->toMatchArray(['text' => 'Hi Ana.', 'speaker' => 'Ben', 'translation' => null])
        ->and($c[2]['translation'])->toBe('Long.')->and($c[3]['translation'])->toBeNull()
        ->and(max(array_map(fn ($x) => mb_strlen($x['text']), $c)))->toBeLessThanOrEqual(400)
        ->and(baiNgheLw('K01.S01.B02')->segment_count)->toBe(4);

    // Rút ngắn: câu thừa và tiến độ của nó bị xoá
    $bai = baiNgheLw('K01.S01.B02');
    $thua = DB::table('listening_segments')->where('clip_id', $bai->id)->where('sort', 4)->value('id');
    $u = User::factory()->create()->id;
    DB::table('listening_progress')->insert(['user_id' => $u, 'segment_id' => $thua, 'clip_id' => $bai->id, 'attempts' => 1, 'passed' => 1, 'score' => 100]);
    DB::table('course_blocks')->where('code', 'K01.S01.B02')->update(['body' => "| Wer | Deutsch |\n|---|---|\n| Ana | Hallo! |"]);
    nhapGoiLw(['--ghi' => true], goi: 'nghe');

    expect(cauNgheLw('K01.S01.B02'))->toBe([['sort' => 1, 'text' => 'Hallo!', 'speaker' => 'Ana', 'translation' => null, 'start_ms' => null]])
        ->and(DB::table('listening_progress')->where('segment_id', $thua)->exists())->toBeFalse()
        ->and(baiNgheLw('K01.S01.B02')->segment_count)->toBe(1);
});

it('bài đã có file mà thân đổi: giữ nguyên câu, cảnh báo, mã 0; bài đã xuất bản giữ xuất bản', function () {
    nhapGoiLw(['--ghi' => true]);
    nhapGoiLw(['--ghi' => true], goi: 'nghe');
    DB::table('listening_clips')->where('code', 'K01.S05.B02')->update(['audio_path' => 'lernweb/K01.S05.B02.wav', 'status' => 'published', 'published_at' => 5]);
    DB::table('course_blocks')->where('code', 'K01.S05.B02')->update(['body' => "| Wer | Deutsch |\n|---|---|\n| Frau | Meier. |"]);
    $bc = nhapGoiLw(['--ghi' => true], goi: 'nghe');

    expect(collect($bc['canh_bao'])->contains('K01.S05.B02: lời thoại đổi sau khi đã có âm thanh, giữ nguyên.'))->toBeTrue()
        ->and(cauNgheLw('K01.S05.B02')[0]['text'])->toBe('Maier.')
        ->and(baiNgheLw('K01.S05.B02'))->toMatchObject(['status' => 'published', 'published_at' => 5, 'kind' => 'file']);

    // Chạy lại: bài có file giữ kiểu file, không đổi gì
    expect(nhapGoiLw(['--ghi' => true], goi: 'nghe')['ghi']['bai_nghe'])->toBe(['tao' => 0, 'sua' => 0, 'giu' => 2]);
});

it('Đức–Anh đợt 7b: --ban-nhap giữ nháp; nguồn không cho xuất bản thì nháp và cảnh báo', function () {
    nhapGoiLw(['--ghi' => true]);
    nhapGoiLw(['--ghi' => true, '--ban-nhap' => true], goi: 'nghe');
    expect(baiNgheLw('K01.S01.B02'))->toMatchObject(['kind' => 'tts', 'status' => 'draft']);

    DB::table('listening_clips')->whereNotNull('code')->delete();
    DB::table('content_sources')->where('code', 'lernweb-kurs')->update(['commercial_use' => 'forbidden']);
    $bc = nhapGoiLw(['--ghi' => true], goi: 'nghe');
    expect(baiNgheLw('K01.S01.B02')?->status)->toBe('draft')
        ->and(collect($bc['canh_bao'])->contains(fn ($c) => str_contains($c, 'ghi nháp, không xuất bản')))->toBeTrue();
});

it('khối thân hỏng: lỗi, mã 1, khối khác vẫn ghi', function () {
    nhapGoiLw(['--ghi' => true]);
    DB::table('course_blocks')->where('code', 'K01.S01.B02')->update(['body' => 'Kein Tisch.']);
    $bc = nhapGoiLw(['--ghi' => true], 1, goi: 'nghe');

    expect($bc['loi'])->toBe(['K01.S01.B02: không có lượt lời nào.'])
        ->and(baiNgheLw('K01.S01.B02'))->toBeNull()
        ->and(baiNgheLw('K01.S05.B02')?->status)->toBe('published');
});
