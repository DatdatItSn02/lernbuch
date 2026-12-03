<?php

use App\Filament\Resources\Lois\LoiResource;
use App\Filament\Resources\Lois\Pages\ListLois;
use App\Filament\Resources\Lois\Pages\ViewLoi;
use App\Models\ErrorEvent;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;

// G3 tuần 9, mục tự kiểm 4: trang Sổ lỗi.

beforeEach(function () {
    $this->seed();
});

function loiMau(array $doi = []): ErrorEvent
{
    static $so = 0;
    $so++;

    return ErrorEvent::query()->create(['fingerprint' => sha1('loi'.$so.microtime()), 'source' => 'server', 'class' => RuntimeException::class,
        'message' => 'Lỗi mẫu '.$so, 'location' => 'app/X.php:'.$so, 'stack' => "app/X.php:1 X::y\napp/Z.php:2 Z::w", 'context' => ['path' => '/api/v1/x', 'user_id' => 7],
        'count' => 3, 'first_seen_at' => time() - 100, 'last_seen_at' => time(), ...$doi]);
}

it('danh sách mặc định chỉ lỗi chưa xử lý; lọc nguồn; xem có ngăn xếp; số trên menu', function () {
    $this->actingAs(nhanVien('super_admin'));
    $mo = loiMau();
    $app = loiMau(['source' => 'client', 'class' => 'error']);
    $xong = loiMau(['resolved_at' => time()]);

    Livewire::test(ListLois::class)->assertCanSeeTableRecords([$mo, $app])->assertCanNotSeeTableRecords([$xong])
        ->filterTable('source', 'client')->assertCanSeeTableRecords([$app])->assertCanNotSeeTableRecords([$mo]);
    Livewire::test(ListLois::class)->filterTable('trang_thai', 'xong')->assertCanSeeTableRecords([$xong])->assertCanNotSeeTableRecords([$mo]);

    $this->get(LoiResource::getUrl('view', ['record' => $mo]))->assertOk()->assertSee('app/Z.php:2 Z::w')->assertSee('/api/v1/x');
    expect(LoiResource::getNavigationBadge())->toBe('2');
    ErrorEvent::query()->update(['resolved_at' => time()]);
    expect(LoiResource::getNavigationBadge())->toBeNull();
});

it('đã xử lý, mở lại, hàng loạt: đổi đúng cột, có nhật ký', function () {
    $nv = nhanVien('super_admin');
    $this->actingAs($nv);
    $a = loiMau();
    $b = loiMau();
    $c = loiMau();

    Livewire::test(ViewLoi::class, ['record' => $a->id])->callAction('xu-ly');
    $a->refresh();
    expect($a->resolved_at)->not->toBeNull()->and($a->resolved_by)->toBe($nv->id)
        ->and(DB::table('audit_logs')->where('action', 'loi.xu_ly')->where('subject_id', $a->id)->exists())->toBeTrue();

    Livewire::test(ViewLoi::class, ['record' => $a->id])->callAction('mo-lai');
    expect($a->refresh()->resolved_at)->toBeNull()->and(DB::table('audit_logs')->where('action', 'loi.mo_lai')->exists())->toBeTrue();

    Livewire::test(ListLois::class)->callTableBulkAction('xu-ly-nhieu', [$b, $c]);
    expect(ErrorEvent::query()->whereNotNull('resolved_at')->pluck('id')->sort()->values()->all())->toBe([$b->id, $c->id]);
});

it('thiếu settings.manage thì 403 (cả admin)', function () {
    $l = loiMau();
    foreach (['content_editor', 'admin'] as $vaiTro) {
        $this->actingAs(nhanVien($vaiTro))->get(LoiResource::getUrl())->assertForbidden();
        $this->get(LoiResource::getUrl('view', ['record' => $l]))->assertForbidden();
    }
});
