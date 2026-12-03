<?php

use App\Models\ContentImport;
use App\Models\ContentImportItem;
use App\Models\User;
use App\Support\LuyenTap\BaiTap;
use App\Support\LuyenTap\ChamBaiTap;
use App\Support\NhapNoiDung\AnhXa;
use App\Support\NhapNoiDung\LuotNhap;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\DB;

// Mục tự kiểm 16 (nhập, duyệt, xuất bản): nội dung mới vào ở dạng nháp, người học chỉ thấy sau khi xuất bản.

beforeEach(function () {
    $this->seed();
    $this->nv = nhanVien('content_reviewer');
});

/** Id thẻ của lượt theo khoá trong file. */
function theCuaLuot(string $khoa): ?int
{
    $id = DB::table('cards')->where('card_key', $khoa)->whereNull('owner_user_id')->value('id');

    return $id !== null ? (int) $id : null;
}

/** Mọi đường xem nội dung của người học, gộp chữ trả về để tìm. */
function nguoiHocThay(User $hoc, ?int $the): array
{
    test()->actingAs($hoc);

    return [
        'the' => $the !== null ? test()->getJson("/api/v1/the/{$the}")->status() : 404,
        'chu_de' => (string) test()->getJson('/api/v1/chu-de?bo=vocab')->getContent(),
        'ngu_phap' => (string) test()->getJson('/api/v1/ngu-phap')->getContent(),
        'bai_tap' => (string) test()->getJson('/api/v1/bai-tap')->getContent(),
        'dong_tu' => test()->getJson('/api/v1/dong-tu?q=essen')->json('data'),
    ];
}

it('tải file mẫu: chờ duyệt, 16 mục đúng loại, có nhật ký; người học chưa thấy gì', function () {
    $luot = luotMau(nguoi: $this->nv);

    expect($luot->status)->toBe('checked')
        ->and($luot->kind)->toBe('json_v1')
        ->and($luot->file_hash)->toHaveLength(64)
        ->and(ContentImportItem::query()->where('import_id', $luot->id)->count())->toBe(16)
        ->and($luot->stats['card'])->toBe(['create' => 4, 'update' => 0, 'same' => 0])
        ->and($luot->meta['source']['code'])->toBe('tu-soan-a1-essen')
        ->and(dongNhatKy('nhap.tai_len')['actor_id'])->toBe($this->nv->id);
});

it('file lỗi: lượt "Có lỗi", không có mục, không thêm dòng nội dung nào; chép nguyên văn từ nguồn chưa có quyền bị chặn', function () {
    $truoc = demBangNoiDung();
    $luot = luotMau(fn ($d) => $d->cards[0]->level = 'A3', $this->nv);
    $chan = luotMau(function ($d) {
        $d->source->license = 'unknown';
        $d->cards[0]->examples[0]->origin = 'source';
    }, $this->nv);
    $khongJson = LuotNhap::taiLen($this->nv, 'x.json', '{ hỏng');

    expect($luot->status)->toBe('invalid')->and(array_column($luot->errors, 'code'))->toBe(['schema'])
        ->and($chan->status)->toBe('invalid')->and(array_column($chan->errors, 'code'))->toBe(['license'])
        ->and($khongJson->status)->toBe('invalid')->and(array_column($khongJson->errors, 'code'))->toBe(['json'])
        ->and(array_diff_assoc(demBangNoiDung(), $truoc))->toBe(['content_imports' => $truoc['content_imports'] + 3]);
});

it('duyệt rồi nhập: mọi dòng mới là nháp, người học chưa thấy; xuất bản: thấy đủ, đếm sẵn đúng, chấm bài đúng', function () {
    $hoc = User::factory()->create();
    $luot = nhapLuot(luotMau(nguoi: $this->nv), $this->nv, false);

    expect($luot->status)->toBe('imported')
        ->and(DB::table('cards')->where('card_key', 'like', 'de-%')->pluck('status')->unique()->all())->toBe(['draft'])
        ->and(DB::table('topics')->where('code', 'like', 'n%')->pluck('status')->unique()->all())->toBe(['draft'])
        ->and(DB::table('content_sources')->where('code', 'tu-soan-a1-essen')->value('commercial_use'))->toBe('allowed');
    $chua = nguoiHocThay($hoc, theCuaLuot('de-apfel'));
    expect($chua['the'])->toBe(404)
        ->and($chua['chu_de'])->not->toContain('a1-essen-fruehstueck-tu-vung')
        ->and($chua['ngu_phap'])->not->toContain('a1-artikel')
        ->and($chua['bai_tap'])->not->toContain('a1-essen')
        ->and($chua['dong_tu'])->toBe([]);

    test()->actingAs($this->nv, 'web');
    LuotNhap::xuatBan($luot, $this->nv);
    expect($luot->refresh()->status)->toBe('published');

    $thay = nguoiHocThay($hoc, $apfel = theCuaLuot('de-apfel'));
    expect($thay['the'])->toBe(200)
        ->and($thay['chu_de'])->toContain('a1-essen-fruehstueck-tu-vung')
        ->and($thay['ngu_phap'])->toContain('a1-artikel')
        ->and($thay['bai_tap'])->toContain('a1-essen')
        ->and(array_column($thay['dong_tu'], 'infinitive'))->toBe(['essen']);

    $the = $this->getJson("/api/v1/the/{$apfel}")->json('data');
    expect($the['front'])->toBe('der Apfel')
        ->and(json_encode($the, JSON_UNESCAPED_UNICODE))->toContain('quả táo')->toContain('Ich esse jeden Morgen einen Apfel.')
        ->and(array_column($this->getJson('/api/v1/tra-chu?chu=Äpfel')->json('data'), 'id'))->toContain($apfel);

    expect((int) DB::table('topics')->where('code', AnhXa::maChuDeNho('a1-essen-fruehstueck', 'vocab'))->value('card_count'))->toBe(3)
        ->and((int) DB::table('exercise_sets')->where('slug', 'a1-essen')->value('item_count'))->toBe(4);

    foreach (['a1-essen-1' => 'der', 'a1-essen-2' => 'möchte', 'a1-essen-3' => 'Wir möchten bestellen', 'a1-essen-4' => 'Kaufst du bitte Milch?'] as $sig => $dung) {
        $cau = BaiTap::cauCham(DB::table('exercises')->where('sig', $sig)->first());
        expect(ChamBaiTap::cham($cau, $dung))->toBe(2, $sig)->and(ChamBaiTap::cham($cau, 'sai hẳn'))->toBe(0, $sig);
    }

    foreach (['nhap.duyet', 'nhap.nhap'] as $viec) {
        expect((string) dongNhatKy($viec)['changes'])->not->toContain('quả táo');
    }
});

it('mục sửa chỉ áp dụng lúc xuất bản: phiên bản tăng, giữ bản trước; tải lại đúng file thì không thêm, không sửa gì', function () {
    nhapLuot(luotMau(nguoi: $this->nv), $this->nv);
    $id = theCuaLuot('de-apfel');

    $lai = luotMau(nguoi: $this->nv);
    expect($lai->status)->toBe('checked')
        ->and(collect($lai->stats)->sum(fn ($s) => $s['create'] + $s['update']))->toBe(0);
    LuotNhap::hoanTac($lai, $this->nv);

    $sua = luotMau(fn ($d) => $d->cards[0]->meanings->vi = ['táo tây'], $this->nv);
    expect($sua->stats['card'])->toBe(['create' => 0, 'update' => 1, 'same' => 3]);
    $sua = nhapLuot($sua, $this->nv, false);
    expect(DB::table('card_translations')->where('card_id', $id)->where('lang', 'vi')->value('meaning'))->toBe('quả táo');

    LuotNhap::xuatBan($sua, $this->nv);
    $m = ContentImportItem::query()->where('import_id', $sua->id)->where('item_key', 'de-apfel')->firstOrFail();
    expect(DB::table('card_translations')->where('card_id', $id)->where('lang', 'vi')->value('meaning'))->toBe('táo tây')
        ->and((int) DB::table('cards')->where('id', $id)->value('version'))->toBe(2)
        ->and($m->state)->toBe('applied')
        ->and(collect($m->before['dich'])->firstWhere('lang', 'vi')['meaning'])->toBe('quả táo')
        ->and(json_decode((string) dongNhatKy('nhap.xuat_ban')['changes'], true)['after'])->toBe(['status' => 'publishing'])
        ->and(dongNhatKy('nhap.xuat_ban')['subject_id'])->toBe($sua->id);
});

it('bỏ chọn ở bước duyệt: thẻ bỏ chọn không vào; chủ đề chỉ có thẻ bị bỏ chọn thì không tạo; bỏ hết thì không duyệt được', function () {
    $luot = luotMau(nguoi: $this->nv);
    $giu = ContentImportItem::query()->where('import_id', $luot->id)->whereNotIn('item_key', ['de-apfel', 'de-milch', 'de-broetchen'])->pluck('id')->all();
    LuotNhap::chonMuc($luot, $this->nv, $giu);
    nhapLuot($luot, $this->nv);

    expect(theCuaLuot('de-apfel'))->toBeNull()->and(theCuaLuot('de-bestellen'))->not->toBeNull()
        ->and(DB::table('topics')->where('code', AnhXa::maChuDeNho('a1-essen-fruehstueck', 'vocab'))->exists())->toBeFalse()
        ->and(DB::table('topics')->where('code', AnhXa::maChuDeNho('a1-essen', 'vocab'))->value('status'))->toBe('published');

    $khac = luotMau(fn ($d) => $d->source->code = 'nguon-khac', $this->nv);
    LuotNhap::chonMuc($khac, $this->nv, []);
    expect(fn () => LuotNhap::duyet($khac, $this->nv, LuotNhap::KIEM_DU))->toThrow(InvalidArgumentException::class, 'Không còn mục nào để nhận')
        ->and($khac->refresh()->status)->toBe('checked');
});

it('còn lượt dở cùng nguồn thì không tải được lượt mới; sai quyền, sai trạng thái thì từ chối, không đổi gì', function () {
    $luot = luotMau(nguoi: $this->nv);
    $so = ContentImport::query()->count();

    expect(fn () => luotMau(nguoi: $this->nv))->toThrow(InvalidArgumentException::class, "còn lượt nhập #{$luot->id}")
        ->and(ContentImport::query()->count())->toBe($so);

    $bienTap = nhanVien('content_editor');
    expect(fn () => LuotNhap::duyet($luot, $bienTap, LuotNhap::KIEM_DU))->toThrow(AuthorizationException::class)
        ->and(fn () => LuotNhap::taiLen(nhanVien('support'), 'x.json', '{}'))->toThrow(AuthorizationException::class)
        ->and(fn () => LuotNhap::xuatBan($luot, $this->nv))->toThrow(InvalidArgumentException::class)
        ->and(fn () => LuotNhap::nhap($luot, $this->nv))->toThrow(InvalidArgumentException::class)
        ->and($luot->refresh()->status)->toBe('checked');

    LuotNhap::duyet($luot, $this->nv, LuotNhap::KIEM_DU);
    LuotNhap::nhap($luot->refresh(), $this->nv);
    expect(fn () => LuotNhap::xuatBan($luot->refresh(), $bienTap))->toThrow(AuthorizationException::class)
        ->and($luot->refresh()->status)->toBe('imported');
});

it('job hỏng giữa chừng: lượt "Hỏng", không dòng nào được ghi; gỡ chỗ hỏng rồi bấm lại thì xong', function () {
    $luot = luotMau(nguoi: $this->nv);
    LuotNhap::duyet($luot, $this->nv, LuotNhap::KIEM_DU);
    // Một chủ đề mang đúng mã sẽ tạo xuất hiện sau bước chạy thử: lúc ghi trùng khoá, cả bước phải lùi lại
    DB::table('topics')->insert(['lang' => 'de', 'depth' => 3, 'collection' => 'vocab', 'code' => AnhXa::maChuDeNho('a1-essen', 'vocab'), 'slug' => 'chen-ngang', 'name_vi' => 'x', 'created_at' => 1]);
    $truoc = demBangNoiDung();

    LuotNhap::nhap($luot->refresh(), $this->nv);
    $luot->refresh();
    expect($luot->status)->toBe('failed')
        ->and($luot->meta['buoc_hong'])->toBe('nhap')
        ->and(collect($luot->errors)->pluck('code')->all())->toBe(['job'])
        ->and(theCuaLuot('de-apfel'))->toBeNull()
        ->and(array_diff_assoc(demBangNoiDung(), $truoc))->toBe([])
        ->and(LuotNhap::duocBam($luot, 'nhap'))->toBeTrue()
        ->and(LuotNhap::duocBam($luot, 'xuat_ban'))->toBeFalse();

    DB::table('topics')->where('slug', 'chen-ngang')->delete();
    LuotNhap::nhap($luot, $this->nv);
    expect($luot->refresh()->status)->toBe('imported')->and(theCuaLuot('de-apfel'))->not->toBeNull();
});
