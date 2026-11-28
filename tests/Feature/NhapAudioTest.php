<?php

use App\Models\User;
use App\Support\AmThanh;
use App\Support\NhapNoiDung\LuotNhap;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

// Mục tự kiểm 18: từ mới của lượt nhập có trong danh sách cần tạo audio trước khi xuất bản; thiếu file thì ghi rõ lý do,
// thẻ vẫn đọc bằng giọng của trình duyệt (API trả audio = null).

beforeEach(function () {
    $this->seed();
    config(['app.audio.giong' => 'de_DE-thorsten-medium', 'app.audio.url' => '/audio']);
    $this->nv = nhanVien('content_reviewer');
});

/** @return list<string> chữ in ra bởi app:audio-can-tao */
function chuCanTaoNhap(): array
{
    Artisan::call('app:audio-can-tao');

    return array_map(fn (string $d) => json_decode($d, true)['text'], array_values(array_filter(explode("\n", Artisan::output()))));
}

/** Đăng ký file audio cho các chữ (như workflow audio chép xong rồi gọi app:audio-dang-ky). */
function dangKyAudio(array $chu): void
{
    $g = 'de_DE-thorsten-medium';
    $f = tempnam(sys_get_temp_dir(), 'manifest');
    file_put_contents($f, implode("\n", array_map(fn ($c) => json_encode([
        'hash' => AmThanh::hash($g, $c), 'path' => AmThanh::duongDan($g, AmThanh::hash($g, $c)), 'text' => $c, 'voice' => $g,
        'speed' => 'normal', 'bytes' => 4000, 'duration_ms' => 900,
    ], JSON_UNESCAPED_UNICODE), $chu))."\n");
    test()->artisan('app:audio-dang-ky', ['manifest' => $f])->assertSuccessful();
}

it('sau bước Nhập: danh sách cần tạo có đủ 4 từ nháp của lượt, không có thẻ nháp khác; có file rồi thì không in nữa', function () {
    expect(chuCanTaoNhap())->toBe([]);
    DB::table('cards')->insert(['lang' => 'de', 'collection' => 'vocab', 'card_key' => 'nhap-tay', 'front' => 'der Hund', 'status' => 'draft', 'created_at' => 1]);

    $luot = nhapLuot(luotMau(nguoi: $this->nv), $this->nv, false);
    expect(chuCanTaoNhap())->toBe(['der Apfel', 'die Milch', 'das Brötchen', 'bestellen'])
        ->and(LuotNhap::audio($luot))->toBe(['co' => 0, 'thieu' => ['der Apfel', 'die Milch', 'das Brötchen', 'bestellen']]);

    dangKyAudio(['der Apfel', 'die Milch', 'das Brötchen']);
    expect(chuCanTaoNhap())->toBe(['bestellen'])
        ->and(LuotNhap::audio($luot))->toBe(['co' => 3, 'thieu' => ['bestellen']]);
});

it('xuất bản khi còn thiếu file: ghi chữ thiếu kèm lý do; thẻ thiếu file trả audio rỗng, thẻ có file trả địa chỉ', function () {
    $luot = nhapLuot(luotMau(nguoi: $this->nv), $this->nv, false);
    dangKyAudio(['der Apfel']);
    LuotNhap::xuatBan($luot, $this->nv);

    expect($luot->refresh()->meta['thieu_audio'])->toBe([
        ['text' => 'die Milch', 'ly_do' => 'chưa chạy workflow audio'],
        ['text' => 'das Brötchen', 'ly_do' => 'chưa chạy workflow audio'],
        ['text' => 'bestellen', 'ly_do' => 'chưa chạy workflow audio'],
    ]);

    $this->actingAs(User::factory()->create());
    $id = fn (string $k) => DB::table('cards')->where('card_key', $k)->value('id');
    expect($this->getJson('/api/v1/the/'.$id('de-milch'))->json('data.audio'))->toBeNull()
        ->and($this->getJson('/api/v1/the/'.$id('de-apfel'))->json('data.audio'))->toStartWith('/audio/de_DE-thorsten-medium/');
});
