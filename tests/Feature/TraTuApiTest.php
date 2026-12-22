<?php

use App\Http\Controllers\Api\V1\TraTuController;
use App\Models\User;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

// Tra từ (mục tự kiểm 16): gõ không dấu ở 4 thứ tiếng; "zahlen" và "zählen" ra đúng thẻ, từ khớp đúng chữ đứng đầu.
// Tra chữ bấm trong câu, lịch sử tra (mục tự kiểm 8: không đụng được lịch sử của người khác).

beforeEach(function () {
    $this->seed();
});

/** @return list<string> */
function ketQuaTra(string $q): array
{
    return array_column(test()->getJson('/api/v1/tra-tu?q='.rawurlencode($q))->assertOk()->json('data'), 'front');
}

it('"zahlen" và "zählen": từ đúng từng chữ đứng đầu, rồi dạng khác (số nhiều), rồi từ gần giống', function () {
    (new NoiDungThuSeeder)->tao();
    $this->actingAs(User::factory()->create());

    $r = $this->getJson('/api/v1/tra-tu?q=zahlen')->assertOk();
    expect(array_column($r->json('data'), 'front'))->toBe(['zahlen', 'die Zahl', 'zählen'])
        ->and(array_column($r->json('data'), 'match'))->toBe(['exact', 'form', 'close'])
        ->and($r->json('meta'))->toBe(['total' => 3, 'limit' => 30]);

    expect(ketQuaTra('zählen'))->toBe(['zählen', 'zahlen', 'die Zahl'])
        ->and(ketQuaTra('Zählen'))->toBe(['zählen', 'zahlen', 'die Zahl'])
        ->and(ketQuaTra('die Zahl')[0])->toBe('die Zahl')
        ->and(ketQuaTra('zahl'))->toBe(['die Zahl', 'zahlen', 'zählen']);
});

it('gõ không dấu ở 4 thứ tiếng: Đức (ö → o hoặc oe), Việt, Anh, Trung; nghĩa trùng đứng trước nghĩa chứa', function () {
    (new NoiDungThuSeeder)->tao();
    $this->actingAs(User::factory()->create());

    expect(ketQuaTra('brotchen'))->toBe(['das Brötchen', 'Ich hätte gern zwei Brötchen.'])
        ->and(ketQuaTra('broetchen'))->toBe(['das Brötchen', 'Ich hätte gern zwei Brötchen.'])
        ->and(ketQuaTra('Brötchen')[0])->toBe('das Brötchen')
        ->and(ketQuaTra('banh mi'))->toBe(['das Brot', 'das Brötchen', 'Ich hätte gern zwei Brötchen.'])
        ->and(ketQuaTra('bánh mì'))->toBe(['das Brot', 'das Brötchen', 'Ich hätte gern zwei Brötchen.'])
        ->and(ketQuaTra('dem'))->toBe(['zählen'])
        ->and(ketQuaTra('bread'))->toBe(['das Brot', 'das Brötchen', 'Ich hätte gern zwei Brötchen.'])
        ->and(ketQuaTra('pay'))->toBe(['zahlen'])
        ->and(ketQuaTra('面包'))->toBe(['das Brot', 'das Brötchen'])
        ->and(ketQuaTra('甜'))->toBe(['süß'])
        ->and(ketQuaTra('suss'))->toBe(['süß'])
        ->and(ketQuaTra('dreissig'))->toBe(['dreißig']);
});

it('chữ quá ngắn, ký tự đại diện, thẻ nháp và thẻ riêng của người khác không ra', function () {
    $chu = User::factory()->create();
    (new NoiDungThuSeeder)->tao(chuTheRieng: $chu->id);
    $this->actingAs(User::factory()->create());

    expect(ketQuaTra('a'))->toBe([])
        ->and(ketQuaTra(''))->toBe([])
        ->and(ketQuaTra('%'))->toBe([])
        ->and(ketQuaTra('_'))->toBe([])
        ->and(ketQuaTra('teig'))->toBe([])
        ->and(ketQuaTra('hefezopf'))->toBe([]);
    $this->getJson('/api/v1/tra-tu')->assertOk()->assertJsonPath('data', []);
    $this->getJson('/api/v1/tra-tu?q='.str_repeat('a', 121))->assertStatus(422)->assertJsonValidationErrors('q');

    $this->actingAs($chu);
    expect(ketQuaTra('hefezopf'))->toBe(['der Hefezopf']);
});

it('kết quả có nghĩa, mạo từ tách riêng, sao của chính mình; tối đa 30 thẻ, kèm tổng số', function () {
    $m = (new NoiDungThuSeeder)->tao();
    $this->actingAs(User::factory()->create());
    $this->putJson('/api/v1/the/'.$m->the['das Brot'].'/so-tay', ['starred' => true]);

    $this->getJson('/api/v1/tra-tu?q=brot')->assertOk()
        ->assertJsonPath('data.0.front', 'das Brot')->assertJsonPath('data.0.article', 'das')->assertJsonPath('data.0.word', 'Brot')
        ->assertJsonPath('data.0.meanings.vi', 'bánh mì')->assertJsonPath('data.0.starred', true)->assertJsonPath('data.0.match', 'exact');

    // 40 thẻ cùng khớp: trả 30 thẻ đầu, tổng số vẫn đủ 40
    foreach (range(1, 40) as $i) {
        $m->themThe('t-so.v', "Einzelwort{$i}", 'other', null, 1, 1, 1, ['vi' => "từ thử {$i}"], ['lemma' => ["einzelwort{$i}"]]);
    }
    $r = $this->getJson('/api/v1/tra-tu?q=einzelwort')->assertOk();
    expect($r->json('data'))->toHaveCount(30)->and($r->json('meta.total'))->toBe(40);
});

it('bấm một chữ trong câu: đúng dạng (số nhiều, dạng chia), viết hoa đầu câu, dấu câu; không có thì rỗng', function () {
    (new NoiDungThuSeeder)->tao();
    $this->actingAs(User::factory()->create());
    $tra = fn (string $chu) => array_column($this->getJson('/api/v1/tra-chu?chu='.rawurlencode($chu))->assertOk()->json('data'), 'front');

    expect($tra('Brötchen,'))->toBe(['das Brötchen'])
        ->and($tra('Brote'))->toBe(['das Brot'])
        ->and($tra('backt'))->toBe(['backen'])
        ->and($tra('backst'))->toBe(['backen'])
        ->and($tra('Zahlen'))->toBe(['zahlen', 'die Zahl'])
        ->and($tra('süßer'))->toBe(['süß'])
        ->and($tra('Hund'))->toBe([])
        ->and($tra('...'))->toBe([]);
    $this->getJson('/api/v1/tra-chu')->assertStatus(422)->assertJsonValidationErrors('chu');
});

it('tra chữ gộp thẻ trùng: một mục cho mỗi từ, nghĩa hợp lại, thẻ đang học làm đại diện; khác mạo từ thì tách', function () {
    $m = (new NoiDungThuSeeder)->tao();
    $this->actingAs($user = User::factory()->create());
    $id = [];
    foreach ([['football, soccer', 'bóng đá'], ['Football', 'bóng đá'], ['football / soccer (a game, outdoors)', 'môn bóng đá']] as [$en, $vi]) {
        $id[] = $m->themThe('t-so.v', 'der Fußball', 'noun', null, 1, 1, 1, ['vi' => $vi, 'en' => $en], ['lemma' => ['fußball']], 'der');
    }
    $m->themThe('t-so.v', 'der See', 'noun', null, 1, 1, 1, ['vi' => 'hồ'], ['lemma' => ['see']], 'der');
    $m->themThe('t-so.v', 'die See', 'noun', null, 1, 1, 1, ['vi' => 'biển'], ['lemma' => ['see']], 'die');

    $r = $this->getJson('/api/v1/tra-chu?chu='.rawurlencode('Fußball'))->assertOk()->assertJsonCount(1, 'data');
    expect($r->json('data.0.id'))->toBe($id[0])
        ->and($r->json('data.0.card_ids'))->toBe($id)
        ->and($r->json('data.0.meanings.vi'))->toBe('bóng đá, môn bóng đá')
        ->and($r->json('data.0.meanings.en'))->toBe('football, soccer, soccer (a game, outdoors)')
        ->and($r->json('meta'))->toBe(['kind' => 'ok', 'lemma' => null, 'note' => null])
        ->and(array_column($this->getJson('/api/v1/tra-chu?chu=See')->json('data'), 'front'))->toBe(['der See', 'die See']);

    // Thẻ thứ ba đã có tiến độ: đánh sao và mở thẻ đi vào thẻ đó
    DB::table('card_progress')->insert(['user_id' => $user->id, 'card_id' => $id[2], 'box' => 2]);
    $this->getJson('/api/v1/tra-chu?chu='.rawurlencode('Fußball'))->assertJsonPath('data.0.id', $id[2])->assertJsonPath('data.0.card_ids', $id);
});

it('tra chữ ra từ gốc: bất quy tắc, giới từ gộp, biến cách, bảng động từ, đuôi tính từ', function () {
    $m = (new NoiDungThuSeeder)->tao();
    $m->taoLuyenTap();
    $this->actingAs(User::factory()->create());
    foreach (['sein' => 'verb', 'haben' => 'verb', 'mögen' => 'verb', 'weiß' => 'adj', 'wissen' => 'verb', 'in' => 'other', 'zu' => 'other', 'ein' => 'other', 'groß' => 'adj', 'lesen' => 'verb'] as $tu => $loai) {
        $m->themThe('t-so.v', $tu, $loai, null, 1, 1, 1, ['vi' => "nghĩa {$tu}"], ['lemma' => [$tu]]);
    }
    $m->themThe('t-so.v', 'der Müll', 'noun', null, 1, 1, 1, ['vi' => 'rác'], ['lemma' => ['müll']], 'der');
    $tra = function (string $chu, int $dauCau = 0): array {
        $r = $this->getJson('/api/v1/tra-chu?chu='.rawurlencode($chu)."&dau_cau={$dauCau}")->assertOk();

        return [array_column($r->json('data'), 'front'), $r->json('meta.lemma'), $r->json('meta.note')];
    };

    foreach (['bin', 'ist', 'war', 'Ist'] as $chu) {
        expect($tra($chu))->toBe([['sein'], 'sein', null], $chu);
    }
    expect($tra('hat'))->toBe([['haben'], 'haben', null])
        ->and($tra('möchte'))->toBe([['mögen'], 'mögen', null])
        ->and($tra('im'))->toBe([['in'], 'in', 'in + dem'])
        ->and($tra('zur'))->toBe([['zu'], 'zu', 'zu + der'])
        ->and($tra('einem'))->toBe([['ein'], 'ein', null])
        ->and($tra('weiß'))->toBe([['weiß', 'wissen'], null, null])
        ->and($tra('las'))->toBe([['lesen'], 'lesen', null])
        ->and($tra('lasen'))->toBe([['lesen'], 'lesen', null])
        ->and($tra('gelesen'))->toBe([['lesen'], 'lesen', null])
        ->and($tra('große'))->toBe([['groß'], 'groß', null])
        ->and($tra('Große', 1))->toBe([['groß'], 'groß', null])
        // Không có thẻ gốc vẫn cho biết dạng gộp
        ->and($tra('vom'))->toBe([[], 'von', 'von + dem'])
        // Họ người không phải tính từ biến cách của "Müll"; danh từ không nhận đuôi tính từ
        ->and($tra('Müller'))->toBe([[], null, null])
        ->and($tra('müller', 1))->toBe([[], null, null]);
});

it('tra chữ không có: viết hoa giữa câu có thể là tên riêng; đầu câu, viết thường, đã biết từ gốc thì không', function () {
    (new NoiDungThuSeeder)->tao();
    $this->actingAs(User::factory()->create());
    $kind = fn (string $q) => $this->getJson('/api/v1/tra-chu?chu='.$q)->assertOk()->json('meta.kind');

    expect($kind('Kreuzberg'))->toBe('name')
        ->and($kind('Kreuzberg&dau_cau=1'))->toBe('none')
        ->and($kind('kreuzberg'))->toBe('none')
        ->and($kind('Vom'))->toBe('none')
        ->and($kind('...'))->toBe('none')
        ->and($kind('Brot'))->toBe('ok');
    $this->getJson('/api/v1/tra-chu?chu=Brot&dau_cau=co')->assertStatus(422)->assertJsonValidationErrors('dau_cau');
});

it('app:do-tra-chu: đếm chữ của bài đã xuất bản theo cấp, in chữ thiếu; chưa có bài thì báo', function () {
    $this->artisan('app:do-tra-chu')->expectsOutputToContain('Chưa có bài đọc')->assertSuccessful();

    (new NoiDungThuSeeder)->tao();
    $bay = time();
    foreach ([['published', 'Das Brot ist gut. Kreuzberg ist xyzabc, xyzabc und Kreuzberg 12.'], ['draft', 'nhapnhap']] as $i => [$trangThai, $than]) {
        DB::table('reading_texts')->insert(['lang' => 'de', 'title' => "Bài {$i}", 'kind' => 'story', 'body' => $than, 'level' => 1, 'status' => $trangThai, 'created_at' => $bay, 'updated_at' => $bay]);
    }
    Artisan::call('app:do-tra-chu');
    $ra = Artisan::output();
    expect($ra)->toContain('A1')->toContain('xyzabc 2')->toContain('kreuzberg 1')->not->toContain('nhapnhap')->not->toContain('brot 1');
});

it('lịch sử tra: ghi khi mở thẻ, mới nhất trước, gộp lần tra lặp lại, chỉ giữ 100 mục', function () {
    $m = (new NoiDungThuSeeder)->tao();
    $this->actingAs($user = User::factory()->create());

    $this->postJson('/api/v1/tra-tu/lich-su', ['term' => 'zahlen', 'card_id' => $m->the['zahlen']])->assertCreated();
    $this->postJson('/api/v1/tra-tu/lich-su', ['term' => 'brot'])->assertCreated();
    $this->postJson('/api/v1/tra-tu/lich-su', ['term' => 'Brot'])->assertCreated();
    DB::table('search_history')->where('term', 'zahlen')->update(['created_at' => time() - 60]);

    $r = $this->getJson('/api/v1/tra-tu/lich-su')->assertOk();
    expect($r->json('data'))->toHaveCount(2)
        ->and($r->json('data.0'))->toMatchArray(['term' => 'Brot', 'card' => null])
        ->and($r->json('data.1'))->toMatchArray(['term' => 'zahlen', 'card' => ['id' => $m->the['zahlen'], 'front' => 'zahlen']]);

    foreach (range(1, TraTuController::LICH_SU_GIU + 5) as $i) {
        DB::table('search_history')->insert(['user_id' => $user->id, 'term' => "tu {$i}", 'created_at' => time() - 1000 + $i]);
    }
    $this->postJson('/api/v1/tra-tu/lich-su', ['term' => 'mehl', 'card_id' => $m->the['das Mehl']])->assertCreated();
    expect(DB::table('search_history')->where('user_id', $user->id)->count())->toBe(TraTuController::LICH_SU_GIU)
        ->and($this->getJson('/api/v1/tra-tu/lich-su')->json('data'))->toHaveCount(TraTuController::LICH_SU_HIEN)
        ->and($this->getJson('/api/v1/tra-tu/lich-su')->json('data.0.term'))->toBe('mehl');
});

it('lịch sử tra sai dữ liệu thì 422; thẻ không xem được thì không ghi', function () {
    $chu = User::factory()->create();
    $m = (new NoiDungThuSeeder)->tao(chuTheRieng: $chu->id);
    $this->actingAs(User::factory()->create());

    $this->postJson('/api/v1/tra-tu/lich-su', [])->assertStatus(422)->assertJsonValidationErrors('term');
    $this->postJson('/api/v1/tra-tu/lich-su', ['term' => str_repeat('a', 121)])->assertStatus(422)->assertJsonValidationErrors('term');
    $this->postJson('/api/v1/tra-tu/lich-su', ['term' => 'teig', 'card_id' => $m->the['der Teig']])->assertStatus(422)->assertJsonValidationErrors('card_id');
    $this->postJson('/api/v1/tra-tu/lich-su', ['term' => 'hefe', 'card_id' => $m->the['der Hefezopf']])->assertStatus(422)->assertJsonValidationErrors('card_id');
    expect(DB::table('search_history')->count())->toBe(0);
});

it('xoá lịch sử: chỉ mục của mình; mục của người khác thì 404 và vẫn còn (mục tự kiểm 8)', function () {
    (new NoiDungThuSeeder)->tao();
    $b = User::factory()->create();
    $this->actingAs($b)->postJson('/api/v1/tra-tu/lich-su', ['term' => 'của B'])->assertCreated();
    $idB = (int) DB::table('search_history')->where('user_id', $b->id)->value('id');

    $a = User::factory()->create();
    $this->actingAs($a);
    $idA = $this->postJson('/api/v1/tra-tu/lich-su', ['term' => 'của A'])->assertCreated()->json('data.id');
    $this->postJson('/api/v1/tra-tu/lich-su', ['term' => 'thứ hai'])->assertCreated();

    $this->getJson('/api/v1/tra-tu/lich-su')->assertJsonMissing(['term' => 'của B']);
    $this->deleteJson("/api/v1/tra-tu/lich-su/{$idB}")->assertStatus(404)->assertExactJson(['code' => 'khong_thay', 'message' => 'Không tìm thấy.']);
    $this->deleteJson("/api/v1/tra-tu/lich-su/{$idA}")->assertNoContent();
    $this->deleteJson("/api/v1/tra-tu/lich-su/{$idA}")->assertStatus(404);
    expect(DB::table('search_history')->where('user_id', $a->id)->pluck('term')->all())->toBe(['thứ hai']);

    $this->deleteJson('/api/v1/tra-tu/lich-su')->assertNoContent();
    expect(DB::table('search_history')->where('user_id', $a->id)->count())->toBe(0)
        ->and(DB::table('search_history')->where('id', $idB)->exists())->toBeTrue();
});

/** Tiến độ mẫu cho test lọc (G3 tuần 6): Brot đang học và đến hạn, Mehl đã thuộc, Brötchen tạm ngưng. */
function tienDoLoc(User $user, NoiDungThuSeeder $m): void
{
    $bay = time();
    DB::table('card_progress')->insert([
        ['user_id' => $user->id, 'card_id' => $m->the['das Brot'], 'box' => 2, 'due_at' => $bay - 86400, 'suspended_at' => null],
        ['user_id' => $user->id, 'card_id' => $m->the['das Mehl'], 'box' => 5, 'due_at' => $bay + 30 * 86400, 'suspended_at' => null],
        ['user_id' => $user->id, 'card_id' => $m->the['das Brötchen'], 'box' => 0, 'due_at' => null, 'suspended_at' => $bay],
    ]);
}

/** @return list<string> */
function traLoc(string $q, string $tienDo): array
{
    return array_column(test()->getJson('/api/v1/tra-tu?q='.rawurlencode($q).'&tien_do='.$tienDo)->assertOk()->json('data'), 'front');
}

it('lọc theo tiến độ: chưa học, đang học, đã thuộc, đến hạn; thẻ tạm ngưng không thuộc mục nào; giá trị lạ thì 422', function () {
    $m = (new NoiDungThuSeeder)->tao();
    $u = User::factory()->create();
    tienDoLoc($u, $m);
    $this->actingAs($u);

    expect(ketQuaTra('bro'))->toBe(['das Brot', 'das Brötchen', 'Ich hätte gern zwei Brötchen.'])
        ->and(traLoc('bro', 'chua-hoc'))->toBe(['Ich hätte gern zwei Brötchen.'])
        ->and(traLoc('bro', 'dang-hoc'))->toBe(['das Brot'])
        ->and(traLoc('bro', 'den-han'))->toBe(['das Brot'])
        ->and(traLoc('bro', 'da-thuoc'))->toBe([])
        ->and(traLoc('mehl', 'da-thuoc'))->toBe(['das Mehl'])
        ->and(traLoc('mehl', 'den-han'))->toBe([]);
    $this->getJson('/api/v1/tra-tu?q=bro&tien_do=dang-hoc')->assertJsonPath('meta', ['total' => 1, 'limit' => 30])
        ->assertJsonPath('data.0.box', 2);
    $this->getJson('/api/v1/tra-tu?q=bro&tien_do=thuoc')->assertStatus(422)->assertJsonValidationErrors('tien_do');

    // Tiến độ của người khác không làm lệch bộ lọc
    $this->actingAs(User::factory()->create());
    expect(traLoc('bro', 'chua-hoc'))->toBe(['das Brot', 'das Brötchen', 'Ich hätte gern zwei Brötchen.'])
        ->and(traLoc('bro', 'dang-hoc'))->toBe([]);
});

it('đến hạn tính theo múi giờ người học: cùng một lúc, người ở Việt Nam chưa đến hạn, người ở Los Angeles đã đến hạn', function () {
    $m = (new NoiDungThuSeeder)->tao();
    $this->travelTo(lucHoc('2026-03-01 20:00'));
    $vn = User::factory()->create(['timezone' => 'Asia/Ho_Chi_Minh']);
    $la = User::factory()->create(['timezone' => 'America/Los_Angeles']);
    $han = lucHoc('2026-03-02 03:00')->getTimestamp();   // sáng mai ở Việt Nam, trưa nay ở Los Angeles
    foreach ([$vn, $la] as $u) {
        DB::table('card_progress')->insert(['user_id' => $u->id, 'card_id' => $m->the['das Brot'], 'box' => 1, 'due_at' => $han]);
    }

    $this->actingAs($vn);
    expect(traLoc('brot', 'den-han'))->toBe([]);
    $this->actingAs($la);
    expect(traLoc('brot', 'den-han'))->toBe(['das Brot']);
});

it('gõ sai thì gợi ý tối đa 3 từ cùng chữ đầu; có kết quả, đang lọc, chữ lạ, nhiều từ thì không gợi ý', function () {
    $chu = User::factory()->create();
    (new NoiDungThuSeeder)->tao(chuTheRieng: $chu->id);
    $this->actingAs(User::factory()->create());
    $goiY = fn (string $q) => $this->getJson('/api/v1/tra-tu?q='.rawurlencode($q))->assertOk()->json('meta');

    expect($goiY('brotchn'))->toBe(['total' => 0, 'limit' => 30, 'suggestions' => ['Brötchen']])
        ->and($goiY('zalen')['suggestions'])->toBe(['zahlen', 'zählen'])
        ->and($goiY('bakken')['suggestions'])->toBe(['backen'])
        ->and($goiY('mehll')['suggestions'])->toBe(['Mehl'])
        ->and($goiY('acth')['suggestions'])->toBe(['acht'])
        ->and($goiY('die Mehll')['suggestions'])->toBe(['Mehl'])
        ->and($goiY('teigg'))->toBe(['total' => 0, 'limit' => 30])
        ->and($goiY('hefezopff'))->toBe(['total' => 0, 'limit' => 30])
        ->and($goiY('xyzabc'))->toBe(['total' => 0, 'limit' => 30])
        ->and($goiY('zwei brotchn'))->toBe(['total' => 0, 'limit' => 30])
        ->and($goiY('xq'))->toBe(['total' => 0, 'limit' => 30])
        ->and($goiY('brot'))->not->toHaveKey('suggestions');
    $this->getJson('/api/v1/tra-tu?q=brotchn&tien_do=chua-hoc')->assertOk()->assertJsonPath('meta', ['total' => 0, 'limit' => 30]);

    $this->actingAs($chu);
    expect($goiY('hefezopff')['suggestions'])->toBe(['Hefezopf']);
});
