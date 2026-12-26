<?php

use App\Models\User;
use Illuminate\Support\Facades\DB;

// Đức–Anh đợt 10 (docs/viec-de-en-dot-10.md mục 7): tu-vung đọc bản Wortschatz V6, gói tu-chu-de. Mẫu tự soạn
// tests/fixtures/lernweb-v6 (raw_v7 cũ chép lại + wortschatz/), cùng form_id với tests/fixtures/lernweb.

const MAU_LW_CU = 'tests/fixtures/lernweb';
const MAU_LW_V6 = 'tests/fixtures/lernweb-v6';

beforeEach(fn () => $this->seed());

/**
 * @param  array<string, mixed>  $them
 * @return array<string, mixed>
 */
function nhapV6(string $goi, array $them = [], int $maThoat = 0, ?string $nguon = null): array
{
    $json = tempnam(sys_get_temp_dir(), 'lw6');
    test()->artisan('app:nhap-lernweb', ['goi' => $goi, 'nguon' => $nguon ?? base_path(MAU_LW_V6), '--json' => $json, ...$them])
        ->assertExitCode($maThoat)->run();

    return json_decode((string) file_get_contents($json), true) ?? [];
}

/** Chép mẫu V6 ra thư mục tạm; $sua nhận và trả danh sách dòng (đã giải mã) của file JSONL $tep. Trả thư mục raw_v7. */
function chepV6(string $tep, callable $sua): string
{
    $dich = sys_get_temp_dir().'/lw6-'.uniqid();
    mkdir("{$dich}/raw_v7/chapters", 0777, true);
    mkdir("{$dich}/raw_v7/wortschatz");
    $goc = base_path(MAU_LW_V6.'/raw_v7');

    foreach ([...glob("{$goc}/chapters/*.json"), "{$goc}/vocabulary_forms.json", "{$goc}/pathways.json", ...glob("{$goc}/wortschatz/*")] as $f) {
        copy($f, "{$dich}/raw_v7/".substr($f, strlen($goc) + 1));
    }

    $duong = "{$dich}/raw_v7/wortschatz/{$tep}";
    $dong = array_map(fn ($l) => json_decode($l, true), array_values(array_filter(explode("\n", (string) file_get_contents($duong)))));
    $ra = $sua($dong);
    file_put_contents($duong, implode("\n", array_map(fn ($d) => is_string($d) ? $d : json_encode($d, JSON_UNESCAPED_UNICODE), $ra))."\n");

    return "{$dich}/raw_v7";
}

function theV6(string $khoa): ?stdClass
{
    return DB::table('cards')->where('card_key', $khoa)->whereNull('owner_user_id')->first();
}

/** card_key của nghĩa reference số $n trong mẫu (sense_ + 20 chữ hex). */
function khoaS(int $n): string
{
    return 'lw-s-'.sprintf('%020x', $n);
}

/** @return list<array{de: string, en: string|null, sort: int}> câu ví dụ tự nhập theo thứ tự */
function viDuTuNhap(int $cardId): array
{
    return DB::table('card_examples')->where('card_id', $cardId)->where('is_manual', 0)->orderBy('sort')->get()
        ->map(fn ($v) => ['de' => $v->sentence, 'en' => json_decode((string) $v->translations, true)['en'] ?? null, 'sort' => (int) $v->sort])->all();
}

it('tu-vung: bản cũ rồi bản V6, không thẻ nào tạo mới, id giữ, tiến độ còn; số nhiều, IPA, ví dụ, ghi chú theo bản mới', function () {
    nhapV6('tu-vung', ['--ghi' => true], 0, base_path(MAU_LW_CU));
    $idCu = DB::table('cards')->where('card_key', 'like', 'lw-%')->pluck('id', 'card_key')->all();
    $u = User::factory()->create();
    DB::table('card_progress')->insert(['user_id' => $u->id, 'card_id' => $idCu['lw-v-00003-1'], 'box' => 2]);
    // Câu viết tay của người quản trị giữ nguyên chỗ sort 1
    DB::table('card_examples')->insert(['card_id' => $idCu['lw-v-00003-1'], 'sort' => 1, 'sentence' => 'Câu viết tay.', 'is_manual' => 1, 'created_at' => time()]);
    $chuDeCu = DB::table('topics')->where('code', 'like', 'lw-%')->pluck('id', 'code')->all();

    $bc = nhapV6('tu-vung', ['--ghi' => true]);

    expect($bc['loi'])->toBe([])->and($bc['ghi']['the']['tao'])->toBe(0)
        ->and($bc['ghi']['the']['sua'] + $bc['ghi']['the']['giu'])->toBe(14)
        ->and($bc['ghi']['chu_de_tang_3'])->toBe(['tao' => 0, 'sua' => 0, 'giu' => 6])
        ->and($bc['ghi']['chu_de_tang_2'])->toBe(['tao' => 0, 'sua' => 0, 'giu' => 4])
        ->and(collect($bc['nguon'])->contains('Dữ liệu: wortschatz V6 6.3.1-test'))->toBeTrue()
        ->and($bc['so'])->toMatchArray(['doc' => 14, 'cap A1' => 13, 'cap A2' => 1, 'vi_du' => 16, 'co_ipa' => 11, 'co_ghi_chu' => 2,
            'so_nhieu full_form' => 6, 'so_nhieu normally_singular' => 1, 'so_nhieu plural_entry' => 1])
        ->and(DB::table('cards')->where('card_key', 'like', 'lw-%')->pluck('id', 'card_key')->all())->toEqual($idCu)
        ->and(DB::table('topics')->where('code', 'like', 'lw-%')->pluck('id', 'code')->all())->toEqual($chuDeCu)
        ->and((int) DB::table('card_progress')->where('user_id', $u->id)->value('box'))->toBe(2);

    $name = theV6('lw-v-00003-1');
    expect($name->forms)->toBe('die Namen')->and($name->gender)->toBe('m')->and($name->front)->toBe('der Name')
        ->and($name->note)->toBe('Genitiv: des Namens · auch: der Vorname')
        ->and(json_decode($name->extra, true))->toEqual(['collocations' => ['den Namen sagen', 'einen Namen geben'], 'ipa' => 'ˈnaːmə', 'ipa_source' => 'de.wiktionary / Kaikki'])
        ->and(viDuTuNhap((int) $name->id))->toBe([
            ['de' => 'Mein Name ist Tom.', 'en' => 'My name is Tom.', 'sort' => 0],
            ['de' => 'Wie ist dein Name?', 'en' => 'What is your name?', 'sort' => 2],
        ])
        ->and((int) DB::table('card_examples')->where('card_id', $name->id)->where('is_manual', 1)->value('sort'))->toBe(1);

    $usa = theV6('lw-v-00005-1');
    $jug = theV6('lw-v-00008-1');
    $sp = theV6('lw-v-00004-1');
    expect($usa->gender)->toBe('p')->and($usa->forms)->toBeNull()
        ->and(theV6('lw-x-00003-1')->forms)->toBe('–')->and(theV6('lw-x-00002-1')->forms)->toBe('die Mäntel')
        ->and(theV6('lw-v-00001-1')->forms)->toBeNull()
        // IPA cũ bị bỏ khi bản mới không có; khoá của gói khác (article_variants, patterns) còn
        ->and(json_decode($jug->extra, true))->toEqual(['article_variants' => ['der', 'die']])->and($jug->gender)->toBeNull()
        ->and(theV6('lw-v-00002-1')->extra)->toBeNull()
        ->and(json_decode($sp->extra, true)['patterns'][0]['pattern'])->toBe('sprechen mit + Dat.')
        ->and(json_decode($sp->extra, true)['ipa'])->toBe('ˈʃpʁɛçn̩')
        ->and(array_column(viDuTuNhap((int) $sp->id), 'de'))->toBe(['Sprechen Sie Deutsch?', 'Wir sprechen über das Wetter.'])
        ->and($sp->note)->toBe('sprechen über + Akk.')
        ->and(json_decode(theV6('lw-v-00007-1')->extra, true)['ipa_source'])->toBe('Duden')
        ->and(theV6('lw-v-00006-1')->note)->toBeNull();
});

it('tu-vung V6 chạy lại: mọi mục 0 tạo, 0 sửa; chạy thử in số khác', function () {
    nhapV6('tu-vung', ['--ghi' => true]);
    $bc = nhapV6('tu-vung', ['--ghi' => true]);

    expect($bc['ghi']['the'])->toBe(['tao' => 0, 'sua' => 0, 'giu' => 14])
        ->and($bc['ghi']['chu_de_tang_3'])->toBe(['tao' => 0, 'sua' => 0, 'giu' => 6]);

    $this->artisan('app:nhap-lernweb', ['goi' => 'tu-vung', 'nguon' => base_path(MAU_LW_V6)])
        ->expectsOutputToContain('vi_du 16')->assertExitCode(0);
});

it('tu-vung V6: nghĩa của từ không có trong senses.jsonl hay dòng JSONL hỏng thì mã 1, không ghi gì', function (string $tep, callable $sua, string $loi) {
    $bc = nhapV6('tu-vung', ['--ghi' => true], 1, chepV6($tep, $sua));

    expect(implode("\n", $bc['loi']))->toContain($loi)
        ->and(DB::table('cards')->where('card_key', 'like', 'lw-%')->count())->toBe(0);
})->with([
    'nghĩa thiếu' => ['forms.jsonl', function ($ds) {
        $ds[2]['sense_ids'] = ['sense_ffffffffffffffffffff'];

        return $ds;
    }, 'vocab.00003.1: sense_ids trống hoặc nghĩa sense_ffffffffffffffffffff'],
    'dòng hỏng' => ['senses.jsonl', function ($ds) {
        $ds[1] = '{"sense_id": "hỏng';

        return $ds;
    }, 'senses.jsonl dòng 2: không đọc được JSON'],
]);

it('tu-chu-de: thẻ theo chủ đề, bỏ trùng, cây ba tầng, nguồn lernweb-wortschatz; chạy lại 0 tạo 0 sửa, giữ patterns', function () {
    nhapV6('tu-vung', ['--ghi' => true]);
    $bc = nhapV6('tu-chu-de', ['--ghi' => true]);

    expect($bc['loi'])->toBe([])->and($bc['canh_bao'])->toBe([])
        ->and($bc['so'])->toMatchArray(['doc' => 10, 'bo_trung' => 2, 'the' => 8, 'chu_de_vua' => 2, 'chu_de_nho' => 3, 'vi_du' => 9,
            'co_ipa' => 3, 'co_domain' => 3, 'loai noun_or_nominal_phrase' => 3])
        ->and($bc['ghi']['the'])->toBe(['tao' => 8, 'sua' => 0, 'giu' => 0])
        ->and($bc['ghi']['chu_de_tang_1'])->toBe(['tao' => 1, 'sua' => 0, 'giu' => 0]);

    $nguon = DB::table('content_sources')->where('code', 'lernweb-wortschatz')->first();
    expect($nguon->commercial_use)->toBe('allowed')->and($nguon->license)->toBe('tự soạn');

    $goc = DB::table('topics')->where('code', 'lw-t')->first();
    $t01 = DB::table('topics')->where('code', 'lw-t01')->first();
    $haus = DB::table('topics')->where('code', 'lw-c-'.substr(sha1('T01|Das Haus'), 0, 8))->first();
    $wetter = DB::table('topics')->where('code', 'lw-c-'.substr(sha1('T02|Wetter'), 0, 8))->first();
    expect($goc->name_en)->toBe('Wortschatz nach Themen · Vocabulary by topic')->and((int) $goc->depth)->toBe(1)->and($goc->slug)->toBe('lw-wortschatz-nach-themen')
        ->and($t01->name_en)->toBe('Wohnen · Living')->and((int) $t01->parent_id)->toBe((int) $goc->id)->and($t01->slug)->toBe('lw-t01-wohnen')
        ->and((int) DB::table('topics')->where('code', 'lw-t02')->value('sort'))->toBe(2)
        ->and(DB::table('topics')->where('code', 'lw-t03')->exists())->toBeFalse()
        ->and($haus->name_en)->toBe('Das Haus · The house')->and($haus->slug)->toBe('lw-t01-das-haus')->and($haus->collection)->toBe('vocab')
        ->and((int) $haus->depth)->toBe(3)->and((int) $haus->parent_id)->toBe((int) $t01->id)->and((int) $haus->sort)->toBe(1)
        ->and((int) $haus->card_count)->toBe(3)->and((int) $wetter->card_count)->toBe(3)
        // bộ cùng tên với chủ đề vừa: slug thêm mã băm
        ->and($wetter->slug)->toBe('lw-t02-wetter-'.substr(sha1('T02|Wetter'), 0, 8))
        ->and(DB::table('topics')->where('code', 'lw-t02')->value('slug'))->toBe('lw-t02-wetter')
        ->and((int) DB::table('topics')->where('slug', 'lw-t01-the-essentials')->value('sort'))->toBe(2)
        ->and((int) DB::table('topics')->where('slug', 'lw-t01-the-essentials')->value('card_count'))->toBe(2)
        ->and((int) $haus->access_tier)->toBe(2);

    $zimmer = theV6(khoaS(101));
    expect($zimmer->front)->toBe('das Zimmer')->and($zimmer->article)->toBe('das')->and($zimmer->gender)->toBe('n')
        ->and($zimmer->forms)->toBe('die Zimmer')->and($zimmer->pos)->toBe('noun')->and($zimmer->level)->toBeNull()->and($zimmer->lektion)->toBeNull()
        ->and($zimmer->source_topic)->toBe('T01 · Das Haus')->and($zimmer->status)->toBe('published')->and((int) $zimmer->source_id)->toBe((int) $nguon->id)
        ->and((int) $zimmer->topic_id)->toBe((int) $haus->id)
        ->and(json_decode($zimmer->extra, true))->toEqual(['domains' => ['F01'], 'ipa' => 'ˈt͡sɪmɐ', 'ipa_source' => 'de.wiktionary / Kaikki'])
        ->and(array_column(viDuTuNhap((int) $zimmer->id), 'de'))->toBe(['Das Zimmer ist hell.', 'Ich suche ein Zimmer.'])
        ->and(DB::table('card_translations')->where('card_id', $zimmer->id)->pluck('meaning', 'lang')->all())->toBe(['en' => 'room']);

    $teil = theV6(khoaS(103));
    expect($teil->article)->toBeNull()->and($teil->gender)->toBeNull()->and($teil->forms)->toBe('die Teile')
        ->and(json_decode($teil->extra, true))->toEqual(['domains' => ['F01', 'F02']])
        ->and(theV6(khoaS(102))->note)->toBe('oft mit in: in der Küche')->and(theV6(khoaS(102))->extra)->toBeNull()
        ->and(theV6(khoaS(105))->gender)->toBe('p')->and(theV6(khoaS(105))->forms)->toBeNull()
        ->and(theV6(khoaS(106))->pos)->toBe('phrase')->and(theV6(khoaS(107))->forms)->toBe('–')
        ->and(theV6(khoaS(109))->pos)->toBe('verb')
        ->and(json_decode(theV6(khoaS(109))->extra, true))->toEqual(['ipa' => 'ˈʁeːɡnən', 'ipa_source' => 'Duden'])
        ->and(theV6(khoaS(110))->pos)->toBe('other')
        // trùng với từ khoá học và trùng nhau: không tạo
        ->and(theV6(khoaS(104)))->toBeNull()->and(theV6(khoaS(108)))->toBeNull();

    // Đợt 11 ghi patterns vào thẻ: chạy lại giữ nguyên, 0 sửa
    $extra = json_decode($zimmer->extra, true) + ['patterns' => [['pattern' => 'im Zimmer']]];
    DB::table('cards')->where('id', $zimmer->id)->update(['extra' => json_encode($extra, JSON_UNESCAPED_UNICODE)]);
    $bc = nhapV6('tu-chu-de', ['--ghi' => true]);
    expect($bc['ghi']['the'])->toBe(['tao' => 0, 'sua' => 0, 'giu' => 8])
        ->and($bc['ghi']['chu_de_tang_3'])->toBe(['tao' => 0, 'sua' => 0, 'giu' => 3])
        ->and(json_decode(theV6(khoaS(101))->extra, true)['patterns'])->toBe([['pattern' => 'im Zimmer']])
        ->and(DB::table('content_sources')->where('code', 'lernweb-wortschatz')->count())->toBe(1)
        // thẻ khoá học không bị đụng
        ->and(nhapV6('tu-vung', ['--ghi' => true])['ghi']['the'])->toBe(['tao' => 0, 'sua' => 0, 'giu' => 14]);
});

it('tu-chu-de chạy thử không ghi gì; --ban-nhap ghi nháp', function () {
    $truoc = ['cards' => DB::table('cards')->count(), 'topics' => DB::table('topics')->count(), 'nguon' => DB::table('content_sources')->count()];
    $bc = nhapV6('tu-chu-de');
    expect($bc['da_ghi'])->toBeFalse()->and($bc['so']['the'])->toBe(8)->and($bc['so']['bo_trung'])->toBe(2)
        ->and(['cards' => DB::table('cards')->count(), 'topics' => DB::table('topics')->count(), 'nguon' => DB::table('content_sources')->count()])->toBe($truoc);

    nhapV6('tu-chu-de', ['--ghi' => true, '--ban-nhap' => true]);
    expect(theV6(khoaS(101))->status)->toBe('draft')->and(DB::table('topics')->where('code', 'lw-t01')->value('status'))->toBe('draft');
});

it('tu-chu-de: không có wortschatz/ thì mã 2; dữ liệu hỏng thì mã 1, không ghi gì', function () {
    $this->artisan('app:nhap-lernweb', ['goi' => 'tu-chu-de', 'nguon' => base_path(MAU_LW_CU)])
        ->expectsOutputToContain('wortschatz')->assertExitCode(2);

    $hong = [
        'dòng hỏng' => [fn ($ds) => [...array_slice($ds, 0, 20), '{"route": ', ...array_slice($ds, 20)], 'không đọc được JSON'],
        'sense_id sai' => [function ($ds) {
            $ds[16]['sense_id'] = 'sense_xyz';

            return $ds;
        }, 'sense_id sai dạng'],
        'chủ đề lạ' => [function ($ds) {
            $ds[16]['primary_topic_id'] = 'T99';

            return $ds;
        }, 'chủ đề "T99" không có trong meta.json'],
    ];

    foreach ($hong as [$sua, $loi]) {
        $bc = nhapV6('tu-chu-de', ['--ghi' => true], 1, chepV6('senses.jsonl', $sua));
        expect(implode("\n", $bc['loi']))->toContain($loi);
    }

    // slug đã thuộc chủ đề người quản trị tạo (mã khác)
    DB::table('topics')->insert(['lang' => 'de', 'code' => 'tay-1', 'depth' => 1, 'slug' => 'lw-t01-das-haus', 'name_vi' => 'Tay', 'created_at' => time()]);
    $bc = nhapV6('tu-chu-de', ['--ghi' => true], 1);
    expect(implode("\n", $bc['loi']))->toContain('Slug lw-t01-das-haus đã thuộc chủ đề mã tay-1');

    expect(DB::table('cards')->where('card_key', 'like', 'lw-s-%')->count())->toBe(0)
        ->and(DB::table('topics')->where('code', 'like', 'lw-%')->count())->toBe(0)
        ->and(DB::table('content_sources')->where('code', 'lernweb-wortschatz')->exists())->toBeFalse();
});

it('API: nhóm "Wortschatz nach Themen" có ở Chủ đề; mở chủ đề nhỏ thấy thẻ nghĩa tiếng Anh; gói Free bị khoá', function () {
    nhapV6('tu-chu-de', ['--ghi' => true]);

    $this->actingAs(User::factory()->create(['ui_locale' => 'en']));
    $nhom = collect($this->getJson('/api/v1/chu-de')->assertOk()->json('data.groups'))->firstWhere('slug', 'lw-wortschatz-nach-themen');
    expect($nhom)->not->toBeNull()->and($nhom['topic_count'])->toBe(3)->and($nhom['card_count'])->toBe(8)
        ->and(array_column($nhom['parents'], 'slug'))->toContain('lw-t01-wohnen');

    $slug = 'lw-t02-wetter-'.substr(sha1('T02|Wetter'), 0, 8);
    $ra = $this->getJson("/api/v1/chu-de/{$slug}")->assertOk();
    expect($ra->json('data.topic.card_count'))->toBe(3)
        ->and(collect($ra->json('data.cards'))->every(fn ($c) => isset($c['meanings']['en']) && $c['level'] === null))->toBeTrue();

    $this->actingAs(nguoiFree());
    $this->getJson("/api/v1/chu-de/{$slug}")->assertForbidden();
});
