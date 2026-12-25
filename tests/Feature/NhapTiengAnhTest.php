<?php

use App\Models\ContentImportItem;
use App\Models\User;
use App\Support\NhapNoiDung\LuotNhap;
use Illuminate\Support\Facades\DB;

// Đức–Anh đợt 1b (docs/viec-de-en-dot-1b.md mục 5): file lernbuch-import chỉ có tiếng Anh (base_lang en) đi hết sáu bước;
// nhập đè lên thẻ, động từ đã có tiếng Việt không xoá tiếng Việt; bài ngữ pháp, bộ bài tập tách theo tiếng gốc.

beforeEach(function () {
    $this->seed();
    $this->nv = nhanVien('content_reviewer');
});

function idThe(string $khoa): int
{
    return (int) DB::table('cards')->where('card_key', $khoa)->whereNull('owner_user_id')->value('id');
}

it('file mẫu tiếng Anh: chạy thử toàn tạo mới; xuất bản ghi đúng tiếng Anh ở mọi bảng; nhập lại thì giữ nguyên', function () {
    $luot = luotMau(nguoi: $this->nv, mau: 'en');
    expect($luot->status)->toBe('checked')
        ->and(collect($luot->stats)->sum(fn ($s) => $s['update'] + $s['same']))->toBe(0);
    nhapLuot($luot, $this->nv);

    $kaffee = idThe('de-kaffee-en');
    expect(DB::table('card_translations')->where('card_id', $kaffee)->pluck('lang')->all())->toBe(['en'])
        ->and(DB::table('card_translations')->where('card_id', $kaffee)->first())->toMatchObject(['meaning' => 'coffee'])
        ->and(DB::table('card_translations')->where('card_id', $kaffee)->value('note'))->toStartWith('The usual hot drink')
        ->and(DB::table('cards')->where('id', $kaffee)->value('note'))->toStartWith('In a café')
        ->and(json_decode((string) DB::table('card_examples')->where('card_id', $kaffee)->value('translations'), true))->toBe(['en' => 'In the morning I drink a coffee.']);

    $chuDe = DB::table('topics')->where('slug', 'a1-trinken-en')->first();
    expect($chuDe)->toMatchObject(['name_vi' => 'Drinks', 'name_en' => 'Drinks', 'status' => 'published']);

    $bai = DB::table('grammar_lessons')->where('slug', 'a1-akkusativ-en')->first();
    expect($bai)->toMatchObject(['base_lang' => 'en', 'title' => 'The accusative after möchten and trinken', 'status' => 'published'])
        ->and(collect(json_decode((string) $bai->blocks, true))->firstWhere('t', 'ex'))->toEqual(['t' => 'ex', 'x' => 'Ich möchte einen Kaffee.', 'L' => ['en' => 'I would like a coffee.']])
        ->and(DB::table('grammar_chapters')->where('id', $bai->chapter_id)->first())->toMatchObject(['name_vi' => 'Cases', 'name_en' => 'Cases']);

    $bo = DB::table('exercise_sets')->where('slug', 'a1-trinken-en')->first();
    expect($bo->base_lang)->toBe('en')
        ->and(json_decode((string) DB::table('exercises')->where('sig', 'a1-trinken-en-3')->value('extra'), true))->toBe(['label' => 'Translate into German'])
        ->and(DB::table('exercises')->where('sig', 'a1-trinken-en-1')->value('explanation'))->toBe('Kaffee is masculine, so the accusative is einen.')
        ->and(json_decode((string) DB::table('verbs')->where('infinitive', 'trinken')->value('meanings'), true))->toBe(['en' => 'to drink']);

    $lai = luotMau(nguoi: $this->nv, mau: 'en');
    expect(collect($lai->stats)->sum(fn ($s) => $s['create'] + $s['update']))->toBe(0);

    // Người học giao diện tiếng Việt thấy bài và bộ tiếng Anh ở thư viện
    test()->actingAs(User::factory()->create());
    expect(collect(test()->getJson('/api/v1/ngu-phap')->json('data.lessons'))->pluck('title')->all())->toContain('The accusative after möchten and trinken')
        ->and((string) test()->getJson('/api/v1/bai-tap')->getContent())->toContain('a1-trinken-en');
});

it('nhập đè tiếng Anh lên thẻ, câu ví dụ, động từ đã có tiếng Việt: không báo xoá tiếng Việt, xuất bản giữ cả hai; hoàn tác về như cũ', function () {
    nhapLuot(luotMau(nguoi: $this->nv), $this->nv);
    $apfel = idThe('de-apfel');

    $en = luotMau(function ($d) {
        // Cùng khoá chủ đề với file tiếng Việt, chỉ có tên tiếng Anh
        $d->cards = [json_decode((string) json_encode([
            'key' => 'de-apfel', 'topic' => 'a1-essen-fruehstueck', 'collection' => 'vocab', 'level' => 'A1', 'front' => 'der Apfel', 'lemma' => 'Apfel', 'pos' => 'noun',
            'gender' => 'm', 'plural' => 'die Äpfel', 'meanings' => ['en' => ['apple']],
            'examples' => [['de' => 'Ich esse jeden Morgen einen Apfel.', 'en' => 'I eat an apple every morning.', 'origin' => 'written']], 'origin' => 'fact',
        ]), false)];
        $d->topics = json_decode((string) json_encode([
            ['key' => 'a1-essen', 'parent' => null, 'title_en' => 'Food', 'level' => 'A1'],
            ['key' => 'a1-essen-fruehstueck', 'parent' => 'a1-essen', 'title_en' => 'Breakfast', 'level' => 'A1'],
        ]), false);
        $d->grammar = [];
        $d->exercises = [];
        $d->verbs[0]->infinitive = 'essen';
        $d->verbs[0]->meanings_en = ['to eat'];
        $d->verbs[0]->conjugation = json_decode((string) json_encode(['praesens' => ['ich' => 'esse', 'du' => 'isst', 'er' => 'isst', 'wir' => 'essen', 'ihr' => 'esst', 'sie' => 'essen'],
            'perfekt' => 'hat gegessen', 'praeteritum' => 'aß']), false);
    }, $this->nv, 'en');

    expect($en->status)->toBe('checked', json_encode($en->errors, JSON_UNESCAPED_UNICODE))->and($en->stats['card']['update'])->toBe(1);
    $muc = ContentImportItem::query()->where('import_id', $en->id)->get();
    $truong = $muc->flatMap(fn ($m) => array_column($m->diff ?? [], 'field'))->all();
    expect($truong)->not->toContain('nghia.vi')->not->toContain('note')->toContain('vi_du')
        ->and($muc->firstWhere('kind', 'verb')->diff ?? [])->toHaveCount(1)
        ->and(array_column($muc->firstWhere('kind', 'verb')->diff ?? [], 'field'))->toBe(['nghia.en']);

    nhapLuot($en, $this->nv);
    expect(DB::table('card_translations')->where('card_id', $apfel)->orderBy('lang')->pluck('meaning', 'lang')->all())->toBe(['en' => 'apple', 'vi' => 'quả táo'])
        ->and(json_decode((string) DB::table('card_examples')->where('card_id', $apfel)->value('translations'), true))
        ->toEqual(['vi' => 'Mỗi sáng tôi ăn một quả táo.', 'en' => 'I eat an apple every morning.'])
        ->and(json_decode((string) DB::table('verbs')->where('infinitive', 'essen')->value('meanings'), true))->toEqual(['vi' => 'ăn', 'en' => 'to eat']);

    LuotNhap::hoanTac($en->refresh(), $this->nv);
    expect(json_decode((string) DB::table('card_examples')->where('card_id', $apfel)->value('translations'), true))->toBe(['vi' => 'Mỗi sáng tôi ăn một quả táo.'])
        ->and(json_decode((string) DB::table('verbs')->where('infinitive', 'essen')->value('meanings'), true))->toBe(['vi' => 'ăn']);
});

it('bài ngữ pháp và bộ bài tập tiếng Anh cùng slug với bài, bộ tiếng Việt: tạo cái thứ hai, cái tiếng Việt không đổi; câu vào bộ tiếng Anh', function () {
    nhapLuot(luotMau(nguoi: $this->nv), $this->nv);
    $baiVi = DB::table('grammar_lessons')->where('slug', 'a1-artikel')->where('base_lang', 'vi')->first();

    $en = luotMau(function ($d) {
        $d->grammar[0]->key = 'a1-artikel';
        $d->exercises[0]->grammar = 'a1-artikel';
        foreach ($d->exercises as $x) {
            $x->set = 'a1-essen';
        }
    }, $this->nv, 'en');
    expect($en->stats['grammar'])->toMatchArray(['create' => 1, 'update' => 0])->and($en->stats['set'])->toMatchArray(['create' => 1, 'update' => 0]);
    nhapLuot($en, $this->nv);

    $baiEn = DB::table('grammar_lessons')->where('slug', 'a1-artikel')->where('base_lang', 'en')->first();
    $boEn = DB::table('exercise_sets')->where('slug', 'a1-essen')->where('base_lang', 'en')->first();
    expect($baiEn->title)->toBe('The accusative after möchten and trinken')
        ->and(DB::table('grammar_lessons')->where('id', $baiVi->id)->value('title'))->toBe($baiVi->title)
        ->and(DB::table('exercises')->where('sig', 'a1-trinken-en-1')->value('set_id'))->toBe($boEn->id)
        ->and(DB::table('exercises')->where('sig', 'a1-essen-1')->value('set_id'))->toBe(DB::table('exercise_sets')->where('slug', 'a1-essen')->where('base_lang', 'vi')->value('id'));
});

it('file tiếng Anh thiếu tiếng gốc: lượt "Có lỗi" mã base_lang, không ghi gì', function () {
    $truoc = demBangNoiDung();
    $luot = luotMau(fn ($d) => $d->cards[1]->meanings = json_decode('{"vi": ["uống"]}', false), $this->nv, 'en');

    expect($luot->status)->toBe('invalid')
        ->and(collect($luot->errors)->pluck('code')->all())->toContain('base_lang')
        ->and(array_diff_assoc(demBangNoiDung(), $truoc))->toBe(['content_imports' => $truoc['content_imports'] + 1]);
});
