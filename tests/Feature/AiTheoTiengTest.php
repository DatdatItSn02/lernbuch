<?php

use App\Models\AiPrompt;
use App\Support\Ai\BoNhoAi;
use App\Support\Ai\CaiDatAi;
use App\Support\Ai\SoanLoiNhac;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G3 tuần 2, mục tự kiểm 7: AI trả lời theo tiếng giao diện. Tiếng Việt giữ y prompt và khoá bộ nhớ cũ;
// tiếng Anh nối một câu vào prompt hệ thống, có khoá bộ nhớ riêng; dịch sang "tiếng Anh".

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao();
    batAi();
});

/** Khoá bộ nhớ của Giải thích từ "das Brötchen" như HoiAi tính (tham số theo đúng thứ tự của AiController). */
function khoaGiaiThich(string $nghia, ?string $tieng = null): string
{
    $thamSo = ['word' => 'das Brötchen', 'meaning' => $nghia, 'level' => 'A1'] + ($tieng !== null ? ['lang' => $tieng] : []);

    return BoNhoAi::khoa('word', (int) AiPrompt::dangDung('word')?->version, CaiDatAi::tatCa()['default_model'], $thamSo);
}

it('tiếng Việt: prompt hệ thống và lời nhắc y như trước (không có câu tiếng), khoá bộ nhớ không có lang', function () {
    $this->actingAs(nguoiHocAi());
    giaiThich(theMau('das Brötchen'))->assertOk();

    $yc = aiGia()->daNhan[0];
    $prompt = AiPrompt::dangDung('word');
    [$heThong, $nguoiDung] = SoanLoiNhac::soan('word', (string) $prompt?->system_prompt, (string) $prompt?->user_template,
        ['word' => 'das Brötchen', 'meaning' => 'bánh mì nhỏ (ổ tròn)', 'level' => 'A1']);

    expect($yc->heThong)->toBe($heThong)->not->toContain(SoanLoiNhac::CAU_TIENG['en'])
        ->and($yc->nguoiDung)->toBe($nguoiDung)->toContain('bánh mì nhỏ (ổ tròn)')
        ->and(DB::table('ai_cache')->pluck('hash')->all())->toBe([khoaGiaiThich('bánh mì nhỏ (ổ tròn)')]);
});

it('tiếng Anh: prompt hệ thống có câu tiếng Anh ở cuối, nghĩa gửi đi là nghĩa tiếng Anh', function () {
    $this->actingAs(nguoiHocAi(['ui_locale' => 'en']));
    giaiThich(theMau('das Brötchen'))->assertOk();

    $yc = aiGia()->daNhan[0];
    expect($yc->heThong)->toEndWith(SoanLoiNhac::CAU_TIENG['en'])
        ->and($yc->nguoiDung)->toContain('bread roll')->not->toContain('bánh mì nhỏ');
});

it('bộ nhớ: câu trả lời cho người học tiếng Việt không dùng cho người học tiếng Anh và ngược lại', function () {
    $this->actingAs(nguoiHocAi());
    giaiThich(theMau('das Brötchen'))->assertOk()->assertJsonPath('meta.cached', false);

    $this->actingAs(nguoiHocAi(['ui_locale' => 'en']));
    giaiThich(theMau('das Brötchen'))->assertOk()->assertJsonPath('meta.cached', false);
    $this->actingAs(nguoiHocAi(['ui_locale' => 'en']));
    giaiThich(theMau('das Brötchen'))->assertOk()->assertJsonPath('meta.cached', true);

    $this->actingAs(nguoiHocAi());
    giaiThich(theMau('das Brötchen'))->assertOk()->assertJsonPath('meta.cached', true);

    expect(aiGia()->daNhan)->toHaveCount(2)
        ->and(DB::table('ai_cache')->pluck('hash')->sort()->values()->all())
        ->toBe(collect([khoaGiaiThich('bánh mì nhỏ (ổ tròn)'), khoaGiaiThich('bread roll', 'en')])->sort()->values()->all());
});

it('dịch: đích không phải tiếng Đức là tiếng Anh khi giao diện tiếng Anh, tiếng Việt khi giao diện tiếng Việt', function () {
    $this->actingAs(nguoiHocAi());
    $this->postJson('/api/v1/ai/dich', ['text' => 'Guten Morgen', 'target' => 'vi'])->assertOk();
    $this->actingAs(nguoiHocAi(['ui_locale' => 'en']));
    $this->postJson('/api/v1/ai/dich', ['text' => 'Guten Abend', 'target' => 'vi'])->assertOk();

    expect(aiGia()->daNhan[0]->nguoiDung)->toContain('tiếng Việt')->not->toContain('tiếng Anh')
        ->and(aiGia()->daNhan[1]->nguoiDung)->toContain('tiếng Anh');
});

it('thẻ thiếu nghĩa tiếng Anh: gửi nghĩa tiếng Việt, không gửi chuỗi rỗng hay "?"', function () {
    DB::table('card_translations')->where('card_id', theMau('das Brot'))->where('lang', 'en')->delete();
    $this->actingAs(nguoiHocAi(['ui_locale' => 'en']));
    giaiThich(theMau('das Brot'))->assertOk();

    expect(aiGia()->daNhan[0]->nguoiDung)->toContain('bánh mì');
});

it('SoanLoiNhac: lang vi, lạ hoặc không có thì prompt hệ thống không đổi; en thì nối đúng một câu', function () {
    $he = "Bạn là gia sư ({level}). Trả JSON {\"vi\": \"...\"}.\n";
    $mau = 'Từ: {word}';
    $goc = SoanLoiNhac::soan('word', $he, $mau, ['word' => 'essen', 'level' => 'A2']);

    expect(SoanLoiNhac::soan('word', $he, $mau, ['word' => 'essen', 'level' => 'A2', 'lang' => 'vi']))->toBe($goc)
        ->and(SoanLoiNhac::soan('word', $he, $mau, ['word' => 'essen', 'level' => 'A2', 'lang' => 'zh']))->toBe($goc);

    [$heThong, $nguoiDung] = SoanLoiNhac::soan('word', $he, $mau, ['word' => 'essen', 'level' => 'A2', 'lang' => 'en']);
    expect($heThong)->toBe("Bạn là gia sư (A2). Trả JSON {\"vi\": \"...\"}.\n\n".SoanLoiNhac::CAU_TIENG['en'])
        ->and(substr_count($heThong, SoanLoiNhac::CAU_TIENG['en']))->toBe(1)
        ->and($nguoiDung)->toBe($goc[1]);
});
