<?php

use App\Models\User;
use App\Support\NoiDung;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G3 tuần 6, mục tự kiểm 1–3: tóm tắt thẻ có ba dạng chính của động từ (stems), sắc thái (register), mức thuộc (box).
// Ba khoá chỉ có khi áp dụng, để danh sách cũ không đổi.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao()->taoLuyenTap();
});

/** @return array<int, array<string, mixed>> tóm tắt của các thẻ, theo id */
function tomTatMoRong(User $user, array $ids): array
{
    $dong = NoiDung::cacThe($user)->whereIn('cards.id', $ids)->get(NoiDung::cotTomTat());

    return collect(NoiDung::tomTat($dong, $user))->keyBy('id')->all();
}

function dongTuThu(string $nguyenMau, ?int $the = null, array $doi = []): int
{
    $bay = time();

    return (int) DB::table('verbs')->insertGetId([
        'lang' => 'de', 'card_id' => $the, 'infinitive' => $nguyenMau, 'level' => 1, 'is_separable' => 0, 'auxiliary' => 'haben',
        'form_du' => 'x', 'form_er' => 'er-'.$nguyenMau, 'preterite' => 'prat-'.$nguyenMau, 'perfect' => 'hat '.$nguyenMau,
        'status' => 'published', 'created_at' => $bay, 'updated_at' => $bay, ...$doi,
    ]);
}

it('ba dạng chính: nối bằng card_id; thẻ tách được khớp nguyên mẫu; "sich" ở thẻ hay ở động từ vẫn khớp', function () {
    $m = $this->m;
    $u = User::factory()->create();
    $anrufen = $m->themThe('t-so.v', 'anrufen', 'sepverb', null, 1, 1, 1, ['vi' => 'gọi điện'], ['lemma' => ['anrufen']]);
    $sichLesen = $m->themThe('t-so.v', 'sich lesen', 'verb', null, 1, 1, 1, ['vi' => 'đọc (thử)']);
    $freuen = $m->themThe('t-so.v', 'freuen', 'verb', null, 1, 1, 1, ['vi' => 'vui']);
    dongTuThu('sich freuen');

    $t = tomTatMoRong($u, [$m->the['backen'], $anrufen, $sichLesen, $freuen, $m->the['zahlen'], $m->the['das Brot']]);

    expect($t[$m->the['backen']]['stems'])->toBe(['er' => 'backt', 'prat' => 'backte', 'perf' => 'hat gebacken'])
        ->and($t[$m->the['backen']]['forms'])->toBe('er backt · hat gebacken')
        ->and($t[$anrufen]['stems'])->toBe(['er' => 'ruft an', 'prat' => 'rief an', 'perf' => 'hat angerufen'])
        ->and($t[$sichLesen]['stems'])->toBe(['er' => 'liest', 'prat' => 'las', 'perf' => 'hat gelesen'])
        ->and($t[$freuen]['stems'])->toBe(['er' => 'er-sich freuen', 'prat' => 'prat-sich freuen', 'perf' => 'hat sich freuen'])
        ->and($t[$m->the['zahlen']])->not->toHaveKey('stems')
        ->and($t[$m->the['das Brot']])->not->toHaveKey('stems');

    // Trang thẻ: thẻ khớp nguyên mẫu cũng có bảng động từ; thẻ đã nối vẫn như cũ
    $this->actingAs($u)->getJson('/api/v1/the/'.$anrufen)->assertOk()
        ->assertJsonPath('data.verb.infinitive', 'anrufen')->assertJsonPath('data.verb.is_separable', true)->assertJsonPath('data.verb.conjugation', null)
        ->assertJsonPath('data.stems.perf', 'hat angerufen');
    $this->getJson('/api/v1/the/'.$m->the['backen'])->assertOk()
        ->assertJsonPath('data.verb.conjugation.pres', ['backe', 'backst', 'backt', 'backen', 'backt', 'backen']);
    $this->getJson('/api/v1/tra-tu?q=anrufen')->assertOk()->assertJsonPath('data.0.stems.er', 'ruft an');
});

it('không có ba dạng: loại từ khác trùng tên, động từ nháp hay đã xoá, thiếu Perfekt; thiếu er hay Präteritum thì null', function () {
    $m = $this->m;
    $u = User::factory()->create();
    $danhTu = $m->themThe('t-so.v', 'Lesen', 'noun', null, 1, 1, 1, ['vi' => 'việc đọc']);
    $anrufen = $m->themThe('t-so.v', 'anrufen', 'sepverb', null, 1, 1, 1, ['vi' => 'gọi điện']);
    $schwimmen = $m->themThe('t-so.v', 'schwimmen', 'verb', null, 1, 1, 1, ['vi' => 'bơi']);
    $gehen = $m->themThe('t-so.v', 'gehen', 'verb', null, 1, 1, 1, ['vi' => 'đi']);
    $kochen = $m->themThe('t-so.v', 'kochen', 'verb', null, 1, 1, 1, ['vi' => 'nấu']);
    dongTuThu('schwimmen', doi: ['perfect' => '']);
    dongTuThu('gehen', doi: ['form_er' => null, 'preterite' => '', 'perfect' => 'ist gegangen']);
    dongTuThu('kochen', doi: ['deleted_at' => time()]);
    DB::table('verbs')->where('infinitive', 'anrufen')->update(['status' => 'draft']);

    $t = tomTatMoRong($u, [$danhTu, $anrufen, $schwimmen, $gehen, $kochen]);

    expect($t[$danhTu])->not->toHaveKey('stems')
        ->and($t[$anrufen])->not->toHaveKey('stems')
        ->and($t[$schwimmen])->not->toHaveKey('stems')
        ->and($t[$kochen])->not->toHaveKey('stems')
        ->and($t[$gehen]['stems'])->toBe(['er' => null, 'prat' => null, 'perf' => 'ist gegangen']);
    $this->actingAs($u)->getJson('/api/v1/the/'.$danhTu)->assertOk()->assertJsonPath('data.verb', null);
});

it('sắc thái: Trang trọng, Thân mật (không kể hoa thường, khoảng trắng) ra mã; chữ lạ, extra hỏng hay là danh sách thì không có', function () {
    $m = $this->m;
    $u = User::factory()->create();
    $than = $m->themThe('t-so.v', 'Na?', 'phrase', null, 1, 1, 1, ['vi' => 'Sao?'], extra: ['register' => '  thân MẬT ']);
    $la = $m->themThe('t-so.v', 'Krass!', 'slang', null, 1, 1, 1, ['vi' => 'Ghê!'], extra: ['register' => 'Khẩu ngữ']);
    $ds = $m->themThe('t-so.v', 'Hallo', 'phrase', null, 1, 1, 1, ['vi' => 'Xin chào'], extra: ['Hallo!', 'Hi!']);
    $trang = $m->the['Ich hätte gern zwei Brötchen.'];

    $t = tomTatMoRong($u, [$than, $la, $ds, $trang, $m->the['das Brot']]);

    expect($t[$trang]['register'])->toBe('formal')
        ->and($t[$than]['register'])->toBe('informal')
        ->and($t[$la])->not->toHaveKey('register')
        ->and($t[$ds])->not->toHaveKey('register')
        ->and($t[$m->the['das Brot']])->not->toHaveKey('register')
        ->and($t[$trang])->not->toHaveKey('extra')
        ->and(NoiDung::sacThai('{hỏng'))->toBeNull()
        ->and(NoiDung::sacThai('"Trang trọng"'))->toBeNull()
        ->and(NoiDung::sacThai('{"register": 5}'))->toBeNull()
        ->and(NoiDung::sacThai(null))->toBeNull();

    $this->actingAs($u)->getJson('/api/v1/tra-tu?q='.rawurlencode('hätte gern'))->assertOk()->assertJsonPath('data.0.register', 'formal');
    $this->getJson('/api/v1/the/'.$trang)->assertOk()->assertJsonPath('data.register', 'formal')->assertJsonPath('data.extra.register', 'Trang trọng');
});

it('mức thuộc: chỉ thẻ đã học và không tạm ngưng; tiến độ của người khác không lộ sang', function () {
    $m = $this->m;
    [$a, $b] = [User::factory()->create(), User::factory()->create()];
    $bay = time();
    DB::table('card_progress')->insert([
        ['user_id' => $a->id, 'card_id' => $m->the['das Brot'], 'box' => 2, 'due_at' => $bay, 'suspended_at' => null],
        ['user_id' => $a->id, 'card_id' => $m->the['das Mehl'], 'box' => 5, 'due_at' => $bay, 'suspended_at' => $bay],
        ['user_id' => $a->id, 'card_id' => $m->the['das Brötchen'], 'box' => 0, 'due_at' => null, 'suspended_at' => null],
    ]);
    $ids = [$m->the['das Brot'], $m->the['das Mehl'], $m->the['das Brötchen']];

    $ta = tomTatMoRong($a, $ids);
    $tb = tomTatMoRong($b, $ids);

    expect($ta[$m->the['das Brot']]['box'])->toBe(2)
        ->and($ta[$m->the['das Mehl']])->not->toHaveKey('box')
        ->and($ta[$m->the['das Brötchen']])->not->toHaveKey('box')
        ->and(collect($tb)->filter(fn ($t) => array_key_exists('box', $t))->all())->toBe([]);
});

it('Đức–Anh đợt 1: tóm tắt có ipa khi extra có; không có, rỗng, hỏng thì không có khoá', function () {
    $m = $this->m;
    $u = User::factory()->create();
    $co = $m->themThe('t-so.v', 'die Tafel', 'noun', null, 1, 1, 1, ['en' => 'board'], extra: ['ipa' => ' ˈtaːfl̩ ', 'collocations' => ['an die Tafel schreiben']]);
    $rong = $m->themThe('t-so.v', 'das Heft', 'noun', null, 1, 1, 1, ['en' => 'exercise book'], extra: ['ipa' => '  ']);
    $t = tomTatMoRong($u, [$co, $rong, $m->the['das Brot']]);

    expect($t[$co]['ipa'])->toBe('ˈtaːfl̩')->and($t[$co])->not->toHaveKey('extra')
        ->and($t[$rong])->not->toHaveKey('ipa')->and($t[$m->the['das Brot']])->not->toHaveKey('ipa')
        ->and(NoiDung::ipa('{hỏng'))->toBeNull()->and(NoiDung::ipa('["a"]'))->toBeNull()->and(NoiDung::ipa(null))->toBeNull();
    $this->actingAs($u)->getJson('/api/v1/the/'.$co)->assertOk()->assertJsonPath('data.extra.collocations.0', 'an die Tafel schreiben');
});
