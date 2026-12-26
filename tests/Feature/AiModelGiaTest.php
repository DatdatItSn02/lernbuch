<?php

use App\Support\Ai\BoNoi\TraLoiAi;
use App\Support\Ai\CaiDatAi;
use App\Support\Ai\HoiAi;
use App\Support\QuanTri\PromptAi;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Sleep;

// G5 việc lẻ 0, mục tự kiểm 1 và 2: giá theo model (có giá âm thanh), model theo chức năng, đọc và xuất hai ô chữ của trang Cài đặt AI.

beforeEach(function () {
    $this->seed();
    (new NoiDungThuSeeder)->tao()->taoLuyenTap();
    batAi();
});

it('giá: model có trong bảng giá dùng giá riêng; model lạ dùng giá mặc định, giá âm thanh bằng giá vào', function () {
    batAi(['prices' => ['m-re' => ['in' => 0.1, 'out' => 0.4, 'audio_in' => 0.3]], 'price_usd_per_mtok' => ['in' => 1, 'out' => 2]]);
    $cd = CaiDatAi::tatCa();

    expect(CaiDatAi::gia($cd, 'm-re'))->toBe(['in' => 0.1, 'out' => 0.4, 'audio_in' => 0.3])
        ->and(CaiDatAi::gia($cd, 'm-la'))->toBe(['in' => 1, 'out' => 2, 'audio_in' => 1])
        ->and(CaiDatAi::MAC_DINH['prices']['gemini-3.1-flash-lite'])->toBe(['in' => 0.25, 'out' => 1.5, 'audio_in' => 0.5]);
});

it('chi phí: phần âm thanh tính giá âm thanh; mảng giá hai khoá vẫn tính như cũ; token âm thanh lớn hơn token vào không làm âm', function () {
    $gia = ['in' => 0.25, 'out' => 1.5, 'audio_in' => 0.5];

    // 10.000 vào (4.000 âm thanh), 1.000 ra: 6.000 × 0,25 + 4.000 × 0,5 + 1.000 × 1,5 = 5.000
    expect(HoiAi::chiPhi(new TraLoiAi('x', 10000, 1000, 0, 4000), $gia))->toBe(5000)
        ->and(HoiAi::chiPhi(new TraLoiAi('x', 10000, 1000), $gia))->toBe(4000)
        ->and(HoiAi::chiPhi(new TraLoiAi('x', 10000, 1000, 0, 4000), ['in' => 0.25, 'out' => 1.5]))->toBe(4000)
        ->and(HoiAi::chiPhi(new TraLoiAi('x', 100, 0, 0, 500), $gia))->toBe(50);
});

it('docModels, docPrices: đọc đúng, bỏ dòng trống; xuất rồi đọc lại ra cùng mảng; chuỗi rỗng là mảng rỗng', function () {
    $m = CaiDatAi::docModels("word = gemini-2.5-flash\n\n  translate=gemini-3-flash-preview  \r\n");
    $p = CaiDatAi::docPrices("gemini-2.5-flash = 0.3, 2.5, 1\nm.x_1 = 0, 0, 0");

    expect($m)->toBe(['word' => 'gemini-2.5-flash', 'translate' => 'gemini-3-flash-preview'])
        ->and($p)->toBe(['gemini-2.5-flash' => ['in' => 0.3, 'out' => 2.5, 'audio_in' => 1], 'm.x_1' => ['in' => 0, 'out' => 0, 'audio_in' => 0]])
        ->and(CaiDatAi::docModels(CaiDatAi::xuatModels($m)))->toBe($m)
        ->and(CaiDatAi::docPrices(CaiDatAi::xuatPrices($p)))->toBe($p)
        ->and(CaiDatAi::xuatPrices(CaiDatAi::MAC_DINH['prices']))->toBe('gemini-3.1-flash-lite = 0.25, 1.5, 0.5')
        ->and(CaiDatAi::docModels(''))->toBe([])
        ->and(CaiDatAi::docPrices("\n  \n"))->toBe([]);
});

it('docModels: báo lỗi có số dòng', function (string $chu, string $loi) {
    expect(CaiDatAi::docModels($chu))->toBe($loi);
})->with([
    'thiếu dấu bằng' => ['word gemini', 'Dòng 1: cần dạng "loại = model".'],
    'thiếu model' => ["\nword =", 'Dòng 2: cần dạng "loại = model".'],
    'loại lạ' => ['pron = gemini', 'Dòng 1: loại "pron" không có.'],
    'loại lặp' => ["word = a\nword = b", 'Dòng 2: loại "word" ghi hai lần.'],
    'model có khoảng trắng' => ['word = gemini 3', 'Dòng 1: tên model chỉ gồm chữ, số, dấu chấm, gạch ngang, gạch dưới (tối đa 60 ký tự).'],
]);

it('docPrices: báo lỗi có số dòng; quá 20 model là lỗi', function (string $chu, string $loi) {
    expect(CaiDatAi::docPrices($chu))->toBe($loi);
})->with([
    'thiếu số' => ['m = 0.1, 0.2', 'Dòng 1: cần đúng ba giá (vào, ra, âm thanh vào), cách nhau bằng dấu phẩy.'],
    'số âm' => ["\n\nm = -1, 0.2, 0.3", 'Dòng 3: giá phải là số từ 0 đến 1000, dấu chấm thập phân.'],
    'dấu phẩy thập phân' => ['m = 0,25; 1, 2', 'Dòng 1: giá phải là số từ 0 đến 1000, dấu chấm thập phân.'],
    'quá 1000' => ['m = 1001, 0, 0', 'Dòng 1: giá phải là số từ 0 đến 1000, dấu chấm thập phân.'],
    'chữ' => ['m = a, b, c', 'Dòng 1: giá phải là số từ 0 đến 1000, dấu chấm thập phân.'],
    'model lặp' => ["m = 1, 1, 1\nm = 2, 2, 2", 'Dòng 2: model "m" ghi hai lần.'],
    'thiếu dấu bằng' => ['m 1, 1, 1', 'Dòng 1: cần dạng "model = giá vào, giá ra, giá âm thanh vào".'],
    'quá 20 model' => [implode("\n", array_map(fn ($i) => "m{$i} = 1, 1, 1", range(1, 21))), 'Tối đa 20 model.'],
]);

it('cài đặt sai kiểu trong database thì dùng mặc định', function () {
    DB::table('settings')->upsert([
        ['name' => 'ai.models', 'value' => '{"pron":"x"}', 'is_secret' => 0, 'updated_at' => time()],
        ['name' => 'ai.prices', 'value' => '{"m":{"in":1,"out":1}}', 'is_secret' => 0, 'updated_at' => time()],
        ['name' => 'ai.monthly_spend_cap_usd', 'value' => '0', 'is_secret' => 0, 'updated_at' => time()],
        ['name' => 'ai.paid_tier', 'value' => '1', 'is_secret' => 0, 'updated_at' => time()],
    ], ['name'], ['value']);
    $cd = CaiDatAi::tatCa();

    expect($cd['models'])->toBe([])->and($cd['prices'])->toBe(CaiDatAi::MAC_DINH['prices'])
        ->and($cd['monthly_spend_cap_usd'])->toBe(30)->and($cd['paid_tier'])->toBeFalse();
});

it('LOAI_GOI_MODEL chứa mọi loại có prompt, dịch máy và chép lời thoại', function () {
    expect(array_diff([...array_keys(PromptAi::LOAI), 'mt', 'transcribe'], CaiDatAi::LOAI_GOI_MODEL))->toBe([])
        ->and(PromptAi::tenLoai('transcribe'))->toBe('Chép lời thoại');
});

it('model theo chức năng: lượt word gửi và ghi model riêng; translate vẫn model mặc định; chi phí theo giá của model', function () {
    batAi(['models' => ['word' => 'gemini-2.5-flash'], 'prices' => ['gemini-2.5-flash' => ['in' => 1, 'out' => 1, 'audio_in' => 1]]]);
    $u = nguoiHocAi();
    $this->actingAs($u);

    giaiThich(theMau('das Brot'))->assertOk();
    $d = duongAi('dich', $u);
    $this->postJson($d['url'], $d['than'])->assertOk();

    expect(array_map(fn ($yc) => [$yc->loai, $yc->model], aiGia()->daNhan))->toBe([['word', 'gemini-2.5-flash'], ['translate', 'gemini-3.1-flash-lite']])
        ->and(DB::table('ai_requests')->where('kind', 'word')->value('model'))->toBe('gemini-2.5-flash')
        // AI giả: 1.500 token vào, 500 ra; giá 1 và 1 → 2.000; giá mặc định 0,25 và 1,5 → 1.125
        ->and((int) DB::table('ai_requests')->where('kind', 'word')->value('cost_micro_usd'))->toBe(2000)
        ->and((int) DB::table('ai_requests')->where('kind', 'translate')->value('cost_micro_usd'))->toBe(1125);
});

it('đổi model của word: bộ nhớ của word bắt đầu lại, bộ nhớ của lookup còn nguyên', function () {
    $u = nguoiHocAi();
    $this->actingAs($u);
    $traTu = duongAi('tra-tu', $u);
    giaiThich(theMau('das Brot'))->assertOk();
    $this->postJson($traTu['url'], $traTu['than'])->assertOk();
    expect(aiGia()->daNhan)->toHaveCount(2);

    batAi(['models' => ['word' => 'gemini-2.5-flash']]);
    // Bản đã lưu cho mọi người (26/12) không viết lại khi đổi model: bỏ nó đi để xem riêng bộ nhớ đệm
    DB::table('card_ai_explanations')->delete();
    giaiThich(theMau('das Brot'))->assertOk()->assertJsonPath('meta.cached', false);
    $this->postJson($traTu['url'], $traTu['than'])->assertOk()->assertJsonPath('meta.cached', true);
    expect(aiGia()->daNhan)->toHaveCount(3);
});

it('dịch máy dùng model của mt', function () {
    Sleep::fake();
    batAi(['models' => ['mt' => 'gemini-2.5-flash-lite']]);

    expect(Artisan::call('app:dich-may', ['--ghi' => true, '--toi-da' => 1]))->toBe(0)
        ->and(aiGia()->daNhan[0]->model)->toBe('gemini-2.5-flash-lite')
        ->and(DB::table('ai_requests')->where('kind', 'mt')->value('model'))->toBe('gemini-2.5-flash-lite');
});
