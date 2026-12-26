<?php

use App\Models\User;
use App\Support\Ai\CaiDatAi;
use App\Support\Ai\GiaiThichTu;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Sleep;

// Lời giải thích từ của AI lưu một lần cho mọi người (người dùng 26/12/2026, docs/viec-giai-thich-chung.md): người đầu tiên bấm thì AI viết
// và máy chủ cất lại; từ đó ai mở thẻ cũng xem được, không hỏi AI, không trừ lượt, kể cả người chưa bật AI.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao();
    batAi();
    $this->brot = theMau('das Brot');
});

/** Người học chưa dùng AI: ngoài danh sách thử, chưa khai ngày sinh, chưa đồng ý (khối ai là hidden). */
function nguoiKhongAi(string $tieng = 'vi'): User
{
    return User::factory()->create(['ui_locale' => $tieng]);
}

/** Ghi thẳng một bản đã lưu, như GiaiThichTu ghi. @param array<string, mixed> $doi */
function banDaLuu(int $the, string $tu, string $nghia, array $doi = []): int
{
    $noiDung = ['meaning' => 'Nghĩa đã lưu.', 'usage' => 'Cách dùng đã lưu.', 'examples' => [['de' => 'Ich kaufe Brot.', 'vi' => 'Tôi mua bánh mì.']], 'common_mistakes' => ['Quên mạo từ.']];

    return (int) DB::table('card_ai_explanations')->insertGetId($doi + [
        'card_id' => $the, 'lang' => 'vi', 'content' => json_encode($noiDung, JSON_UNESCAPED_UNICODE), 'src_hash' => GiaiThichTu::khoaNguon($tu, $nghia),
        'created_at' => now()->getTimestamp(), 'updated_at' => now()->getTimestamp(),
    ]);
}

it('người đầu tiên bấm: lưu một dòng, không ghi ai đã bấm', function () {
    $user = nguoiHocAi();
    $this->actingAs($user);
    $r = giaiThich($this->brot)->assertOk()->assertJsonPath('meta.cached', false)->assertJsonPath('meta.used', 1)->assertJsonPath('data.reviewed', false);

    $d = DB::table('card_ai_explanations')->sole();
    $luot = DB::table('ai_requests')->sole();
    expect((int) $d->card_id)->toBe($this->brot)
        ->and($d->lang)->toBe('vi')
        ->and(json_decode((string) $d->content, true))->toEqual(collect($r->json('data'))->except(['id', 'reviewed'])->all())
        ->and($r->json('data.id'))->toBe((int) $d->id)
        ->and($d->src_hash)->toBe(GiaiThichTu::khoaNguon('das Brot', 'bánh mì'))
        ->and($d->cache_hash)->toBe(DB::table('ai_cache')->value('hash'))
        ->and($d->model)->toBe($luot->model)
        ->and((int) $d->prompt_id)->toBe((int) $luot->prompt_id)
        ->and($d->created_by)->toBeNull()->and($d->updated_by)->toBeNull()->and($d->reviewed_at)->toBeNull()
        // Không cột nào trỏ về lượt hỏi hay người hỏi
        ->and(array_keys((array) $d))->not->toContain('user_id')->not->toContain('ai_request_id');
});

it('bấm lần sau, kể cả người chưa dùng AI: có ngay bản đã lưu, không hỏi AI, không ghi nhật ký AI, không trừ lượt', function () {
    $this->actingAs(nguoiHocAi());
    $mot = giaiThich($this->brot)->assertOk()->json('data');
    // Bộ nhớ đệm AI hết hạn hay bị dọn cũng không sao: bản lưu nằm ở bảng riêng
    DB::table('ai_cache')->delete();

    $this->actingAs($khac = nguoiKhongAi());
    $this->getJson('/api/v1/toi')->assertJsonPath('data.ai', ['state' => 'hidden']);
    $hai = giaiThich($this->brot)->assertOk()->assertJsonPath('meta.cached', true)->assertJsonPath('meta.used', 0)->json('data');

    expect($hai)->toBe($mot)
        ->and(aiGia()->daNhan)->toHaveCount(1)
        ->and(DB::table('ai_requests')->where('user_id', $khac->id)->count())->toBe(0);

    // AI tắt hẳn: từ đã có lời giải thích vẫn xem được, từ chưa có thì báo như trước
    CaiDatAi::luu(['enabled' => false], null);
    giaiThich($this->brot)->assertOk()->assertJsonPath('data.meaning', $mot['meaning']);
    giaiThich(theMau('das Mehl'))->assertStatus(503)->assertJson(['code' => 'ai_tam_tat']);
});

it('trang thẻ có ai_explain cho mọi người khi đã có bản lưu; chưa có thì không có khoá', function () {
    $this->actingAs($khac = nguoiKhongAi());
    expect($this->getJson("/api/v1/the/{$this->brot}")->assertOk()->json('data'))->not->toHaveKey('ai_explain');

    $this->actingAs(nguoiHocAi());
    $kq = giaiThich($this->brot)->assertOk()->json('data');

    $this->actingAs($khac);
    expect($this->getJson("/api/v1/the/{$this->brot}")->assertOk()->json('data.ai_explain'))->toBe($kq)
        ->and(array_keys($kq))->toBe(['id', 'meaning', 'usage', 'examples', 'common_mistakes', 'reviewed'])
        ->and($this->getJson('/api/v1/the/'.theMau('das Mehl'))->json('data'))->not->toHaveKey('ai_explain');
});

it('mỗi tiếng giao diện một bản: bản tiếng Việt không hiện ở giao diện tiếng Anh', function () {
    $this->actingAs(nguoiHocAi());
    giaiThich($this->brot)->assertOk();

    $this->actingAs(nguoiHocAi(['ui_locale' => 'en']));
    expect($this->getJson("/api/v1/the/{$this->brot}")->json('data'))->not->toHaveKey('ai_explain');
    aiGia()->kich([json_encode(['meaning' => 'Bread in general.', 'usage' => '', 'examples' => [], 'common_mistakes' => []])]);
    giaiThich($this->brot)->assertOk()->assertJsonPath('meta.cached', false)->assertJsonPath('data.meaning', 'Bread in general.');

    $this->getJson("/api/v1/the/{$this->brot}")->assertJsonPath('data.ai_explain.meaning', 'Bread in general.');
    $this->actingAs(nguoiKhongAi());
    $this->getJson("/api/v1/the/{$this->brot}")->assertJsonPath('data.ai_explain.meaning', 'Nghĩa của das Brot (AI giả).');
    expect(DB::table('card_ai_explanations')->orderBy('lang')->pluck('lang')->all())->toBe(['en', 'vi']);
});

it('thẻ đổi nghĩa hay đổi từ: bản chưa duyệt hết hiệu lực, bấm lại thì viết bản mới đè lên; bản đã duyệt thì giữ', function () {
    $this->actingAs(nguoiHocAi());
    giaiThich($this->brot)->assertOk();
    DB::table('card_translations')->where('card_id', $this->brot)->where('lang', 'vi')->update(['meaning' => 'bánh mì ổ lớn']);

    expect($this->getJson("/api/v1/the/{$this->brot}")->json('data'))->not->toHaveKey('ai_explain');
    aiGia()->kich([json_encode(['meaning' => 'Bản viết lại.', 'usage' => '', 'examples' => [], 'common_mistakes' => []])]);
    giaiThich($this->brot)->assertOk()->assertJsonPath('meta.cached', false)->assertJsonPath('data.meaning', 'Bản viết lại.');
    expect(DB::table('card_ai_explanations')->count())->toBe(1)
        ->and(aiGia()->daNhan[1]->thamSo['meaning'])->toBe('bánh mì ổ lớn');

    // Sửa nghĩa tiếng Anh thì bản tiếng Việt không bị ảnh hưởng
    DB::table('card_translations')->where('card_id', $this->brot)->where('lang', 'en')->update(['meaning' => 'loaf']);
    $this->getJson("/api/v1/the/{$this->brot}")->assertJsonPath('data.ai_explain.meaning', 'Bản viết lại.');

    DB::table('card_ai_explanations')->update(['reviewed_at' => now()->getTimestamp()]);
    DB::table('cards')->where('id', $this->brot)->update(['front' => 'das Brot (Pl.)']);
    $this->getJson("/api/v1/the/{$this->brot}")->assertJsonPath('data.ai_explain.meaning', 'Bản viết lại.')->assertJsonPath('data.ai_explain.reviewed', true);
    giaiThich($this->brot)->assertOk()->assertJsonPath('meta.cached', true)->assertJsonPath('data.reviewed', true);
    expect(aiGia()->daNhan)->toHaveCount(2);
});

it('AI trả hỏng hay lỗi: không lưu gì, người sau bấm thì hỏi lại', function () {
    $this->actingAs(nguoiHocAi());
    aiGia()->kich(['không phải json']);
    giaiThich($this->brot)->assertStatus(502);
    expect(DB::table('card_ai_explanations')->count())->toBe(0)
        ->and($this->getJson("/api/v1/the/{$this->brot}")->json('data'))->not->toHaveKey('ai_explain');

    giaiThich($this->brot)->assertOk()->assertJsonPath('meta.cached', false);
    expect(DB::table('card_ai_explanations')->count())->toBe(1);
});

it('dòng đã lưu mà nội dung hỏng thì coi như chưa có: trang thẻ vẫn mở được, bấm lại thì ghi đè', function (string $hong) {
    banDaLuu($this->brot, 'das Brot', 'bánh mì', ['content' => $hong]);
    $this->actingAs(nguoiHocAi());

    expect($this->getJson("/api/v1/the/{$this->brot}")->assertOk()->json('data'))->not->toHaveKey('ai_explain');
    giaiThich($this->brot)->assertOk()->assertJsonPath('meta.cached', false);
    expect(DB::table('card_ai_explanations')->count())->toBe(1);
    $this->getJson("/api/v1/the/{$this->brot}")->assertJsonPath('data.ai_explain.meaning', 'Nghĩa của das Brot (AI giả).');
})->with(['thiếu phần' => '{"meaning":"x"}', 'nghĩa rỗng' => '{"meaning":"","usage":"","examples":[],"common_mistakes":[]}', 'sai kiểu' => '[]']);

it('hai người bấm cùng lúc: người sau chờ rồi dùng bản của người trước, không hỏi AI lần hai', function () {
    $nguoiTruoc = Cache::lock('ai:giai-thich:vi:'.$this->brot, 60);
    expect($nguoiTruoc->get())->toBeTrue();
    Sleep::fake();
    Sleep::whenFakingSleep(function () use ($nguoiTruoc) {
        banDaLuu($this->brot, 'das Brot', 'bánh mì');
        $nguoiTruoc->release();
    });

    $this->actingAs(nguoiHocAi());
    giaiThich($this->brot)->assertOk()->assertJsonPath('meta.cached', true)->assertJsonPath('data.meaning', 'Nghĩa đã lưu.');
    expect(aiGia()->daNhan)->toBe([])->and(DB::table('ai_requests')->count())->toBe(0)
        // Khoá đã nhả: lượt sau không phải chờ
        ->and(Cache::lock('ai:giai-thich:vi:'.$this->brot, 60)->get())->toBeTrue();
});

it('người trước hỏi quá lâu: hết giờ chờ thì tự hỏi, không báo lỗi', function () {
    expect(Cache::lock('ai:giai-thich:vi:'.$this->brot, 600)->get())->toBeTrue();
    Sleep::fake(syncWithCarbon: true);

    $this->actingAs(nguoiHocAi());
    giaiThich($this->brot)->assertOk()->assertJsonPath('meta.cached', false);
    expect(aiGia()->daNhan)->toHaveCount(1)->and(DB::table('card_ai_explanations')->count())->toBe(1);
});

it('phiên học: thẻ đã có lời giải thích thì ai_explained, không kèm nội dung; số truy vấn không đổi theo số bản lưu', function () {
    $this->actingAs(nguoiKhongAi());
    $phien = fn () => collect($this->postJson('/api/v1/hoc/phien', ['mode' => 'flashcard', 'topic' => 'banh-mi-tu-vung'])->assertCreated()->json('data.cards'))->keyBy('id');
    DB::flushQueryLog();
    DB::enableQueryLog();
    $truoc = $phien();
    $soTruoc = count(DB::getQueryLog());
    expect($truoc)->toHaveKey($this->brot)->and($truoc->pluck('ai_explained')->filter()->all())->toBe([]);

    banDaLuu($this->brot, 'das Brot', 'bánh mì');
    banDaLuu(theMau('das Brötchen'), 'das Brötchen', 'nghĩa đã đổi từ lúc AI viết');
    DB::flushQueryLog();
    $sau = $phien();
    $soSau = count(DB::getQueryLog());
    DB::disableQueryLog();

    expect($sau[$this->brot]['ai_explained'])->toBeTrue()
        ->and($sau[$this->brot])->not->toHaveKey('ai_explain')
        ->and($sau[theMau('das Brötchen')])->not->toHaveKey('ai_explained')
        ->and($soSau)->toBeLessThanOrEqual($soTruoc);
});

it('thẻ tự viết không có lời giải thích AI, kể cả khi có dòng lạ trong bảng', function () {
    $chu = nguoiHocAi();
    $this->m->themThe('t-banh.v', 'die Brezel', 'noun', 'die Brezeln', 1, 1, 1, ['vi' => 'bánh xoắn'], [], 'die', chu: $chu->id);
    banDaLuu(theMau('die Brezel'), 'die Brezel', 'bánh xoắn');
    $this->actingAs($chu);

    expect($this->getJson('/api/v1/the/'.theMau('die Brezel'))->assertOk()->json('data'))->not->toHaveKey('ai_explain');
    giaiThich(theMau('die Brezel'))->assertNotFound();
});

it('báo lỗi lời giải thích AI: gắn đúng dòng; dòng không có hay của thẻ nháp thì 404', function () {
    $this->actingAs($user = nguoiKhongAi());
    $ma = banDaLuu($this->brot, 'das Brot', 'bánh mì');
    $nhap = banDaLuu(theMau('der Teig'), 'der Teig', 'bột nhào');
    $gui = fn (int $ma) => $this->postJson('/api/v1/bao-loi', ['target_type' => 'card_ai', 'target_id' => $ma, 'reason' => 'wrong_meaning']);

    $id = $gui($ma)->assertCreated()->json('data.id');
    expect(DB::table('content_reports')->where('id', $id)->first(['user_id', 'target_type', 'target_id']))
        ->toEqual((object) ['user_id' => $user->id, 'target_type' => 'card_ai', 'target_id' => $ma]);
    $gui($nhap)->assertNotFound();
    $gui(999999)->assertNotFound();
});

it('bộ tạo giọng đọc gom cả câu ví dụ trong lời giải thích đã lưu, bỏ câu của thẻ nháp và dòng hỏng', function () {
    banDaLuu($this->brot, 'das Brot', 'bánh mì');
    banDaLuu(theMau('der Teig'), 'der Teig', 'bột nhào', ['content' => json_encode(['examples' => [['de' => 'Der Teig ruht.', 'vi' => 'x']]])]);
    banDaLuu(theMau('das Mehl'), 'das Mehl', 'bột mì', ['content' => '{"examples":"hỏng"}']);

    expect(Artisan::call('app:giong-xuat'))->toBe(0);
    expect(Artisan::output())->toContain('{"k":"cau","t":"Ich kaufe Brot."}')->not->toContain('Der Teig ruht.');
});
