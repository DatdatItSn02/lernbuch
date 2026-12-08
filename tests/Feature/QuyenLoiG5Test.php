<?php

use App\Models\User;
use App\Support\Ai\TuChoiAi;
use App\Support\De\LamDe;
use App\Support\Nghe\ChepLoiThoai;
use App\Support\Nghe\PhuDe\TaiPhuDe;
use App\Support\Noi\ChamBaiNoi;
use App\Support\QuyenLoi;
use App\Support\Viet\ChamBaiViet;

// Cổng G5 (docs/viec-cong-g5.md 1.7): mỗi chức năng G5 có quyền lợi; tắt "mở đủ chức năng" thì gói Free về đúng số, bật lại
// thì qua. Ca vượt hạn mức qua API đã có ở test của từng tuần (dẫn tên trong tools/tu-kiem/tu_kiem_g5.py); ở đây thêm ca
// chép lời thoại và ca bật lại công tắc.

beforeEach(function () {
    $this->seed();
});

/** Mã lỗi của một lần gọi, hoặc 'ok'. */
function maLoiG5(Closure $goi): string
{
    try {
        $goi();
    } catch (TuChoiAi $e) {
        return $e->ma.':'.$e->trangThai.':'.($e->them['limit'] ?? '');
    }

    return 'ok';
}

it('bảy quyền lợi G5: gói Free đúng số trong seed khi công tắc tắt; bật lại công tắc thì theo gói mở (Premium hoặc không giới hạn)', function () {
    $u = User::factory()->create();
    $free = ['custom_decks' => 1, 'dictation_links' => 3, 'subtitle_fetches' => 2, 'transcribe_daily' => 1, 'writing_daily' => 1, 'speaking_daily' => 1, 'exam_prep' => 1];
    $mo = ['custom_decks' => -1, 'dictation_links' => -1, 'subtitle_fetches' => 10, 'transcribe_daily' => 5, 'writing_daily' => 10, 'speaking_daily' => 10, 'exam_prep' => -1];

    datGoiMo(false);
    expect(collect($free)->map(fn ($_, $ma) => QuyenLoi::so($u, $ma))->all())->toBe($free);

    datGoiMo(true);
    expect(collect($mo)->map(fn ($_, $ma) => QuyenLoi::so($u, $ma))->all())->toBe($mo)
        ->and(ChamBaiViet::luot($u)['limit'])->toBe(10)
        ->and(ChamBaiNoi::luot($u)['limit'])->toBe(10)
        ->and(LamDe::quota($u)['limit'])->toBe(-1);
});

it('chép lời thoại: gói Free lượt thứ hai trong ngày 429 chep_ai_het_luot kèm limit 1; bật lại công tắc thì xin được', function () {
    datGoiMo(false);
    batAi(['transcribe_enabled' => true]);
    config(['nghe.chep_ngay' => false]);
    $u = nguoiHocAi();

    expect(maLoiG5(fn () => ChepLoiThoai::xin($u, 'aaaaaaaaaaa')))->toBe('ok')
        ->and(maLoiG5(fn () => ChepLoiThoai::xin($u, 'bbbbbbbbbbb')))->toBe('chep_ai_het_luot:429:1');

    datGoiMo(true);
    expect(maLoiG5(fn () => ChepLoiThoai::xin($u, 'bbbbbbbbbbb')))->toBe('ok');
});

it('tải subtitle: gói Free lần thứ ba trong ngày 429 phu_de_het_luot; bật lại công tắc thì tải được', function () {
    datGoiMo(false);
    $u = User::factory()->create();

    expect(maLoiG5(fn () => TaiPhuDe::lay($u, 'aaaaaaaaaaa')))->toBe('ok')
        ->and(maLoiG5(fn () => TaiPhuDe::lay($u, 'bbbbbbbbbbb')))->toBe('ok')
        ->and(maLoiG5(fn () => TaiPhuDe::lay($u, 'ccccccccccc')))->toBe('phu_de_het_luot:429:2');

    datGoiMo(true);
    expect(maLoiG5(fn () => TaiPhuDe::lay($u, 'ccccccccccc')))->toBe('ok');
});

it('đề luyện: gói Free đề thứ hai 403 de_luyen_gioi_han; bật lại công tắc thì bắt đầu được', function () {
    datGoiMo(false);
    $this->actingAs($u = User::factory()->create());
    $a = taoDeLuyen();
    $b = taoDeLuyen([], ['title' => 'Zweiter Test']);

    $this->postJson("/api/v1/de-luyen/{$a}/bat-dau")->assertCreated();
    $this->postJson("/api/v1/de-luyen/{$b}/bat-dau")->assertForbidden()->assertJsonPath('code', 'de_luyen_gioi_han')->assertJsonPath('limit', 1);

    datGoiMo(true);
    $this->postJson("/api/v1/de-luyen/{$b}/bat-dau")->assertCreated();
});
