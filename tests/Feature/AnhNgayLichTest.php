<?php

use App\Models\DailyPhotoWord;
use App\Models\User;
use App\Support\AnhNgay\AnhNgay;
use Illuminate\Support\Facades\DB;

// Giao diện L, đợt 3: lịch ảnh mỗi ngày (bốc, tránh lặp, ghim), gói dữ liệu, bộ nhớ đệm.

const NGAY_LICH = 20270115;

function anhCuaNgay(int $ngay): ?int
{
    $v = DB::table('daily_photo_days')->where('day', $ngay)->value('photo_id');

    return $v === null ? null : (int) $v;
}

it('ngayCua: cùng một lúc, hai múi giờ ra hai ngày khác nhau quanh nửa đêm', function () {
    $luc = gmmktime(23, 30, 0, 12, 11, 2026);
    expect(AnhNgay::ngayCua($luc, 'UTC'))->toBe(20261211)
        ->and(AnhNgay::ngayCua($luc, 'Asia/Ho_Chi_Minh'))->toBe(20261212)
        ->and(AnhNgay::congNgay(20261231, 1))->toBe(20270101)
        ->and(AnhNgay::congNgay(20270301, -1))->toBe(20270228);
});

it('kho rỗng: cuaNgay null, không ghi dòng; ảnh nháp hay tắt không tính', function () {
    taoAnhNgay(['status' => 'draft']);
    taoAnhNgay(['status' => 'off']);
    expect(AnhNgay::cuaNgay(NGAY_LICH))->toBeNull()
        ->and(DB::table('daily_photo_days')->count())->toBe(0);
});

it('một ảnh: ngày nào cũng ảnh đó; gọi hai lần cùng ngày ra cùng ảnh', function () {
    $anh = taoAnhNgay();
    for ($i = 0; $i < 5; $i++) {
        expect(AnhNgay::cuaNgay(AnhNgay::congNgay(NGAY_LICH, $i))?->id)->toBe($anh->id);
    }
    expect(AnhNgay::cuaNgay(NGAY_LICH)?->id)->toBe($anh->id)
        ->and(DB::table('daily_photo_days')->count())->toBe(5);
});

it('5 ảnh, 10 ngày liên tiếp: không ảnh nào lặp trong 4 ngày kề nhau', function () {
    for ($i = 0; $i < 5; $i++) {
        taoAnhNgay();
    }
    $ds = [];
    for ($i = 0; $i < 10; $i++) {
        $ds[] = AnhNgay::cuaNgay(AnhNgay::congNgay(NGAY_LICH, $i))->id;
    }
    for ($i = 0; $i + 4 < 10; $i++) {
        expect(count(array_unique(array_slice($ds, $i, 5))))->toBe(5);
    }
});

it('ảnh của ngày bị tắt hoặc xoá: bốc ảnh khác và thay dòng', function () {
    $a = taoAnhNgay();
    $b = taoAnhNgay();
    DB::table('daily_photo_days')->insert(['day' => NGAY_LICH, 'photo_id' => $a->id, 'pinned' => 1]);
    $a->update(['status' => 'off']);

    expect(AnhNgay::cuaNgay(NGAY_LICH)?->id)->toBe($b->id)
        ->and(anhCuaNgay(NGAY_LICH))->toBe($b->id)
        ->and((int) DB::table('daily_photo_days')->where('day', NGAY_LICH)->value('pinned'))->toBe(0);

    $c = taoAnhNgay();
    $b->delete();
    expect(AnhNgay::cuaNgay(NGAY_LICH)?->id)->toBe($c->id);
});

it('ghim: cuaNgay trả ảnh ghim, xepTruoc không đè; ghim ảnh nháp ném lỗi; bỏ ghim giữ ảnh; bốc lại không đụng ngày ghim', function () {
    $a = taoAnhNgay();
    $b = taoAnhNgay();
    $nguoi = User::factory()->create();
    $homNay = AnhNgay::ngayCua(time(), 'UTC');
    $mai = AnhNgay::congNgay($homNay, 1);

    AnhNgay::ghim($mai, $b->id, $nguoi);
    AnhNgay::xepTruoc();
    expect(anhCuaNgay($mai))->toBe($b->id)->and(AnhNgay::cuaNgay($mai)?->id)->toBe($b->id);

    expect(AnhNgay::bocLai($mai)?->id)->toBe($b->id);

    $nhap = taoAnhNgay(['status' => 'draft']);
    expect(fn () => AnhNgay::ghim($mai, $nhap->id, $nguoi))->toThrow(InvalidArgumentException::class);
    expect(anhCuaNgay($mai))->toBe($b->id);

    AnhNgay::boGhim($mai);
    expect(anhCuaNgay($mai))->toBe($b->id)
        ->and((int) DB::table('daily_photo_days')->where('day', $mai)->value('pinned'))->toBe(0);
    expect($a->id)->toBeInt();
});

it('xepTruoc: chạy lần hai trả 0; xếp đủ từ hôm qua tới 15 ngày sau (UTC)', function () {
    taoAnhNgay();
    taoAnhNgay();
    expect(AnhNgay::xepTruoc())->toBe(17)
        ->and(AnhNgay::xepTruoc())->toBe(0);
    $this->artisan('app:xep-anh-ngay')->assertSuccessful()->expectsOutputToContain('Đã xếp 0 ngày mới.');
    $this->artisan('schedule:list')->assertSuccessful()->expectsOutputToContain('app:xep-anh-ngay');
});

it('homNay nhớ đệm, sửa tiêu đề hay từ thì lấy dữ liệu mới', function () {
    $anh = taoAnhNgay(['title_vi' => 'Tiêu đề cũ']);
    $ngay = AnhNgay::ngayCua(time(), 'UTC');
    expect(AnhNgay::homNay($ngay, 'vi')['title'])->toBe('Tiêu đề cũ');

    $anh->update(['title_vi' => 'Tiêu đề mới']);
    expect(AnhNgay::homNay($ngay, 'vi')['title'])->toBe('Tiêu đề mới');

    DailyPhotoWord::query()->where('photo_id', $anh->id)->first()->update(['meaning_vi' => 'nghĩa mới']);
    expect(AnhNgay::homNay($ngay, 'vi')['words'][0]['meaning'])->toBe('nghĩa mới');
});

it('goi: đủ khoá; tiếng en thiếu cột _en thì lấy _vi; không từ chính thì từ đầu là chính', function () {
    $anh = taoAnhNgay(['title_vi' => 'Rặng cây', 'title_en' => 'Trees', 'focus_x' => 62, 'focus_y' => 40], 2);
    $g = AnhNgay::goi($anh, 'en');

    expect(array_keys($g))->toBe(['title', 'place', 'alt', 'src', 'width', 'height', 'focus', 'words'])
        ->and($g['title'])->toBe('Trees')
        ->and($g['alt'])->toBe('Mô tả ảnh thử')
        ->and(array_keys($g['src']))->toBe([480, 960, 1920])
        ->and($g['focus'])->toBe(['x' => 62, 'y' => 40])
        ->and($g['words'][0])->toBe(['front' => 'das Wort0', 'meaning' => 'từ 0', 'x' => 10, 'y' => 20, 'label' => null, 'main' => true])
        ->and($g['words'][1]['main'])->toBeFalse();

    DailyPhotoWord::query()->where('photo_id', $anh->id)->where('sort', 1)->update(['is_main' => 1, 'meaning_en' => 'word 1']);
    $g = AnhNgay::goi($anh, 'en');
    expect($g['words'][0]['main'])->toBeFalse()->and($g['words'][1]['main'])->toBeTrue()->and($g['words'][1]['meaning'])->toBe('word 1');
});
