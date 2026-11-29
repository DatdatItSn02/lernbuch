<?php

use App\Models\AiPrompt;
use App\Models\User;
use App\Support\Ai\BoNhoAi;
use App\Support\Ai\CaiDatAi;
use App\Support\Ai\HanMucAi;
use App\Support\Ai\TranAi;
use App\Support\Ai\TrangThaiAi;
use Carbon\CarbonImmutable;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// Mục tự kiểm 20 và 21 của G2. Chạy riêng như HieuNangHocTest (nhóm hieu-nang): php artisan test --group=hieu-nang
// 20: nhật ký AI 100.000 dòng; năm chặng đầu của một lượt hỏi (gọi thẳng các lớp, mức 50 ms là của riêng năm chặng)
//     và một lượt trả từ cache qua API (mức 200 ms là của cả lượt).
// 21: 10.000 lượt AI và 3.000 mục cache làm database tăng bao nhiêu.

const SO_DONG_NHAT_KY_AI = 100_000;

it('nhật ký AI 100.000 dòng: chặng 1 đến 5 p95 dưới 50 ms, trả từ cache p95 dưới 200 ms', function () {
    $this->seed();
    (new NoiDungThuSeeder)->tao();
    $this->travelTo(CarbonImmutable::parse('2026-11-27 09:00:00', 'Asia/Ho_Chi_Minh'));
    config(['app.api_moi_phut' => 100_000]);
    batAi();
    $nguoi = nguoiHocAi();

    $bay = now()->getTimestamp();
    $dauNgay = CarbonImmutable::now(TranAi::MUI_GIO_NGAY)->startOfDay()->getTimestamp();
    $trangThai = fn (int $i): string => match (true) {
        $i % 20 === 0 => 'error', $i % 20 === 1 => 'quota', $i % 20 === 2 => 'blocked', default => 'ok',
    };
    $lo = [];
    for ($i = 0; $i < SO_DONG_NHAT_KY_AI; $i++) {
        // 3.000 dòng hôm nay (giờ Thái Bình Dương), 20 trong phút vừa rồi, 30 của chính người đo; còn lại rải 60 ngày
        $luc = match (true) {
            $i < 20 => $bay - 30,
            $i < 3_000 => $dauNgay + $i % max(1, $bay - $dauNgay),
            default => $bay - 86_400 - ($i * 51_840) % (60 * 86_400),
        };
        $lo[] = [
            'user_id' => $i < 30 ? $nguoi->id : 1000 + $i % 400, 'kind' => 'word', 'provider' => 'fake', 'status' => $trangThai($i),
            'cache_hit' => $i % 10 < 3 ? 1 : 0, 'cost_micro_usd' => 40, 'created_at' => $luc,
        ];

        if (count($lo) === 2_000) {
            DB::table('ai_requests')->insert($lo);
            $lo = [];
        }
    }
    expect(DB::table('ai_requests')->count())->toBe(SO_DONG_NHAT_KY_AI);

    $ketQua = [];
    $ketQua['AI chặng 1–5'] = doThoiGian(function () use ($nguoi) {
        $cd = CaiDatAi::tatCa();
        TrangThaiAi::kiem($nguoi, $cd);
        $hm = HanMucAi::trangThai($nguoi, $cd);
        expect(HanMucAi::conLuot($hm))->toBeTrue();
        $prompt = AiPrompt::dangDung('word');
        expect($prompt)->not->toBeNull();
        expect(BoNhoAi::lay(BoNhoAi::khoa('word', (int) $prompt?->version, (string) $cd['default_model'], ['word' => 'das Wort-không-có', 'meaning' => 'không có'])))->toBeNull();
        expect(TranAi::chamTran($cd))->toBeFalse();
        TranAi::giuCho($cd)?->release();
    }, 40);

    $the = theMau('das Brötchen');
    $this->actingAs($nguoi);
    giaiThich($the)->assertOk()->assertJsonPath('meta.cached', false);
    $ketQua['AI trả từ cache (POST ai/giai-thich-tu)'] = doThoiGian(fn () => giaiThich($the)->assertOk()->assertJsonPath('meta.cached', true), 40);

    $bang = collect($ketQua)->map(fn (array $t, string $ten) => sprintf('  %s p50 %6.1f ms   p95 %6.1f ms   max %6.1f ms', mb_str_pad($ten, 30), $t['p50'], $t['p95'], $t['max']))->implode("\n");
    fwrite(STDERR, "\nHiệu năng AI (".SO_DONG_NHAT_KY_AI." dòng nhật ký):\n{$bang}\n");

    expect($ketQua['AI chặng 1–5']['p95'])->toBeLessThan(50.0, "chặng 1–5: p95 {$ketQua['AI chặng 1–5']['p95']} ms")
        ->and($ketQua['AI trả từ cache (POST ai/giai-thich-tu)']['p95'])->toBeLessThan(200.0);
})->group('hieu-nang');

it('10.000 lượt AI và 3.000 mục cache: database tăng dưới 30 MB', function () {
    // ANALYZE TABLE tự commit, và RefreshDatabase không lùi được dòng đã commit: đo trên một kết nối riêng (không nằm trong
    // transaction của test), chỉ ghi hai bảng này, tự xoá trong finally
    config(['database.connections.do_dung_luong' => config('database.connections.'.config('database.default'))]);
    $db = DB::connection('do_dung_luong');
    expect($db->table('ai_requests')->count())->toBe(0, 'ai_requests phải rỗng trước khi đo')
        ->and($db->table('ai_cache')->count())->toBe(0, 'ai_cache phải rỗng trước khi đo');
    $do = function () use ($db): array {
        $db->statement('ANALYZE TABLE ai_requests, ai_cache');
        $dong = $db->select("select table_name as ten, data_length + index_length as co from information_schema.tables
            where table_schema = database() and table_name in ('ai_requests', 'ai_cache')");

        return collect($dong)->mapWithKeys(fn ($d) => [(string) $d->ten => (int) $d->co])->all();
    };

    try {
        $truoc = $do();
        $bay = now()->getTimestamp();
        $trich = str_repeat('Ich möchte zwei Brötchen, bitte. ', 7);
        foreach (array_chunk(range(1, 10_000), 1_000) as $phan) {
            $db->table('ai_requests')->insert(array_map(fn (int $i) => [
                'user_id' => null, 'kind' => 'word', 'provider' => 'gemini', 'model' => 'gemini-3.1-flash-lite', 'input_excerpt' => mb_substr($trich, 0, 200),
                'input_tokens' => 420, 'output_tokens' => 380, 'cost_micro_usd' => 120, 'status' => 'ok', 'latency_ms' => 1800, 'created_at' => $bay - $i * 60,
            ], $phan));
        }
        $traLoi = fn (int $co) => json_encode(['meaning' => str_repeat('Nghĩa của từ trong câu. ', (int) ($co / 25))], JSON_UNESCAPED_UNICODE);
        foreach (array_chunk(range(1, 3_000), 500) as $phan) {
            $db->table('ai_cache')->insert(array_map(fn (int $i) => [
                'hash' => hash('sha256', 'muc-'.$i), 'kind' => $i <= 300 ? 'lesson' : 'word', 'response' => $traLoi($i <= 300 ? 6_000 : 1_500),
                'hits' => $i % 7, 'created_at' => $bay, 'expires_at' => $i <= 300 ? null : $bay + 90 * 86_400,
            ], $phan));
        }
        $sau = $do();
    } finally {
        $db->table('ai_requests')->delete();
        $db->table('ai_cache')->delete();
        DB::purge('do_dung_luong');
    }

    $mb = fn (string $bang) => max(0, $sau[$bang] - $truoc[$bang]) / 1_048_576;
    $tong = $mb('ai_requests') + $mb('ai_cache');
    fwrite(STDERR, sprintf("\nDung lượng AI (10000 lượt, 3000 mục cache): ai_requests %.1f MB, ai_cache %.1f MB, tổng %.1f MB\n", $mb('ai_requests'), $mb('ai_cache'), $tong));

    expect($tong)->toBeLessThan(30.0);
})->group('hieu-nang');
