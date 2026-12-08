<?php

use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

// Cổng G5 (docs/viec-cong-g5.md 1.6): đường của G5 với dữ liệu cỡ thật: 54 module đã xuất bản, mỗi module 8 mục; một người
// đã học 2.000 thẻ, đọc 50 bài, chép chính tả 50 bài nghe; thư viện 200 bài nghe, 100 bài đọc, 30 đề luyện. Mục tiêu: p95
// dưới 200 ms. Chạy cùng nhóm hiệu năng: php artisan test --group=hieu-nang

const G5_SO_MODULE = 54;

const G5_SO_BAI_NGHE = 200;

const G5_SO_BAI_DOC = 100;

const G5_SO_DE = 30;

const G5_SO_THE_DA_HOC = 2_000;

/** @return array{user: int, module: int} */
function dungDuLieuG5(): array
{
    $bay = time();
    $user = User::factory()->create();

    // 54 chủ đề nhỏ, mỗi chủ đề 40 thẻ; người học đã học 2.000 thẻ đầu
    $chuDe = [];
    for ($i = 1; $i <= G5_SO_MODULE; $i++) {
        $chuDe[] = (int) DB::table('topics')->insertGetId([
            'lang' => 'de', 'depth' => 3, 'collection' => 'vocab', 'code' => "g5-{$i}", 'slug' => "g5-chu-de-{$i}", 'name_vi' => "Chủ đề G5 {$i}",
            'sort' => $i, 'status' => 'published', 'created_at' => $bay, 'updated_at' => $bay,
        ]);
    }

    $the = [];
    foreach ($chuDe as $k => $t) {
        for ($j = 1; $j <= 40; $j++) {
            $the[] = ['lang' => 'de', 'collection' => 'vocab', 'card_key' => "g5-{$k}-{$j}", 'topic_id' => $t, 'front' => "das Wort{$k}x{$j}",
                'level' => 1, 'status' => 'published', 'published_at' => $bay, 'created_at' => $bay, 'updated_at' => $bay];
        }
    }
    foreach (array_chunk($the, 1000) as $lo) {
        DB::table('cards')->insert($lo);
    }

    $tienDo = DB::table('cards')->where('card_key', 'like', 'g5-%')->orderBy('id')->limit(G5_SO_THE_DA_HOC)->pluck('id')
        ->map(fn ($id) => ['user_id' => $user->id, 'card_id' => (int) $id, 'box' => 3, 'due_at' => $bay + 86400, 'reps' => 4, 'first_seen_at' => $bay - 86400 * 20, 'last_seen_at' => $bay - 86400])
        ->all();
    foreach (array_chunk($tienDo, 1000) as $lo) {
        DB::table('card_progress')->insert($lo);
    }

    // Thư viện: 200 bài nghe (50 đã chép xong), 100 bài đọc có câu hỏi (50 đã đọc), 20 đề viết, 20 đề nói, 30 đề luyện
    $nghe = [];
    for ($i = 1; $i <= G5_SO_BAI_NGHE; $i++) {
        $nghe[] = taoBaiNghe(['title' => "Bài nghe {$i}", 'video_id' => substr(str_pad((string) $i, 11, 'x'), 0, 11), 'sort' => $i]);
    }
    foreach (array_slice($nghe, 0, 50) as $clip) {
        DB::table('listening_progress')->insert(DB::table('listening_segments')->where('clip_id', $clip)->pluck('id')
            ->map(fn ($s) => ['user_id' => $user->id, 'segment_id' => (int) $s, 'clip_id' => $clip, 'attempts' => 1, 'passed' => 1, 'score' => 100, 'updated_at' => $bay])->all());
    }

    $doc = [];
    for ($i = 1; $i <= G5_SO_BAI_DOC; $i++) {
        $doc[] = $bai = taoBaiDoc(['title' => "Text {$i}", 'level' => 1 + $i % 3, 'sort' => $i]);
        taoCauHoiDoc($bai);
    }
    DB::table('reading_progress')->insert(array_map(fn ($b) => ['user_id' => $user->id, 'text_id' => $b, 'read_at' => $bay, 'quiz_correct' => 1, 'quiz_total' => 1, 'quiz_at' => $bay, 'updated_at' => $bay], array_slice($doc, 0, 50)));

    $viet = array_map(fn ($i) => taoDeViet(['title' => "Đề viết {$i}", 'sort' => $i]), range(1, 20));
    $noi = array_map(fn ($i) => taoDeNoi(['title' => "Đề nói {$i}", 'sort' => $i]), range(1, 20));
    $de = array_map(fn ($i) => taoDeLuyen([['read', $doc[$i - 1], 25], ['listen', $nghe[$i - 1], 25]], ['title' => "Übungstest {$i}", 'sort' => $i]), range(1, G5_SO_DE));

    // 54 module đã xuất bản, đủ năm nhánh, mỗi module 8 mục
    $module = 0;
    for ($i = 0; $i < G5_SO_MODULE; $i++) {
        $module = taoModule([
            ['topic', $chuDe[$i]], ['read', $doc[$i]], ['listen', $nghe[$i]], ['read', $doc[$i + G5_SO_MODULE % 40]],
            ['listen', $nghe[$i + 100]], ['write', $viet[$i % 20]], ['speak', $noi[$i % 20]], ['exam', $de[$i % G5_SO_DE]],
        ], ['level' => 1 + $i % 3, 'tracks' => ['general', 'daily', 'work', 'academic', 'exam']]);
    }

    return ['user' => $user->id, 'module' => $module];
}

it('cổng G5: dữ liệu cỡ thật: lộ trình, Hôm nay, Nghe, Đọc, Đề luyện p95 dưới 200 ms', function () {
    $this->seed();
    $this->travelTo(CarbonImmutable::parse('2026-12-09 09:00:00', 'Asia/Ho_Chi_Minh'));
    config(['app.api_moi_phut' => 100_000]);

    $d = dungDuLieuG5();
    $this->actingAs(User::query()->findOrFail($d['user']));
    $ketQua = [
        'GET lo-trinh' => doThoiGian(fn () => $this->getJson('/api/v1/lo-trinh')->assertOk()),
        'GET lo-trinh/{id}' => doThoiGian(fn () => $this->getJson("/api/v1/lo-trinh/{$d['module']}")->assertOk()),
        'GET hom-nay' => doThoiGian(fn () => $this->getJson('/api/v1/hom-nay')->assertOk()->assertJsonPath('data.path.percent', fn ($p) => is_int($p))),
        'GET nghe' => doThoiGian(fn () => $this->getJson('/api/v1/nghe')->assertOk()),
        'GET doc' => doThoiGian(fn () => $this->getJson('/api/v1/doc')->assertOk()),
        'GET de-luyen' => doThoiGian(fn () => $this->getJson('/api/v1/de-luyen')->assertOk()),
    ];

    $bang = collect($ketQua)->map(fn (array $t, string $api) => sprintf('  %s p50 %6.1f ms   p95 %6.1f ms   max %6.1f ms', mb_str_pad($api, 30), $t['p50'], $t['p95'], $t['max']))->implode("\n");
    fwrite(STDERR, "\nHiệu năng G5 (".G5_SO_MODULE.' module, '.G5_SO_BAI_NGHE.' bài nghe, '.G5_SO_BAI_DOC.' bài đọc, '.G5_SO_DE.' đề, '.G5_SO_THE_DA_HOC." thẻ đã học):\n{$bang}\n");

    expect(DB::table('path_items')->count())->toBe(G5_SO_MODULE * 8);

    foreach ($ketQua as $api => $t) {
        expect($t['p95'])->toBeLessThan(200.0, "{$api}: p95 {$t['p95']} ms");
    }
})->group('hieu-nang');
