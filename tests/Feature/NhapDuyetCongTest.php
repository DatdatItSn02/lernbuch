<?php

use App\Filament\Resources\LuotNhaps\Pages\ViewLuotNhap;
use App\Filament\Resources\Nguons\Pages\ListNguons;
use App\Support\NhapNoiDung\LuotNhap;
use App\Support\QuanTri\SoGiayPhep;
use Filament\Actions\Action;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;

// G3 tuần 8, mục tự kiểm 9, 10: duyệt theo cổng (ba mục kiểm, quyền dùng của nguồn), Sổ giấy phép (số mục, CSV).

beforeEach(function () {
    $this->seed();
    $this->nv = nhanVien('content_reviewer');
});

it('thiếu một trong ba mục kiểm: lỗi, trạng thái không đổi', function (string $thieu) {
    $luot = luotMau(nguoi: $this->nv);
    $kiem = [...LuotNhap::KIEM_DU, $thieu => false];

    expect(fn () => LuotNhap::duyet($luot, $this->nv, $kiem))->toThrow(InvalidArgumentException::class, 'Chưa đánh dấu đủ ba mục kiểm')
        ->and(fn () => LuotNhap::duyet($luot, $this->nv, array_diff_key(LuotNhap::KIEM_DU, [$thieu => 1])))->toThrow(InvalidArgumentException::class)
        ->and(fn () => LuotNhap::duyet($luot, $this->nv, [...LuotNhap::KIEM_DU, $thieu => 'co']))->toThrow(InvalidArgumentException::class)
        ->and($luot->refresh()->status)->toBe('checked');
})->with(LuotNhap::KIEM);

it('đủ mục: duyệt, lưu meta.duyet, các khoá meta cũ còn, nhật ký có kiem', function () {
    $luot = luotMau(nguoi: $this->nv);
    $metaCu = $luot->meta;
    $this->freezeTime();

    LuotNhap::duyet($luot, $this->nv, LuotNhap::KIEM_DU);

    $luot->refresh();
    expect($luot->status)->toBe('approved')
        ->and($luot->meta['duyet'])->toEqual([...LuotNhap::KIEM_DU, 'nguoi' => $this->nv->id, 'luc' => now()->getTimestamp()])
        ->and($luot->meta['source'])->toEqual($metaCu['source'])
        ->and(json_decode((string) DB::table('audit_logs')->where('action', 'nhap.duyet')->value('changes'), true)['after']['kiem'])->toEqual(LuotNhap::KIEM_DU);
});

it('nguồn cấm dùng (khai trong file hoặc trong Sổ giấy phép): không duyệt được', function (string $ca) {
    $luot = $ca === 'file'
        ? luotMau(fn ($d) => $d->source->license = 'forbidden', $this->nv)
        : luotMau(fn ($d) => $d->source->code = 'own', $this->nv);

    if ($ca === 'so') {
        expect($luot->source_id)->not->toBeNull();
        DB::table('content_sources')->where('code', 'own')->update(['commercial_use' => 'forbidden']);
    }

    expect(fn () => LuotNhap::duyet($luot, $this->nv, [...LuotNhap::KIEM_DU, 'chi_du_kien' => true]))
        ->toThrow(InvalidArgumentException::class, 'không được phép dùng')
        ->and($luot->refresh()->status)->toBe('checked');
})->with(['file', 'so']);

it('nguồn chưa rõ quyền: cần xác nhận chỉ lấy dữ kiện; có thì duyệt được và ghi lại', function () {
    $luot = luotMau(fn ($d) => $d->source->license = 'unknown', $this->nv);
    expect(LuotNhap::canChiDuKien($luot))->toBeTrue()
        ->and(fn () => LuotNhap::duyet($luot, $this->nv, LuotNhap::KIEM_DU))->toThrow(InvalidArgumentException::class, 'chỉ lấy dữ kiện');

    LuotNhap::duyet($luot, $this->nv, [...LuotNhap::KIEM_DU, 'chi_du_kien' => true]);
    expect($luot->refresh()->meta['duyet']['chi_du_kien'])->toBeTrue();
});

it('nguồn được phép thì không có ô chi_du_kien và không lưu khoá đó', function () {
    $luot = luotMau(nguoi: $this->nv);
    expect(LuotNhap::canChiDuKien($luot))->toBeFalse();
    LuotNhap::duyet($luot, $this->nv, [...LuotNhap::KIEM_DU, 'chi_du_kien' => true]);
    expect($luot->refresh()->meta['duyet'])->not->toHaveKey('chi_du_kien');
});

it('trang xem: nút Duyệt có ba ô bắt buộc; thiếu ô thì báo lỗi; nguồn cấm thì không có nút xác nhận', function () {
    $luot = luotMau(nguoi: $this->nv);
    $mo = fn () => Livewire::test(ViewLuotNhap::class, ['record' => $luot->id]);

    $mo()->callAction('duyet', data: ['ngon_ngu' => true, 'su_pham' => true, 'giay_phep' => false])->assertHasActionErrors(['giay_phep']);
    expect($luot->refresh()->status)->toBe('checked');

    $mo()->assertActionExists('duyet', fn (Action $a) => str_contains((string) $a->getModalDescription(), 'Đánh dấu từng mục đã kiểm'))
        ->callAction('duyet', data: LuotNhap::KIEM_DU)->assertHasNoActionErrors();
    expect($luot->refresh()->status)->toBe('approved');

    $cam = luotMau(fn ($d) => [$d->source->code = 'nguon-cam', $d->source->license = 'forbidden'], $this->nv);
    Livewire::test(ViewLuotNhap::class, ['record' => $cam->id])
        ->assertActionExists('duyet', fn (Action $a) => str_contains((string) $a->getModalDescription(), 'không được phép dùng') && $a->getModalSubmitAction() === null);
    // Nguồn được phép: hộp thoại có nút "Duyệt ngay"
    $mo2 = luotMau(fn ($d) => $d->source->code = 'nguon-duoc', $this->nv);
    Livewire::test(ViewLuotNhap::class, ['record' => $mo2->id])
        ->assertActionExists('duyet', fn (Action $a) => $a->getModalSubmitAction()?->getLabel() === 'Duyệt ngay');
});

it('sổ giấy phép: đếm thẻ, bài, ví dụ theo nguồn; CSV có BOM, đủ cột, ô có dấu phẩy được bọc nháy', function () {
    $own = (int) DB::table('content_sources')->where('code', 'own')->value('id');
    DB::table('content_sources')->where('id', $own)->update(['attribution' => 'Nhóm "Lernbuch", Hà Nội']);
    $luot = luotMau(fn ($d) => $d->source->code = 'own', $this->nv);
    nhapLuot($luot, $this->nv);

    $dong = SoGiayPhep::dong()->keyBy('code');
    expect((int) $dong['own']->so_the)->toBe(DB::table('cards')->where('source_id', $own)->whereNull('deleted_at')->count())
        ->and((int) $dong['own']->so_the)->toBeGreaterThan(0)
        ->and((int) $dong['own']->so_bai)->toBe(DB::table('grammar_lessons')->where('source_id', $own)->whereNull('deleted_at')->count())
        ->and((int) $dong['own']->so_vi_du)->toBe(DB::table('card_examples')->where('source_id', $own)->count());

    $csv = SoGiayPhep::csv();
    $hang = preg_split('/\R/', $csv);
    expect(str_starts_with($csv, "\u{FEFF}"))->toBeTrue()
        ->and($hang[0])->toBe("\u{FEFF}code,name,license,commercial_use,attribution,url,so_the,so_bai,so_vi_du")
        ->and($csv)->toContain('"Nhóm ""Lernbuch"", Hà Nội"');

    $this->actingAs(nhanVien('admin'));
    Livewire::test(ListNguons::class)->assertActionVisible('tai_so')->callAction('tai_so')->assertFileDownloaded(SoGiayPhep::tenFile());
});
