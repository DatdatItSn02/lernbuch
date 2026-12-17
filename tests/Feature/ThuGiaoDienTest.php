<?php

use App\Models\User;
use App\Notifications\XacMinhEmail;
use App\Support\Thu;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Facades\DB;

// Giao diện L, đợt 5g và đợt 9: mọi thư dùng theme lernbuch-l.

beforeEach(function () {
    $this->seed();
});

function thuThu(): MailMessage
{
    return Thu::moi()->subject('Thử')->line('Một dòng')->action('Bấm', 'https://example.com');
}

it('thư dùng theme lernbuch-l (nền ngà, nút xanh mực bo tròn)', function () {
    $thu = thuThu();
    $html = (string) $thu->render();

    expect($thu->theme)->toBe(Thu::THEME_L)
        ->and($html)->toContain('#1d253d')->toContain('#faf6f1')->toContain('border-radius: 12px')->toContain('Bấm');
});

it('dòng giao diện cũ "cu" trong settings không đổi theme của thư', function () {
    DB::table('settings')->upsert(
        [['name' => 'he_thong.giao_dien', 'value' => json_encode('cu'), 'is_secret' => 0, 'updated_at' => now()->getTimestamp(), 'updated_by' => null]],
        ['name'],
        ['value', 'updated_at', 'updated_by'],
    );

    expect(thuThu()->theme)->toBe(Thu::THEME_L);
});

it('thông báo thật (thư xác minh) theo giao diện L', function () {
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
