<?php

use App\Models\User;
use App\Support\NhapLernweb\NguonMacDinh;
use Illuminate\Support\Facades\DB;

// Đức–Anh đợt 1, phần C: lệnh app:nhap-lernweb tu-vung trên mẫu tự soạn tests/fixtures/lernweb (cùng hình dạng dữ liệu thật).

const MAU_LERNWEB = 'tests/fixtures/lernweb';

beforeEach(fn () => $this->seed());

/**
 * Chạy lệnh, trả báo cáo JSON.
 *
 * @param  array<string, mixed>  $them
 * @return array<string, mixed>
 */
function nhapLernweb(array $them = [], int $maThoat = 0, ?string $nguon = null): array
{
    $json = tempnam(sys_get_temp_dir(), 'lw');
    test()->artisan('app:nhap-lernweb', ['goi' => 'tu-vung', 'nguon' => $nguon ?? base_path(MAU_LERNWEB), '--json' => $json, ...$them])
        ->assertExitCode($maThoat)->run();

    return json_decode((string) file_get_contents($json), true) ?? [];
}

/** Chép mẫu ra thư mục tạm, cho phép sửa file từ vựng; trả thư mục raw_v7. */
function chepMauLernweb(?callable $sua = null, bool $bom = false): string
{
    $dich = sys_get_temp_dir().'/lw-'.uniqid();
    mkdir("{$dich}/raw_v7/chapters", 0777, true);

    foreach (glob(base_path(MAU_LERNWEB.'/raw_v7/chapters/*.json')) as $f) {
        copy($f, "{$dich}/raw_v7/chapters/".basename($f));
    }

    $ds = json_decode((string) file_get_contents(base_path(MAU_LERNWEB.'/raw_v7/vocabulary_forms.json')), true);
    $ds = $sua !== null ? $sua($ds) : $ds;
    // Cùng cách in thụt một dấu cách như dữ liệu thật
    $chu = preg_replace_callback('/^( +)/m', fn ($m) => str_repeat(' ', intdiv(strlen($m[1]), 4)), json_encode($ds, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    file_put_contents("{$dich}/raw_v7/vocabulary_forms.json", ($bom ? "\xEF\xBB\xBF" : '').$chu."\n");

    return "{$dich}/raw_v7";
}

function theLw(string $khoa): ?stdClass
{
    return DB::table('cards')->where('card_key', $khoa)->whereNull('owner_user_id')->first();
}

it('chạy thử: đọc đủ, đếm theo cấp, cảnh báo loại từ lạ; không ghi dòng nào, không tạo nguồn', function () {
    $truoc = ['cards' => DB::table('cards')->count(), 'topics' => DB::table('topics')->count(), 'nguon' => DB::table('content_sources')->count()];
    $bc = nhapLernweb();

    expect($bc['so'])->toMatchArray(['doc' => 14, 'cap A1' => 13, 'cap A2' => 1, 'chu_de_nho' => 6])
        ->and($bc['da_ghi'])->toBeFalse()->and($bc['loi'])->toBe([])
        ->and(collect($bc['canh_bao'])->filter(fn ($c) => str_contains($c, 'onomatopoeia_test'))->count())->toBe(1)
        ->and($bc['nguon'][0])->toContain('lernweb-kurs (sẽ tạo')
        ->and(['cards' => DB::table('cards')->count(), 'topics' => DB::table('topics')->count(), 'nguon' => DB::table('content_sources')->count()])->toBe($truoc);
});

it('--ghi: hai nguồn mặc định, cây ba tầng, thẻ đã xuất bản với nghĩa en, câu ví dụ, extra, dạng từ, card_count; nhật ký', function () {
    $bc = nhapLernweb(['--ghi' => true]);
    expect($bc['da_ghi'])->toBeTrue()->and($bc['ghi']['the'])->toBe(['tao' => 14, 'sua' => 0, 'giu' => 0]);

    $kurs = DB::table('content_sources')->where('code', 'lernweb-kurs')->first();
    $wik = DB::table('content_sources')->where('code', 'wiktionary-de')->first();
    expect($kurs->commercial_use)->toBe('allowed')->and($kurs->notes)->toBe(NguonMacDinh::GHI_CHU)
        ->and($wik->license)->toBe('CC BY-SA 4.0')->and($wik->attribution)->toContain('Wiktionary');

    $ma = DB::table('topics')->where('code', 'like', 'lw-%')->pluck('depth', 'code')->all();
    expect($ma)->toMatchArray(['lw-a1' => 1, 'lw-a2' => 1, 'lw-k01' => 2, 'lw-k03' => 2, 'lw-x-a1' => 2, 'lw-x-a2' => 2,
        'lw-k01a' => 3, 'lw-k01b' => 3, 'lw-k03a' => 3, 'lw-x-a1-01' => 3, 'lw-x-a1-02' => 3, 'lw-x-a2-01' => 3])
        ->and(count($ma))->toBe(12);
    $bai = DB::table('topics')->where('code', 'lw-k01b')->first();
    expect($bai->name_en)->toBe('Woher kommst du? — Where are you from?')->and($bai->name_vi)->toBe($bai->name_en)
        ->and($bai->collection)->toBe('vocab')->and($bai->status)->toBe('published')->and((int) $bai->card_count)->toBe(3)
        ->and((int) $bai->parent_id)->toBe((int) DB::table('topics')->where('code', 'lw-k01')->value('id'))
        ->and(DB::table('topics')->where('code', 'lw-k01')->value('name_en'))->toBe('Hallo! · Hello!')
        ->and(DB::table('topics')->where('code', 'lw-x-a1-01')->value('name_en'))->toBe('Haus und Stadt · House and town');

    $name = theLw('lw-v-00003-1');
    expect($name->front)->toBe('der Name')->and($name->gender)->toBe('m')->and($name->forms)->toBe('-n')->and($name->pos)->toBe('noun')
        ->and((int) $name->level)->toBe(1)->and($name->lektion)->toBe('K01B')->and($name->status)->toBe('published')
        ->and($name->published_at)->not->toBeNull()->and((int) $name->source_id)->toBe((int) $kurs->id)
        ->and(json_decode($name->extra, true))->toEqual(['collocations' => ['den Namen sagen'], 'ipa' => 'ˈnaːmə', 'ipa_source' => 'dewiktionary'])
        ->and(DB::table('card_translations')->where('card_id', $name->id)->pluck('meaning', 'lang')->all())->toBe(['en' => 'name'])
        ->and(DB::table('word_forms')->where('card_id', $name->id)->pluck('form')->all())->toBe(['name']);

    $sp = theLw('lw-v-00004-1');
    expect($sp->front)->toBe('sprechen')->and($sp->pos)->toBe('verb')
        ->and(json_decode($sp->extra, true)['patterns'])->toEqual([['pattern' => 'sprechen mit + Dat.', 'question' => 'Mit wem?', 'meaning' => 'to talk with', 'example' => 'Ich spreche mit Anna.']]);
    $usa = theLw('lw-v-00005-1');
    $jug = theLw('lw-v-00008-1');
    expect($usa->front)->toBe('die USA')->and($usa->gender)->toBe('p')->and($usa->forms)->toBeNull()
        ->and($jug->front)->toBe('der/die Jugendliche')->and($jug->gender)->toBeNull()->and($jug->article)->toBe('der/die')
        ->and(json_decode(theLw('lw-v-00008-1')->extra, true)['article_variants'])->toBe(['der', 'die'])
        ->and(theLw('lw-v-00001-1')->pos)->toBe('phrase')->and(theLw('lw-v-00010-1')->pos)->toBe('other')
        ->and(theLw('lw-v-00011-1')->pos)->toBe('other')->and(theLw('lw-x-00001-1')->lektion)->toBeNull()
        ->and((int) theLw('lw-x-00001-1')->topic_id)->toBe((int) DB::table('topics')->where('code', 'lw-x-a1-01')->value('id'))
        ->and((int) theLw('lw-x-00003-1')->topic_id)->toBe((int) DB::table('topics')->where('code', 'lw-x-a2-01')->value('id'));

    $heft = theLw('lw-v-00007-1');
    $vd = DB::table('card_examples')->where('card_id', $heft->id)->first();
    expect($vd->sentence)->toBe('Das Heft ist neu.')->and(json_decode($vd->translations, true))->toBe(['en' => 'The exercise book is new.']);
    expect(DB::table('card_examples')->where('card_id', theLw('lw-v-00006-1')->id)->value('translations'))->toBeNull()
        ->and(DB::table('card_translations')->whereIn('card_id', DB::table('cards')->where('card_key', 'like', 'lw-%')->pluck('id'))->where('lang', 'vi')->count())->toBe(0);

    expect(dongNhatKy('noi_dung.nhap_lernweb'))->not->toBeNull();
});

it('chạy lần hai: không tạo gì, tất cả giữ nguyên, nguồn không nhân đôi; đổi một nghĩa thì đúng một thẻ sửa, tăng version', function () {
    nhapLernweb(['--ghi' => true]);
    $bc = nhapLernweb(['--ghi' => true]);
    expect($bc['ghi']['the'])->toBe(['tao' => 0, 'sua' => 0, 'giu' => 14])
        ->and($bc['ghi']['chu_de_tang_3'])->toBe(['tao' => 0, 'sua' => 0, 'giu' => 6])
        ->and(DB::table('content_sources')->where('code', 'lernweb-kurs')->count())->toBe(1);

    $dir = chepMauLernweb(function (array $ds) {
        $ds[5]['english'] = 'blackboard';

        return $ds;
    });
    $bc = nhapLernweb(['--ghi' => true], 0, $dir);
    $tafel = theLw('lw-v-00006-1');
    expect($bc['ghi']['the'])->toBe(['tao' => 0, 'sua' => 1, 'giu' => 13])->and((int) $tafel->version)->toBe(2)
        ->and(DB::table('card_translations')->where('card_id', $tafel->id)->value('meaning'))->toBe('blackboard');
});

it('--ban-nhap ghi nháp; chạy lại không --ban-nhap thì xuất bản; đã xuất bản thì --ban-nhap không kéo về nháp', function () {
    nhapLernweb(['--ghi' => true, '--ban-nhap' => true]);
    expect(theLw('lw-v-00003-1')->status)->toBe('draft')->and(DB::table('topics')->where('code', 'lw-k01b')->value('status'))->toBe('draft')
        ->and((int) DB::table('topics')->where('code', 'lw-k01b')->value('card_count'))->toBe(0);

    nhapLernweb(['--ghi' => true]);
    expect(theLw('lw-v-00003-1')->status)->toBe('published');

    nhapLernweb(['--ghi' => true, '--ban-nhap' => true]);
    expect(theLw('lw-v-00003-1')->status)->toBe('published');
});

it('nguồn lernweb-kurs có sẵn với quyền chưa rõ: không ghi đè, thẻ nháp, có cảnh báo', function () {
    DB::table('content_sources')->insert(['code' => 'lernweb-kurs', 'name' => 'Người dùng sửa', 'commercial_use' => 'unknown', 'created_at' => time()]);
    $bc = nhapLernweb(['--ghi' => true]);

    $n = DB::table('content_sources')->where('code', 'lernweb-kurs')->first();
    expect($n->name)->toBe('Người dùng sửa')->and($n->commercial_use)->toBe('unknown')
        ->and(theLw('lw-v-00003-1')->status)->toBe('draft')
        ->and(collect($bc['canh_bao'])->contains(fn ($c) => str_contains($c, 'ghi nháp')))->toBeTrue();
});

it('một bản ghi hỏng thì mã 1, không ghi gì', function (callable $sua, string $loi) {
    $bc = nhapLernweb(['--ghi' => true], 1, chepMauLernweb($sua));
    expect(implode("\n", $bc['loi']))->toContain($loi)
        ->and(DB::table('cards')->where('card_key', 'like', 'lw-%')->count())->toBe(0)
        ->and(DB::table('topics')->where('code', 'like', 'lw-%')->count())->toBe(0)
        ->and(DB::table('content_sources')->where('code', 'lernweb-kurs')->exists())->toBeFalse();
})->with([
    'thiếu nghĩa' => [function ($ds) {
        $ds[2]['english'] = '';

        return $ds;
    }, 'vocab.00003.1: thiếu level'],
    'cấp lạ' => [function ($ds) {
        $ds[2]['level'] = 'D1';

        return $ds;
    }, 'thiếu level'],
    'form_id trùng' => [function ($ds) {
        $ds[3]['form_id'] = $ds[2]['form_id'];

        return $ds;
    }, 'form_id trùng'],
    'bài không có trong file chương' => [function ($ds) {
        $ds[2]['lesson_or_theme'] = 'K01Z';

        return $ds;
    }, 'phần K01Z'],
    'câu ví dụ quá dài' => [function ($ds) {
        $ds[2]['example_de'] = str_repeat('a', 601);

        return $ds;
    }, 'quá dài'],
]);

it('file có BOM, bản ghi cuối không dấu phẩy: đọc được; JSON hỏng giữa file thì mã 1', function () {
    $bc = nhapLernweb([], 0, chepMauLernweb(null, true));
    expect($bc['so']['doc'])->toBe(14);

    $dir = chepMauLernweb();
    $tep = "{$dir}/vocabulary_forms.json";
    file_put_contents($tep, preg_replace('/"english": "board"/', '"english": "board', (string) file_get_contents($tep), 1));
    expect(implode("\n", nhapLernweb([], 1, $dir)['loi']))->toContain('không đọc được JSON');
});

it('tham số sai: gói lạ, thư mục sai, mã nguồn lạ thì mã 2', function () {
    $this->artisan('app:nhap-lernweb', ['goi' => 'khong-co', 'nguon' => base_path(MAU_LERNWEB)])->expectsOutputToContain('tu-vung')->assertExitCode(2);
    $this->artisan('app:nhap-lernweb', ['goi' => 'tu-vung', 'nguon' => '/khong/co'])->expectsOutputToContain('Không thấy')->assertExitCode(2);
    $this->artisan('app:nhap-lernweb', ['goi' => 'tu-vung', 'nguon' => base_path(MAU_LERNWEB), '--nguon-ma' => 'la-qua'])->assertExitCode(2);
});

it('thẻ nhập xong học được: phiên Quiz của chủ đề có đủ đáp án, nghĩa tiếng Anh', function () {
    nhapLernweb(['--ghi' => true]);
    $this->actingAs(User::factory()->create(['ui_locale' => 'vi']));
    $slug = DB::table('topics')->where('code', 'lw-k03a')->value('slug');
    $cards = collect($this->postJson('/api/v1/hoc/phien', ['mode' => 'quiz', 'topic' => $slug])->assertCreated()->json('data.cards'));

    expect($cards)->not->toBeEmpty()->and($cards->first()['meanings'])->toHaveKey('en')->not->toHaveKey('vi')
        ->and(count($cards->first()['options']))->toBeGreaterThanOrEqual(2);
});
