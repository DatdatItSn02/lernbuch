<?php

use App\Models\User;
use App\Support\DichMay\KhoBanDich;
use App\Support\LuyenTap\DongTu;
use Illuminate\Support\Facades\DB;

// Đức–Anh đợt 11 (docs/viec-de-en-dot-11.md mục 7): gói cum-tu trên mẫu tự soạn tests/fixtures/lernweb-v6/raw_v7/phrase.

const MAU_CUM_TU = 'tests/fixtures/lernweb-v6';

beforeEach(fn () => $this->seed());

/**
 * @param  array<string, mixed>  $them
 * @return array<string, mixed>
 */
function nhapCt(string $goi, array $them = [], int $maThoat = 0, ?string $nguon = null): array
{
    $json = tempnam(sys_get_temp_dir(), 'lwc');
    test()->artisan('app:nhap-lernweb', ['goi' => $goi, 'nguon' => $nguon ?? base_path(MAU_CUM_TU), '--json' => $json, ...$them])
        ->assertExitCode($maThoat)->run();

    return json_decode((string) file_get_contents($json), true) ?? [];
}

/** Chép raw_v7 của mẫu (không có wortschatz/ khi $coWs false), sửa file Phrase bằng $sua. Trả thư mục raw_v7. */
function chepCt(?callable $sua = null, bool $coWs = true): string
{
    $dich = sys_get_temp_dir().'/lwc-'.uniqid();
    $goc = base_path(MAU_CUM_TU.'/raw_v7');

    foreach (['chapters', 'phrase', ...($coWs ? ['wortschatz'] : [])] as $d) {
        mkdir("{$dich}/raw_v7/{$d}", 0777, true);
        foreach (glob("{$goc}/{$d}/*") as $f) {
            copy($f, "{$dich}/raw_v7/{$d}/".basename($f));
        }
    }

    copy("{$goc}/vocabulary_forms.json", "{$dich}/raw_v7/vocabulary_forms.json");
    $tep = "{$dich}/raw_v7/phrase/lernweb_de_en.json";

    if ($sua !== null) {
        file_put_contents($tep, json_encode($sua(json_decode((string) file_get_contents($tep), true)), JSON_UNESCAPED_UNICODE));
    }

    return "{$dich}/raw_v7";
}

function theCt(string $khoa): ?stdClass
{
    return DB::table('cards')->where('card_key', $khoa)->whereNull('owner_user_id')->first();
}

function dongTuCt(string $inf): ?stdClass
{
    return DB::table('verbs')->where('infinitive', $inf)->first();
}

/** Nhập tu-vung, tu-chu-de rồi cum-tu; trả báo cáo cum-tu. @return array<string, mixed> */
function nhapDuCt(array $them = []): array
{
    nhapCt('tu-vung', ['--ghi' => true]);
    nhapCt('tu-chu-de', ['--ghi' => true]);

    return nhapCt('cum-tu', ['--ghi' => true, ...$them]);
}

it('câu giao tiếp: thẻ comm, cây Redemittel ba tầng, chủ đề lạ vào Weitere; API Giao tiếp thấy nhóm', function () {
    $bc = nhapDuCt();

    expect($bc['loi'])->toBe([])
        ->and($bc['so'])->toMatchArray(['cau' => 8, 'chu_de_cau' => 4, 'kind phrase' => 6, 'kind qa' => 1, 'kind pattern' => 1])
        ->and($bc['ghi']['the_cau'])->toBe(['tao' => 8, 'sua' => 0, 'giu' => 0])
        ->and(collect($bc['canh_bao'])->contains(fn ($c) => str_contains($c, '"Space Travel"')))->toBeTrue()
        ->and(DB::table('content_sources')->where('code', 'lernweb-phrasen')->value('commercial_use'))->toBe('allowed');

    $goc = DB::table('topics')->where('code', 'lw-p')->first();
    $p1 = DB::table('topics')->where('code', 'lw-p1')->first();
    $chao = DB::table('topics')->where('code', 'lw-p-01')->first();
    expect($goc->name_en)->toBe('Redemittel · Phrases')->and($goc->slug)->toBe('lw-redemittel')
        ->and((int) $p1->parent_id)->toBe((int) $goc->id)->and($p1->name_en)->toBe('Alltag und Themen · Everyday topics')
        ->and($chao->name_en)->toBe('Greetings')->and($chao->collection)->toBe('comm')->and($chao->slug)->toBe('lw-p-greetings')
        ->and((int) $chao->parent_id)->toBe((int) $p1->id)->and((int) $chao->card_count)->toBe(3)
        ->and((int) DB::table('topics')->where('code', 'lw-p-02')->value('parent_id'))->toBe((int) DB::table('topics')->where('code', 'lw-p2')->value('id'))
        ->and((int) DB::table('topics')->where('code', 'lw-p-03')->value('parent_id'))->toBe((int) DB::table('topics')->where('code', 'lw-p3')->value('id'))
        ->and((int) DB::table('topics')->where('code', 'lw-p-04')->value('parent_id'))->toBe((int) DB::table('topics')->where('code', 'lw-p9')->value('id'));

    $qa = theCt('lw-p-0002');
    expect($qa->collection)->toBe('comm')->and($qa->front)->toBe("Wie geht's?")->and($qa->pos)->toBe('phrase')->and($qa->level)->toBeNull()
        ->and($qa->source_topic)->toBe('Greetings')->and(json_decode($qa->extra, true))->toBe(['kind' => 'qa'])->and($qa->status)->toBe('published')
        ->and(DB::table('card_translations')->where('card_id', $qa->id)->value('meaning'))->toBe('How are you?')
        ->and(DB::table('card_examples')->where('card_id', $qa->id)->value('sentence'))->toBe('Danke, gut!')
        ->and(json_decode(theCt('lw-p-0004')->extra, true))->toBe(['kind' => 'pattern'])
        ->and(DB::table('card_examples')->where('card_id', theCt('lw-p-0003')->id)->value('translations'))->toBeNull();

    $this->actingAs(User::factory()->create());
    $nhom = collect($this->getJson('/api/v1/chu-de?bo=comm')->assertOk()->json('data.groups'))->firstWhere('slug', 'lw-redemittel');
    expect($nhom)->not->toBeNull()->and($nhom['card_count'])->toBe(8)->and($nhom['topic_count'])->toBe(4);
});

it('động từ: cột theo file, card_id ưu tiên thẻ khoá học, extra ví dụ, ghi chú, mẫu; API bảng động từ trả ba trường', function () {
    $bc = nhapDuCt();

    expect($bc['so'])->toMatchArray(['dong_tu' => 6, 'dong_tu cap A1' => 5, 'dong_tu cap A2' => 1, 'dong_tu_tach' => 1, 'dong_tu_bat_quy_tac' => 4,
        'dong_tu_sein' => 1, 'dong_tu_co_ghi_chu' => 2, 'dong_tu_noi_the' => 2, 'dong_tu_chua_noi_the' => 4])
        ->and($bc['ghi']['dong_tu'])->toBe(['tao' => 6, 'sua' => 0, 'giu' => 0])
        ->and(collect($bc['canh_bao'])->contains(fn ($c) => str_contains($c, 'V-0004: mẫu G-0009')))->toBeTrue();

    $nguon = (int) DB::table('content_sources')->where('code', 'lernweb-phrasen')->value('id');
    $sp = dongTuCt('sprechen');
    expect((int) $sp->level)->toBe(1)->and((int) $sp->is_irregular)->toBe(1)->and($sp->auxiliary)->toBe('haben')->and($sp->form_du)->toBe('sprichst')
        ->and($sp->form_er)->toBe('spricht')->and($sp->preterite)->toBe('sprach')->and($sp->perfect)->toBe('hat gesprochen')
        ->and((int) $sp->card_id)->toBe((int) theCt('lw-v-00004-1')->id)->and((int) $sp->source_id)->toBe($nguon)->and($sp->status)->toBe('published')
        ->and(json_decode($sp->meanings, true))->toBe(['en' => 'to speak'])->and($sp->conjugation)->toBeNull()
        ->and(json_decode($sp->extra, true))->toEqual([
            'example' => ['de' => 'Wir sprechen Deutsch.', 'en' => 'We speak German.'],
            'patterns' => [['pattern' => 'sprechen mit + Dat.', 'question' => 'Mit wem?', 'meaning' => 'to talk with', 'example' => 'Ich spreche mit Anna.']],
        ]);

    $an = dongTuCt('anrufen');
    $fahren = dongTuCt('fahren');
    expect((int) $an->is_separable)->toBe(1)->and($an->prefix)->toBe('an')->and((int) $an->is_irregular)->toBe(1)->and($an->card_id)->toBeNull()
        ->and((int) dongTuCt('regnen')->is_irregular)->toBe(0)->and((int) dongTuCt('sich freuen')->is_irregular)->toBe(0)
        ->and((int) dongTuCt('regnen')->card_id)->toBe((int) theCt('lw-s-'.sprintf('%020x', 109))->id)
        ->and($fahren->auxiliary)->toBe('sein')->and($fahren->perfect)->toBe('ist gefahren / hat gefahren')
        ->and(json_decode(dongTuCt('regnen')->extra, true)['note'])->toBe('Meist unpersönlich: es regnet.');

    $this->actingAs(User::factory()->create());
    $v = collect($this->getJson('/api/v1/dong-tu?q=regnen')->assertOk()->json('data'))->firstWhere('infinitive', 'regnen');
    expect($v['example'])->toBe(['de' => 'Es regnet seit Stunden.', 'en' => 'It has been raining for hours.'])
        ->and($v['note'])->toBe('Meist unpersönlich: es regnet.')->and($v['patterns'])->toBe([])
        ->and($v['level'])->toBe('A1');
});

it('động từ có bản tiếng Việt: nghĩa, câu ví dụ, ghi chú theo tiếng giao diện; mã trùng mà khác động từ hay khác câu thì không lấy; nhập lại không đổi gì', function () {
    config(['lernweb.vi' => base_path('tests/fixtures/lernweb-vi')]);
    $bc = nhapDuCt();

    expect($bc['so'])->toMatchArray(['dong_tu_vi' => 2, 'dong_tu_vi_du_vi' => 1])
        ->and(json_decode(dongTuCt('sprechen')->meanings, true))->toEqual(['en' => 'to speak', 'vi' => 'nói'])
        ->and(json_decode(dongTuCt('sprechen')->extra, true)['example'])->toEqual(['de' => 'Wir sprechen Deutsch.', 'en' => 'We speak German.', 'vi' => 'Chúng tôi nói tiếng Đức.'])
        ->and(json_decode(dongTuCt('regnen')->meanings, true))->toBe(['en' => 'to rain'])
        ->and(json_decode(dongTuCt('lesen')->meanings, true))->toEqual(['en' => 'to read', 'vi' => 'đọc'])
        ->and(json_decode(dongTuCt('lesen')->extra, true)['example'])->not->toHaveKey('vi');

    // Ghi chú và nghĩa của mẫu giới từ dịch theo chuỗi (content_translations)
    foreach (['Regular weak verb.' => 'Động từ yếu, có quy tắc.', 'to talk with' => 'nói chuyện với'] as $en => $vi) {
        DB::table('content_translations')->insert(['lang' => 'vi', 'src_hash' => KhoBanDich::khoa($en), 'src_text' => $en, 'text' => $vi, 'kind' => 'lernweb', 'origin' => 'human', 'created_at' => time()]);
    }

    $lay = function (string $tieng, string $q): array {
        $this->actingAs(User::factory()->create(['ui_locale' => $tieng]));

        return collect($this->getJson('/api/v1/dong-tu?q='.urlencode($q))->assertOk()->json('data'))->firstWhere('infinitive', 'sprechen');
    };
    // Tìm bằng nghĩa tiếng Việt, không cần dấu
    $vi = $lay('vi', 'noi');
    $en = $lay('en', 'speak');

    expect($vi['note'])->toBe('Động từ yếu, có quy tắc.')->and($vi['patterns'][0]['meaning'])->toBe('nói chuyện với')
        ->and($vi['patterns'][0]['pattern'])->toBe('sprechen mit + Dat.')->and($vi['example']['vi'])->toBe('Chúng tôi nói tiếng Đức.')
        ->and($en['note'])->toBe('Regular weak verb.')->and($en['patterns'][0]['meaning'])->toBe('to talk with')
        ->and(nhapCt('cum-tu', ['--ghi' => true])['ghi']['dong_tu'])->toBe(['tao' => 0, 'sua' => 0, 'giu' => 6]);
});

it('dòng động từ của nguồn khác chỉ được bổ sung; dòng xoá mềm để yên', function () {
    $bay = time();
    DB::table('verbs')->insert(['lang' => 'de', 'infinitive' => 'lesen', 'level' => null, 'form_du' => 'liest-tay', 'form_er' => null, 'preterite' => 'las',
        'perfect' => 'hat gelesen', 'meanings' => json_encode(['vi' => 'đọc']), 'status' => 'published', 'source_id' => null, 'created_at' => $bay]);
    DB::table('verbs')->insert(['lang' => 'de', 'infinitive' => 'fahren', 'level' => 2, 'form_du' => 'cu', 'status' => 'published', 'created_at' => $bay,
        'deleted_at' => $bay]);

    $bc = nhapDuCt();
    $lesen = dongTuCt('lesen');
    $fahren = dongTuCt('fahren');

    expect($bc['ghi']['dong_tu'])->toBe(['tao' => 4, 'sua' => 1, 'giu' => 0])
        ->and($bc['so'])->toMatchArray(['dong_tu_bo_sung' => 1, 'dong_tu_da_xoa' => 1])
        ->and($lesen->form_du)->toBe('liest-tay')->and($lesen->form_er)->toBe('liest')->and((int) $lesen->level)->toBe(1)
        ->and(json_decode($lesen->meanings, true))->toEqual(['vi' => 'đọc', 'en' => 'to read'])->and($lesen->source_id)->toBeNull()
        ->and(json_decode($lesen->extra, true)['example']['de'])->toBe('Sie liest ein Buch.')
        ->and($fahren->form_du)->toBe('cu')->and($fahren->perfect)->toBeNull()
        ->and(collect($bc['canh_bao'])->contains(fn ($c) => str_contains($c, 'fahren đã xoá mềm')))->toBeTrue();

    expect(nhapCt('cum-tu', ['--ghi' => true])['ghi']['dong_tu'])->toBe(['tao' => 0, 'sua' => 0, 'giu' => 5]);
});

it('mẫu giới từ: gắn vào thẻ từ nối được, giữ khoá extra khác; thẻ không chạm tới giữ patterns cũ; thẻ lw-g và cây lw-g', function () {
    nhapCt('tu-vung', ['--ghi' => true]);
    nhapCt('tu-chu-de', ['--ghi' => true]);
    $name = theCt('lw-v-00003-1');
    $cu = json_decode($name->extra, true) + ['patterns' => [['pattern' => 'cũ']]];
    DB::table('cards')->where('id', $name->id)->update(['extra' => json_encode($cu, JSON_UNESCAPED_UNICODE)]);
    $bc = nhapCt('cum-tu', ['--ghi' => true]);

    expect($bc['so'])->toMatchArray(['mau' => 4, 'the_nhan_mau' => 3, 'mau_khong_noi_the' => 1, 'chu_de_mau' => 4])
        ->and($bc['ghi']['the_co_mau'])->toBe(['tao' => 0, 'sua' => 3, 'giu' => 0])
        // mẫu tính từ tự trỏ nghĩa của "groß"
        ->and(json_decode(theCt('lw-v-00009-1')->extra, true)['patterns'][0]['pattern'])->toBe('stolz auf + Akk.')
        ->and($bc['ghi']['the_mau'])->toBe(['tao' => 4, 'sua' => 0, 'giu' => 0]);

    $sp = theCt('lw-v-00004-1');
    $x = json_decode($sp->extra, true);
    expect($x['patterns'])->toEqual([['pattern' => 'sprechen mit + Dat.', 'question' => 'Mit wem?', 'meaning' => 'to talk with', 'example' => 'Ich spreche mit Anna.']])
        ->and($x['ipa'])->toBe('ˈʃpʁɛçn̩')->and($x['collocations'])->toBe(['eine Sprache sprechen'])->and((int) $sp->version)->toBe(2)
        ->and(json_decode(theCt('lw-s-'.sprintf('%020x', 109))->extra, true)['patterns'][0]['pattern'])->toBe('die Angst vor + Dat.')
        ->and(json_decode(theCt('lw-v-00003-1')->extra, true)['patterns'])->toBe([['pattern' => 'cũ']]);

    $g = theCt('lw-g-0001');
    expect($g->collection)->toBe('vocab')->and($g->front)->toBe('sprechen mit + Dat.')->and($g->pos)->toBe('phrase')->and((int) $g->level)->toBe(1)
        ->and($g->source_topic)->toBe('verb · A1')->and($g->note)->toBeNull()
        ->and(json_decode($g->extra, true))->toEqual(['cases' => ['Dat'], 'collocations' => ['mit Freunden', 'mit dem Chef'], 'word_class' => 'verb',
            'patterns' => [['pattern' => 'sprechen mit + Dat.', 'question' => 'Mit wem?', 'meaning' => 'to talk with', 'example' => 'Ich spreche mit Anna.']]])
        ->and(DB::table('card_examples')->where('card_id', $g->id)->orderBy('sort')->pluck('sentence')->all())->toBe(['Ich spreche mit Anna.', 'Wir sprechen mit dem Lehrer.'])
        ->and(json_decode(theCt('lw-g-0002')->extra, true)['collocations'])->toBe(['auf den Urlaub', 'auf das Wochenende'])
        ->and(theCt('lw-g-0002')->note)->toBe('auf = etwas in der Zukunft');

    $cay = DB::table('topics')->where('code', 'like', 'lw-g%')->pluck('depth', 'code')->all();
    expect($cay)->toEqual(['lw-g' => 1, 'lw-g-v' => 2, 'lw-g-a' => 2, 'lw-g-n' => 2, 'lw-g-v-a1' => 3, 'lw-g-v-b1' => 3, 'lw-g-a-b2' => 3, 'lw-g-n-b2' => 3])
        ->and(DB::table('topics')->where('code', 'lw-g-v-a1')->value('slug'))->toBe('lw-g-verben-a1')
        ->and(DB::table('topics')->where('code', 'lw-g')->value('slug'))->toBe('lw-woerter-mit-praepositionen');
});

it('chạy lại cum-tu, tu-vung, tu-chu-de: 0 tạo 0 sửa, patterns còn', function () {
    nhapDuCt();
    $bc = nhapCt('cum-tu', ['--ghi' => true]);

    foreach ($bc['ghi'] as $muc => $g) {
        expect([$muc, $g['tao'], $g['sua']])->toBe([$muc, 0, 0]);
    }

    expect(nhapCt('tu-vung', ['--ghi' => true])['ghi']['the'])->toBe(['tao' => 0, 'sua' => 0, 'giu' => 14])
        ->and(nhapCt('tu-chu-de', ['--ghi' => true])['ghi']['the'])->toBe(['tao' => 0, 'sua' => 0, 'giu' => 8])
        ->and(json_decode(theCt('lw-v-00004-1')->extra, true)['patterns'][0]['pattern'])->toBe('sprechen mit + Dat.')
        ->and(json_decode(theCt('lw-s-'.sprintf('%020x', 109))->extra, true)['patterns'][0]['pattern'])->toBe('die Angst vor + Dat.');
});

it('--ban-nhap ghi nháp; chưa có thẻ từ vựng: ghi được, card_id null, không thẻ nào nhận mẫu', function () {
    $bc = nhapCt('cum-tu', ['--ghi' => true, '--ban-nhap' => true]);

    expect($bc['loi'])->toBe([])->and($bc['so']['the_nhan_mau'])->toBe(0)->and($bc['so']['dong_tu_noi_the'])->toBe(0)
        ->and(theCt('lw-p-0001')->status)->toBe('draft')->and(theCt('lw-g-0001')->status)->toBe('draft')
        ->and(dongTuCt('sprechen')->status)->toBe('draft')->and(dongTuCt('sprechen')->card_id)->toBeNull();

    $bc = nhapCt('cum-tu', [], 0, chepCt(null, false));
    expect(collect($bc['canh_bao'])->contains(fn ($c) => str_contains($c, 'wortschatz')))->toBeTrue();
});

it('dữ liệu hỏng thì mã 1, database không đổi; thiếu file mã 2', function (callable $sua, string $loi) {
    $truoc = ['cards' => DB::table('cards')->count(), 'verbs' => DB::table('verbs')->count(), 'topics' => DB::table('topics')->count()];
    $bc = nhapCt('cum-tu', ['--ghi' => true], 1, chepCt($sua));

    expect(implode("\n", $bc['loi']))->toContain($loi)
        ->and(['cards' => DB::table('cards')->count(), 'verbs' => DB::table('verbs')->count(), 'topics' => DB::table('topics')->count()])->toBe($truoc)
        ->and(DB::table('content_sources')->where('code', 'lernweb-phrasen')->exists())->toBeFalse();
})->with([
    'id sai dạng' => [function ($d) {
        $d['phrases'][0]['id'] = 'P-1';

        return $d;
    }, 'P-1: thiếu id hoặc id sai dạng'],
    'id trùng' => [function ($d) {
        $d['verbs'][1]['id'] = 'V-0001';

        return $d;
    }, 'V-0001: id trùng'],
    'kind lạ' => [function ($d) {
        $d['phrases'][2]['kind'] = 'Idiom';

        return $d;
    }, 'P-0003: kind lạ "Idiom"'],
    'cefr lạ' => [function ($d) {
        $d['verbs'][0]['cefr'] = 'D1';

        return $d;
    }, 'V-0001: cefr lạ'],
    'word_class lạ' => [function ($d) {
        $d['prepositional_patterns'][2]['word_class'] = 'adverb';

        return $d;
    }, 'G-0003: word_class lạ "adverb"'],
    'thiếu phrase_de' => [function ($d) {
        $d['phrases'][4]['phrase_de'] = '';

        return $d;
    }, 'P-0005: thiếu phrase_de'],
    'không phải JSON' => [fn ($d) => 'không phải đối tượng', 'thiếu phrases'],
]);

it('thiếu file Phrase thì mã 2', function () {
    $this->artisan('app:nhap-lernweb', ['goi' => 'cum-tu', 'nguon' => base_path('tests/fixtures/lernweb')])
        ->expectsOutputToContain('phrase/lernweb_de_en.json')->assertExitCode(2);
});

it('DongTu::themDongTu: extra null, hỏng hay sai kiểu thì giá trị mặc định', function () {
    $mac = ['example' => null, 'note' => null, 'patterns' => []];

    expect(DongTu::themDongTu(null))->toBe($mac)->and(DongTu::themDongTu('{hỏng'))->toBe($mac)->and(DongTu::themDongTu('[1,2]'))->toBe($mac)
        ->and(DongTu::themDongTu('{"example": "chuỗi", "note": 5, "patterns": [1, {"x": "y"}]}'))->toBe($mac)
        ->and(DongTu::themDongTu('{"example": {"de": "A"}, "note": "N", "patterns": [{"pattern": "p", "question": 3}]}'))
        ->toBe(['example' => ['de' => 'A', 'en' => null], 'note' => 'N', 'patterns' => [['pattern' => 'p']]]);
});
