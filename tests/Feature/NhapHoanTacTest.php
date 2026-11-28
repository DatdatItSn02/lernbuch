<?php

use App\Models\ContentImportItem;
use App\Models\User;
use App\Support\NhapNoiDung\LuotNhap;
use Illuminate\Support\Facades\DB;

// Mục tự kiểm 16 (hoàn tác): trước khi xuất bản xoá nháp; sau khi xuất bản ẩn mục mới, trả mục sửa về bản trước.

beforeEach(function () {
    $this->seed();
    $this->nv = nhanVien('content_reviewer');
});

it('hoàn tác trước khi xuất bản: xoá đúng mọi dòng nháp và phần con, nguồn mới cũng mất, các bảng về đúng số ban đầu', function () {
    $truoc = demBangNoiDung();
    $luot = nhapLuot(luotMau(nguoi: $this->nv), $this->nv, false);
    expect(DB::table('content_sources')->where('code', 'tu-soan-a1-essen')->exists())->toBeTrue();

    LuotNhap::hoanTac($luot, $this->nv);
    $luot->refresh();

    expect($luot->status)->toBe('undone')
        ->and($luot->meta['hoan_tac'])->toEqual(['xoa' => 16, 'an' => 0, 'tra_ve' => 0, 'giu' => 0])
        ->and(DB::table('content_sources')->where('code', 'tu-soan-a1-essen')->exists())->toBeFalse()
        ->and(array_diff_assoc(demBangNoiDung(), $truoc))->toBe(['content_imports' => $truoc['content_imports'] + 1, 'content_import_items' => $truoc['content_import_items'] + 16])
        ->and(ContentImportItem::query()->where('import_id', $luot->id)->pluck('state')->unique()->values()->all())->toBe(['reverted'])
        ->and(dongNhatKy('nhap.hoan_tac')['subject_id'])->toBe($luot->id);

    expect(fn () => LuotNhap::hoanTac($luot, $this->nv))->toThrow(InvalidArgumentException::class);
});

it('dòng nháp đã bị đổi trạng thái bằng tay thì được giữ và đếm riêng', function () {
    $luot = nhapLuot(luotMau(nguoi: $this->nv), $this->nv, false);
    DB::table('cards')->where('card_key', 'de-milch')->update(['status' => 'in_review']);

    LuotNhap::hoanTac($luot, $this->nv);

    expect($luot->refresh()->meta['hoan_tac'])->toMatchArray(['xoa' => 15, 'giu' => 1])
        ->and(DB::table('cards')->where('card_key', 'de-milch')->value('status'))->toBe('in_review')
        ->and(DB::table('card_translations')->where('card_id', DB::table('cards')->where('card_key', 'de-milch')->value('id'))->exists())->toBeTrue()
        ->and(DB::table('content_sources')->where('code', 'tu-soan-a1-essen')->exists())->toBeTrue();
});

it('hoàn tác sau khi xuất bản: mục mới chuyển sang lưu trữ, người học không còn thấy; số đếm sẵn về 0', function () {
    $luot = nhapLuot(luotMau(nguoi: $this->nv), $this->nv);
    $id = (int) DB::table('cards')->where('card_key', 'de-apfel')->value('id');

    LuotNhap::hoanTac($luot, $this->nv);

    expect($luot->refresh()->meta['hoan_tac'])->toEqual(['xoa' => 0, 'an' => 15, 'tra_ve' => 0, 'giu' => 0])
        ->and(DB::table('cards')->where('card_key', 'like', 'de-%')->pluck('status')->unique()->all())->toBe(['archived'])
        ->and(DB::table('verbs')->where('infinitive', 'essen')->value('status'))->toBe('archived')
        ->and((int) DB::table('exercise_sets')->where('slug', 'a1-essen')->value('item_count'))->toBe(0);

    $this->actingAs(User::factory()->create())->getJson("/api/v1/the/{$id}")->assertNotFound();
});

it('hoàn tác một lượt sửa đã xuất bản: thẻ trở về đúng từng cột, nghĩa, câu ví dụ, dạng từ như trước', function () {
    nhapLuot(luotMau(nguoi: $this->nv), $this->nv);
    $id = (int) DB::table('cards')->where('card_key', 'de-apfel')->value('id');
    $chup = fn () => [
        (array) DB::table('cards')->where('id', $id)->first(['front', 'forms', 'note', 'extra', 'search_text', 'status', 'version', 'topic_id']),
        DB::table('card_translations')->where('card_id', $id)->orderBy('lang')->get(['lang', 'meaning'])->map(fn ($r) => (array) $r)->all(),
        DB::table('card_examples')->where('card_id', $id)->orderBy('sort')->get(['sort', 'sentence', 'translations'])->map(fn ($r) => (array) $r)->all(),
        DB::table('word_forms')->where('card_id', $id)->orderBy('form')->get(['form', 'kind'])->map(fn ($r) => (array) $r)->all(),
    ];
    $truoc = $chup();

    $sua = luotMau(function ($d) {
        $d->cards[0]->meanings->vi = ['táo tây'];
        $d->cards[0]->plural = 'die Äpfelchen';
        $d->cards[0]->examples[0]->de = 'Der Apfel ist rot.';
    }, $this->nv);
    nhapLuot($sua, $this->nv);
    expect($chup())->not->toBe($truoc);

    LuotNhap::hoanTac($sua, $this->nv);

    expect($sua->refresh()->meta['hoan_tac'])->toEqual(['xoa' => 0, 'an' => 0, 'tra_ve' => 1, 'giu' => 0])
        ->and($chup())->toBe($truoc);
});
