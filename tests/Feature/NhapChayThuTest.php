<?php

use App\Support\NhapNoiDung\AnhXa;
use App\Support\NhapNoiDung\ChayThu;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// Mục tự kiểm 16 (chạy thử): mỗi mục của file thành dòng nào, tạo hay sửa hay giữ nguyên; không ghi gì vào database.

beforeEach(fn () => $this->seed());

const BANG_NOI_DUNG = ['topics', 'cards', 'card_translations', 'card_examples', 'word_forms', 'grammar_chapters', 'grammar_lessons',
    'exercise_sets', 'exercises', 'verbs', 'content_sources', 'content_imports', 'content_import_items'];

/** @return array<string, int> */
function demBangNoiDung(): array
{
    return array_combine(BANG_NOI_DUNG, array_map(fn ($b) => DB::table($b)->count(), BANG_NOI_DUNG));
}

/** @param array<string, mixed> $kq */
function mucChayThu(array $kq, string $loai, string $khoa): array
{
    $m = collect($kq['items'])->first(fn ($m) => $m['kind'] === $loai && $m['item_key'] === $khoa);
    expect($m)->not->toBeNull("không có mục {$loai} {$khoa}");

    return $m;
}

/** @param array<string, mixed> $kq @return list<array{string, string}> */
function maLoiChayThu(array $kq): array
{
    return array_map(fn ($l) => [$l['code'], $l['path']], $kq['errors']);
}

/** Thẻ có sẵn trên web giống hệt thẻ thứ $i của file mẫu (cùng chủ đề, nghĩa, câu ví dụ). */
function theCoSan(int $i): int
{
    $c = fileMauNhap()->cards[$i];
    $maNho = AnhXa::maChuDeNho((string) $c->topic, 'vocab');
    $chuDe = DB::table('topics')->where('code', $maNho)->value('id') ?? DB::table('topics')->insertGetId([
        'lang' => 'de', 'depth' => 3, 'collection' => 'vocab', 'code' => $maNho, 'slug' => 'co-san-'.$i, 'name_vi' => 'Có sẵn', 'status' => 'published', 'created_at' => 1,
    ]);
    $x = AnhXa::the($c, $maNho);
    $d = $x['dong'];
    unset($d['_chu_de']);
    $id = DB::table('cards')->insertGetId([...$d, 'lang' => 'de', 'topic_id' => $chuDe, 'extra' => json_encode($d['extra']), 'status' => 'published', 'created_at' => 1]);

    foreach ($x['con']['dich'] as $l => $nghia) {
        DB::table('card_translations')->insert(['card_id' => $id, 'lang' => $l, 'meaning' => $nghia]);
    }

    foreach ($x['con']['vi_du'] as $j => $v) {
        DB::table('card_examples')->insert(['card_id' => $id, 'sort' => $j, 'sentence' => $v['sentence'], 'translations' => json_encode($v['translations'])]);
    }

    return (int) $id;
}

it('file mẫu trên database trống: mọi mục là tạo mới, đúng số mục từng loại, không ghi dòng nào', function () {
    $truoc = demBangNoiDung();
    $kq = ChayThu::lap(fileMauNhap());

    expect($kq['errors'])->toBe([])
        ->and(array_map(fn ($s) => $s['create'], $kq['stats']))->toBe(['topic' => 4, 'card' => 4, 'chapter' => 1, 'grammar' => 1, 'set' => 1, 'exercise' => 4, 'verb' => 1])
        ->and(collect($kq['items'])->pluck('action')->unique()->values()->all())->toBe(['create'])
        ->and(demBangNoiDung())->toBe($truoc);

    // Một nhóm "Nội dung mới", một chủ đề vừa, hai chủ đề nhỏ (thẻ ở chủ đề con và thẻ ở thẳng chủ đề gốc)
    expect(mucChayThu($kq, 'topic', 'n-moi')['data']['dong']['depth'])->toBe(1)
        ->and(mucChayThu($kq, 'topic', AnhXa::maChuDe('a1-essen'))['data']['dong'])->toMatchArray(['depth' => 2, 'slug' => 'a1-essen', '_cha' => 'n-moi'])
        ->and(mucChayThu($kq, 'topic', AnhXa::maChuDeNho('a1-essen-fruehstueck', 'vocab'))['data']['dong'])
        ->toMatchArray(['depth' => 3, 'collection' => 'vocab', 'slug' => 'a1-essen-fruehstueck-tu-vung', 'name_vi' => 'Bữa sáng', '_cha' => AnhXa::maChuDe('a1-essen')])
        ->and(mucChayThu($kq, 'topic', AnhXa::maChuDeNho('a1-essen', 'vocab'))['data']['dong']['_cha'])->toBe(AnhXa::maChuDe('a1-essen'))
        ->and(mucChayThu($kq, 'chapter', 'A1-10')['data']['dong']['name_vi'])->toBe('Danh từ');
});

it('thẻ giống hệt là giữ nguyên; đổi một nghĩa là sửa với đúng một trường khác', function () {
    $id = theCoSan(0);
    $m = mucChayThu(ChayThu::lap(fileMauNhap()), 'card', 'de-apfel');
    expect($m['action'])->toBe('same')->and($m['target_id'])->toBe($id)->and($m['diff'])->toBeNull();

    DB::table('card_translations')->where('card_id', $id)->where('lang', 'vi')->update(['meaning' => 'táo']);
    $m = mucChayThu(ChayThu::lap(fileMauNhap()), 'card', 'de-apfel');
    expect($m['action'])->toBe('update')->and($m['diff'])->toBe([['field' => 'nghia.vi', 'old' => 'táo', 'new' => 'quả táo']]);

    // Thẻ đã ẩn: sửa trạng thái về đã xuất bản
    DB::table('card_translations')->where('card_id', $id)->where('lang', 'vi')->update(['meaning' => 'quả táo']);
    DB::table('cards')->where('id', $id)->update(['status' => 'archived']);
    expect(mucChayThu(ChayThu::lap(fileMauNhap()), 'card', 'de-apfel')['diff'])->toBe([['field' => 'status', 'old' => 'archived', 'new' => 'published']]);
});

it('chủ đề có sẵn trên web: @mã tìm chủ đề nhỏ cùng loại thẻ; không có thì missing_ref, khác loại thì topic_collection', function () {
    (new NoiDungThuSeeder)->tao();

    $kq = ChayThu::lap(fileMauNhap(fn ($d) => $d->cards[0]->topic = '@t-banh'));
    expect($kq['errors'])->toBe([])->and(mucChayThu($kq, 'card', 'de-apfel')['data']['dong']['_chu_de'])->toBe('t-banh.v');

    expect(maLoiChayThu(ChayThu::lap(fileMauNhap(fn ($d) => $d->cards[0]->topic = '@khong-co'))))->toBe([['missing_ref', 'cards/0/topic']])
        ->and(maLoiChayThu(ChayThu::lap(fileMauNhap(function ($d) {
            $d->cards[0]->topic = '@t-banh';
            $d->cards[0]->collection = 'phrase';
        }))))->toBe([['topic_collection', 'cards/0/topic']])
        ->and(maLoiChayThu(ChayThu::lap(fileMauNhap(fn ($d) => $d->topics[0]->parent = '@g1'))))->toBe([])
        ->and(maLoiChayThu(ChayThu::lap(fileMauNhap(fn ($d) => $d->topics[0]->parent = '@p1'))))->toBe([['missing_ref', 'topics/0/parent']])
        ->and(mucChayThu(ChayThu::lap(fileMauNhap(fn ($d) => $d->topics[0]->parent = '@g1')), 'topic', AnhXa::maChuDe('a1-essen'))['data']['dong']['_cha'])->toBe('g1');
});

it('lỗi của chạy thử: ba tầng chủ đề, khoá học lạ, nguồn đã có với quyền khác, đường dẫn bị chiếm', function () {
    $baTang = fileMauNhap(function ($d) {
        $d->topics[] = (object) ['key' => 'a1-essen-sang', 'parent' => 'a1-essen-fruehstueck', 'title_vi' => 'Buổi sáng', 'level' => 'A1'];
        $d->cards[0]->topic = 'a1-essen-sang';
    });
    expect(maLoiChayThu(ChayThu::lap($baTang)))->toContain(['topic_depth', 'topics/2/parent'])
        ->and(maLoiChayThu(ChayThu::lap(fileMauNhap(fn ($d) => $d->course = 'tieng-anh'))))->toBe([['course', 'course']]);

    DB::table('content_sources')->insert(['code' => 'tu-soan-a1-essen', 'name' => 'x', 'commercial_use' => 'unknown', 'created_at' => 1]);
    expect(maLoiChayThu(ChayThu::lap(fileMauNhap())))->toBe([['source_license', 'source/license']]);
    DB::table('content_sources')->where('code', 'tu-soan-a1-essen')->update(['commercial_use' => 'allowed']);
    expect(ChayThu::lap(fileMauNhap())['errors'])->toBe([]);

    DB::table('topics')->insert(['lang' => 'de', 'depth' => 2, 'code' => 'x1', 'slug' => 'a1-essen', 'name_vi' => 'Khác', 'created_at' => 1]);
    expect(maLoiChayThu(ChayThu::lap(fileMauNhap())))->toBe([['slug_taken', 'topics/0/key']]);
});

it('ánh xạ thẻ: mạo từ, giống (pl → p), số nhiều, dạng chia, nghĩa, câu ví dụ, dạng để tra, phần thêm', function () {
    $kq = ChayThu::lap(fileMauNhap(fn ($d) => $d->cards[1]->gender = 'pl'));
    $apfel = mucChayThu($kq, 'card', 'de-apfel')['data'];
    $milch = mucChayThu($kq, 'card', 'de-milch')['data'];
    $bestellen = mucChayThu($kq, 'card', 'de-bestellen')['data'];

    expect($apfel['dong'])->toMatchArray(['front' => 'der Apfel', 'article' => 'der', 'gender' => 'm', 'pos' => 'noun', 'forms' => 'die Äpfel', 'level' => 1, 'collection' => 'vocab'])
        ->and($apfel['dong']['extra'])->toBe(['lemma' => 'Apfel', 'origin' => 'fact'])
        ->and($apfel['con']['dich'])->toBe(['vi' => 'quả táo', 'en' => 'apple'])
        ->and($apfel['con']['vi_du'])->toBe([['sentence' => 'Ich esse jeden Morgen einen Apfel.', 'translations' => ['vi' => 'Mỗi sáng tôi ăn một quả táo.'], 'is_manual' => 1]])
        ->and($apfel['con']['dang'])->toContain(['apfel', 'lemma'])->toContain(['äpfel', 'plural'])
        ->and($milch['dong'])->toMatchArray(['gender' => 'p', 'note' => 'Thường không dùng số nhiều.', 'forms' => null])
        ->and($bestellen['dong'])->toMatchArray(['pos' => 'verb', 'article' => null, 'forms' => 'bestellt · hat bestellt'])
        ->and($bestellen['con']['dich'])->toBe(['vi' => 'gọi món; đặt hàng', 'en' => 'to order'])
        ->and($bestellen['con']['dang'])->toContain(['bestellt', 'conj'])
        ->and(mb_strtolower($apfel['dong']['search_text']))->toContain('quả táo')->toContain('apfel');
});

it('ánh xạ bài, câu, động từ: khối, chỗ trống ____, sắp xếp có mảnh câu, câu dịch thành điền từ, bảng chia Präsens', function () {
    $kq = ChayThu::lap(fileMauNhap());
    $bai = mucChayThu($kq, 'grammar', 'a1-artikel')['data']['dong'];
    $cau = fn (string $k) => mucChayThu($kq, 'exercise', $k)['data']['dong'];

    expect($bai)->toMatchArray(['slug' => 'a1-artikel', 'title' => 'Ba mạo từ der, die, das', 'level' => 1, '_chuong' => 'A1-10'])
        ->and($bai['blocks'][0])->toBe(['t' => 'p', 'x' => 'Danh từ tiếng Đức có ba giống. Học danh từ luôn học kèm mạo từ. Số nhiều luôn dùng die.'])
        ->and($bai['blocks'][1]['t'])->toBe('tbl')->and($bai['blocks'][1]['rows'][0][0])->toBe(['Giống', 1, 1])
        ->and($bai['blocks'][2])->toBe(['t' => 'ex', 'x' => 'Das Brötchen ist frisch.', 'L' => ['vi' => 'Cái bánh mì nhỏ còn mới.']])
        ->and($cau('a1-essen-1'))->toMatchArray(['kind' => 'mc', 'prompt' => 'Chọn mạo từ đúng: ____ Apfel', 'answers' => ['der'], 'choices' => ['der', 'die', 'das'], '_bo' => 'a1-essen', 'sort' => 0])
        ->and($cau('a1-essen-2'))->toMatchArray(['kind' => 'fill', 'prompt' => 'Ich ____ zwei Brötchen, bitte. (möchten)', 'choices' => null, 'explanation' => 'Ngôi ich của möchten là möchte.'])
        ->and($cau('a1-essen-3'))->toMatchArray(['kind' => 'order', 'prompt' => '', 'answers' => ['Wir möchten bestellen']])
        ->and($cau('a1-essen-3')['extra']['tokens'])->toBe(['Wir', 'bestellen', 'möchten'])
        ->and($cau('a1-essen-4'))->toMatchArray(['kind' => 'fill', 'extra' => ['label' => 'Dịch sang tiếng Đức'], 'answers' => ['Kaufst du bitte Milch?', 'Kannst du bitte Milch kaufen?']])
        ->and(mucChayThu($kq, 'set', 'a1-essen')['data']['dong'])->toMatchArray(['level' => 1, '_bai' => null, 'section' => 'level', 'group_name' => 'Bài mẫu tự soạn: Ăn uống A1'])
        ->and(mucChayThu($kq, 'verb', 'essen')['data']['dong'])->toMatchArray([
            'meanings' => ['vi' => 'ăn'], 'form_du' => 'isst', 'form_er' => 'isst', 'preterite' => 'aß', 'perfect' => 'hat gegessen', 'auxiliary' => 'haben',
            'conjugation' => ['pres' => ['esse', 'isst', 'isst', 'essen', 'esst', 'essen']], '_the' => null,
        ]);
});

it('bài tập trỏ bài ngữ pháp có sẵn (@slug): không có thì missing_ref; mọi câu cùng một bài thì bộ gắn với bài đó', function () {
    (new NoiDungThuSeeder)->tao();

    $kq = ChayThu::lap(fileMauNhap(function ($d) {
        foreach ($d->exercises as $x) {
            $x->grammar = '@g-A1-22';
        }
    }));
    expect($kq['errors'])->toBe([])->and(mucChayThu($kq, 'set', 'a1-essen')['data']['dong'])->toMatchArray(['_bai' => 'g-A1-22', 'title' => 'Genus: der, die, das  ·  Giống: der, die, das']);

    expect(maLoiChayThu(ChayThu::lap(fileMauNhap(fn ($d) => $d->exercises[0]->grammar = '@khong-co'))))->toBe([['missing_ref', 'exercises/0/grammar']]);
});
