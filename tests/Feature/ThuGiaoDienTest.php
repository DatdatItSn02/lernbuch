<?php

use App\Models\User;
use App\Notifications\XacMinhEmail;
use App\Support\GiaoDien;
use App\Support\Thu;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Facades\DB;

// Giao diện L, đợt 5g (docs/viec-giao-dien-l-dot-5g.md mục 2.1): thư theo giao diện chung, theme lernbuch-l khi chung là L.

beforeEach(function () {
    $this->seed();
});

function ghiGiaoDienThu(mixed $gt): void
{
    DB::table('settings')->upsert(
        [['name' => GiaoDien::TEN, 'value' => json_encode($gt), 'is_secret' => 0, 'updated_at' => now()->getTimestamp(), 'updated_by' => null]],
        ['name'],
        ['value', 'updated_at', 'updated_by'],
    );
}

function thuThu(): MailMessage
{
    return Thu::moi()->subject('Thử')->line('Một dòng')->action('Bấm', 'https://example.com');
}

it('chưa có dòng giao diện: thư theo mẫu mặc định', function () {
    $thu = thuThu();

    expect($thu->theme)->toBeNull()
        ->and((string) $thu->render())->not->toContain('#1d253d');
});

it('giao diện chung L: thư dùng theme lernbuch-l (nền ngà, nút xanh mực bo tròn)', function () {
    ghiGiaoDienThu('l');
    $thu = thuThu();
    $html = (string) $thu->render();

    expect($thu->theme)->toBe(Thu::THEME_L)
        ->and($html)->toContain('#1d253d')->toContain('#faf6f1')->toContain('border-radius: 12px')->toContain('Bấm');
});

it('giao diện chung cũ (có dòng): thư theo mẫu mặc định', function () {
    ghiGiaoDienThu('cu');

    expect(thuThu()->theme)->toBeNull();
});

it('dòng giao diện mang giá trị lạ: thư theo mẫu mặc định, vẫn dựng được', function () {
    ghiGiaoDienThu('xanh');
    $thu = thuThu();

    expect($thu->theme)->toBeNull()
        ->and((string) $thu->render())->toContain('Bấm');
});

it('thông báo thật (thư xác minh) theo giao diện L', function () {
    ghiGiaoDienThu('l');
    $thu = (new XacMinhEmail)->toMail(User::factory()->unverified()->create());

    expect($thu->theme)->toBe(Thu::THEME_L);
});

it('mọi thông báo gửi thư tạo thư qua Thu::moi(), không tự viết new MailMessage', function () {
    $dung = [];

    foreach (glob(app_path('Notifications/*.php')) ?: [] as $file) {
        $s = (string) file_get_contents($file);
        expect($s)->not->toContain('new MailMessage');

        if (str_contains($s, 'Thu::moi()')) {
            $dung[] = basename($file);
        }
    }

    expect($dung)->toHaveCount(10)->not->toContain('KenhPush.php');
});
