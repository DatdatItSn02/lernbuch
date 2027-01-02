<?php

use App\Models\User;
use Illuminate\Support\Facades\DB;

// Đức–Anh đợt 4 (docs/viec-de-en-dot-4.md mục 4): gói doc của app:nhap-lernweb trên mẫu tự viết tests/fixtures/lernweb/lesen
// (a1-01: 9 câu đủ 6 dạng + 2 câu từ; b2-01 "B1–B2": tfn, order 8 mục, open).

beforeEach(fn () => $this->seed());

/**
 * Chạy gói doc trên thư mục mẫu (hay thư mục đã chép), trả báo cáo JSON.
 *
 * @param  array<string, mixed>  $them
 * @return array<string, mixed>
 */
function nhapDocLw(array $them = [], int $maThoat = 0, ?string $nguon = null): array
{
    $json = tempnam(sys_get_temp_dir(), 'lwd');
    test()->artisan('app:nhap-lernweb', ['goi' => 'doc', 'nguon' => $nguon ?? base_path('tests/fixtures/lernweb'), '--json' => $json, ...$them])
        ->assertExitCode($maThoat)->run();

    return json_decode((string) file_get_contents($json), true) ?? [];
}

/** Chép mẫu ra thư mục tạm, sửa mảng bài bằng $sua; trả thư mục. */
function chepMauDoc(?callable $sua = null, ?string $nguyenVan = null): string
{
    $ds = json_decode((string) file_get_contents(base_path('tests/fixtures/lernweb/lesen/lesen.json')), true);
    $dich = sys_get_temp_dir().'/lwd-'.uniqid();
    mkdir($dich, 0777, true);
    file_put_contents("{$dich}/lesen.json", $nguyenVan ?? json_encode($sua !== null ? $sua($ds) : $ds, JSON_UNESCAPED_UNICODE));

    return $dich;
}

it('chạy thử: đếm bài, cấp, câu theo dạng, mục từ; không ghi dòng nào', function () {
    $bc = nhapDocLw();

    expect($bc['loi'])->toBe([])->and($bc['da_ghi'])->toBeFalse()
        ->and($bc['so'])->toMatchArray([
            'bai' => 2, 'cap A1' => 1, 'cap B1' => 1, 'cau tfn' => 4, 'cau choice' => 3, 'cau gap' => 2, 'cau order' => 2, 'cau match' => 1,
            'cau open' => 2, 'cau_tu_vung' => 2, 'muc_tu' => 10, 'muc_tu_co_dinh_nghia' => 1,
        ])
        ->and(DB::table('reading_texts')->count())->toBe(0)
        ->and(DB::table('content_sources')->where('code', 'lernweb-lesen')->exists())->toBeFalse();
});

it('ghi: bài xuất bản có mục tiêu, bảng từ, nguồn mặc định; người học mở được và nộp đúng hết thì đủ điểm', function () {
    $bc = nhapDocLw(['--ghi' => true]);
    expect($bc['da_ghi'])->toBeTrue()->and($bc['ghi']['bai_doc']['tao'])->toBe(2)->and($bc['ghi']['cau_hoi_doc']['tao'])->toBe(14);

    $b = DB::table('reading_texts')->where('code', 'lesen-a1-01')->first();
    expect($b)->toMatchObject(['level' => 1, 'status' => 'published', 'minutes' => 30, 'kind' => 'story'])
        ->and($b->published_at)->not->toBeNull()
        ->and((int) $b->source_id)->toBe((int) DB::table('content_sources')->where('code', 'lernweb-lesen')->value('id'))
        ->and(DB::table('reading_texts')->where('code', 'lesen-b2-01')->value('level'))->toBe(3)
        ->and(DB::table('reading_questions')->where('text_id', $b->id)->whereNull('reviewed_at')->count())->toBe(0);

    $this->actingAs(User::factory()->create());
    $d = $this->getJson("/api/v1/doc/{$b->id}")->assertOk()->json('data');
    expect($d['objective'])->toContain('lake')->and($d['glossary'])->toHaveCount(8)
        ->and(collect($d['questions'])->pluck('type')->filter()->unique()->sort()->values()->all())->toBe(['gap', 'match', 'open', 'order', 'tfn']);

    $q = DB::table('reading_questions')->where('text_id', $b->id)->where('type', '!=', 'open')->get();
    $tl = $q->map(fn ($c) => match ($c->type) {
        'order' => ['question_id' => (int) $c->id, 'order' => json_decode($c->items, true)],
        'match' => ['question_id' => (int) $c->id, 'pairs' => array_column(json_decode($c->extra, true)['pairs'], 1)],
        default => ['question_id' => (int) $c->id, 'choice' => (string) $c->answer],
    })->values()->all();
    $this->postJson("/api/v1/doc/{$b->id}/tra-loi", ['answers' => $tl])->assertOk()->assertJsonPath('data.correct', 10)->assertJsonPath('data.total', 10);
});

it('chạy lại: không tạo, không sửa; sửa một câu thì đúng một dòng sửa; bỏ một câu thì chỉ báo, không xoá', function () {
    nhapDocLw(['--ghi' => true]);
    $bc = nhapDocLw(['--ghi' => true]);

    foreach ($bc['ghi'] as $muc => $g) {
        expect([$muc, $g['tao'], $g['sua']])->toBe([$muc, 0, 0]);
    }

    $thu = chepMauDoc(function (array $ds) {
        $ds[0]['exercises'][3]['q'] = 'Wen sieht Mia am See?';
        array_pop($ds[0]['vocab']);

        return $ds;
    });
    $bc = nhapDocLw(['--ghi' => true], nguon: $thu);

    expect($bc['ghi']['cau_hoi_doc'])->toBe(['tao' => 0, 'sua' => 1, 'giu' => 12])
        ->and(DB::table('reading_questions')->where('code', 'a1-01.v02')->whereNull('deleted_at')->exists())->toBeTrue()
        ->and(collect($bc['canh_bao'])->contains('1 câu hỏi đọc trong database không còn trong file (giữ nguyên, không xoá).'))->toBeTrue();
});

it('--ban-nhap ghi nháp; bài đã xuất bản không bị kéo về nháp; nguồn forbidden thì ghi nháp và cảnh báo', function () {
    nhapDocLw(['--ghi' => true, '--ban-nhap' => true]);
    expect(DB::table('reading_texts')->where('status', 'published')->count())->toBe(0)
        ->and(DB::table('reading_questions')->whereNotNull('reviewed_at')->count())->toBe(0);

    nhapDocLw(['--ghi' => true]);
    nhapDocLw(['--ghi' => true, '--ban-nhap' => true]);
    expect(DB::table('reading_texts')->where('status', 'draft')->count())->toBe(0);

    DB::table('reading_texts')->delete();
    DB::table('reading_questions')->delete();
    DB::table('content_sources')->where('code', 'lernweb-lesen')->update(['commercial_use' => 'forbidden']);
    $bc = nhapDocLw(['--ghi' => true]);
    expect(DB::table('reading_texts')->where('status', 'published')->count())->toBe(0)
        ->and(implode("\n", $bc['canh_bao']))->toContain('ghi nháp');
});

it('lỗi: không có file thì mã 2; JSON hỏng mã 2; một câu sai thì mã 1, không ghi gì', function () {
    $trong = sys_get_temp_dir().'/lwd-trong-'.uniqid();
    mkdir($trong);
    nhapDocLw(['--ghi' => true], 2, $trong);
    nhapDocLw(['--ghi' => true], 2, chepMauDoc(nguyenVan: '{"x": '));

    $bc = nhapDocLw(['--ghi' => true], 1, chepMauDoc(function (array $ds) {
        $ds[1]['exercises'][0]['ev'] = 'Nicht im Text.';

        return $ds;
    }));

    expect(implode("\n", $bc['loi']))->toContain('b2-01.r01')
        ->and(DB::table('reading_texts')->count())->toBe(0);
});
