<?php

use App\Models\User;
use App\Support\DichMay\KhoBanDich;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

// G3 tuần 3, mục tự kiểm 6 và 7: API trả bản dịch máy cho người dùng giao diện tiếng Anh; giao diện tiếng Việt không đổi.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao()->taoLuyenTap();
    config(['app.ngon_ngu_giao_dien' => ['en', 'vi']]);
});

function nguoiDungTieng(string $tieng): User
{
    return User::factory()->create(['ui_locale' => $tieng]);
}

/** Bốn lời gọi người học hay dùng, để so trước và sau khi có bản dịch. */
function bonLoiGoi(NoiDungThuSeeder $m): array
{
    return [
        test()->getJson('/api/v1/ngu-phap/g-A1-22')->assertOk()->json('data'),
        // lựa chọn trắc nghiệm được trộn mỗi lần: xếp lại trước khi so
        array_map(function (array $c) {
            if (is_array($c['options'])) {
                sort($c['options']);
            }

            return $c;
        }, test()->getJson('/api/v1/bai-tap/phien?bo=bt-LB3&thu_tu=1&n=20')->assertOk()->json('data')),
        test()->getJson('/api/v1/bai-tap')->assertOk()->json('data'),
        test()->getJson('/api/v1/the/'.$m->the['das Brötchen'])->assertOk()->json('data'),
    ];
}

it('giao diện tiếng Việt: bài, phiên, danh sách bộ, thẻ giống hệt dù database có bản dịch; không có khoá mt, vi; translation null', function () {
    $this->actingAs(nguoiDungTieng('vi'));
    $truoc = bonLoiGoi($this->m);
    $this->m->taoBanDich();
    $sau = bonLoiGoi($this->m);

    expect($sau)->toBe($truoc)
        ->and($sau[0]['translation'])->toBeNull()
        ->and($sau[0]['blocks'])->toEqual(json_decode((string) DB::table('grammar_lessons')->where('slug', 'g-A1-22')->value('blocks'), true))
        ->and($sau[1][0])->not->toHaveKeys(['mt', 'vi'])
        ->and($sau[3])->not->toHaveKeys(['mt', 'vi']);
});

it('bài ngữ pháp tiếng Anh: khối có bản dịch được thay, cờ mt và vi đúng, bản đã duyệt không có mt; chỉ một truy vấn bản dịch', function () {
    $this->m->taoBanDich();
    $this->actingAs(nguoiDungTieng('en'));

    $truyVan = 0;
    DB::listen(function ($q) use (&$truyVan) {
        $truyVan += str_contains($q->sql, 'content_translations') ? 1 : 0;
    });
    $b = $this->getJson('/api/v1/ngu-phap/g-A1-22')->assertOk()->json('data');
    expect($truyVan)->toBe(1);

    $khoi = collect($b['blocks']);
    expect($khoi->pluck('t')->all())->toBe(['fm', 'tipl', 'h2', 'ex', 'ex', 'h2', 'tbl', 'recap'])
        ->and($b['blocks'][2])->toBe(['t' => 'h2', 'x' => 'Examples'])
        ->and($b['blocks'][5])->toBe(['t' => 'h2', 'x' => 'Bảng mạo từ', 'vi' => true])
        ->and($b['blocks'][6]['vi'])->toBeTrue()
        ->and($b['blocks'][6]['rows'][0][1][0])->toBe('giống đực')
        ->and($b['blocks'][7])->toBe(['t' => 'recap', 'x' => 'Always learn a noun together with its article: der Tisch, die Lampe, das Buch.', 'mt' => true])
        // khối đã có tiếng Anh (L) giữ nguyên, không cờ
        ->and($b['blocks'][3])->not->toHaveKeys(['mt', 'vi'])
        ->and($b['translation'])->toBe(['machine' => 1, 'missing' => 2]);
});

it('?goc=1 trả nguyên bản gốc; sửa chuỗi gốc thì về tiếng Việt kèm cờ vi', function () {
    $this->m->taoBanDich();
    $this->actingAs(nguoiDungTieng('en'));
    $goc = json_decode((string) DB::table('grammar_lessons')->where('slug', 'g-A1-22')->value('blocks'), true);

    $b = $this->getJson('/api/v1/ngu-phap/g-A1-22?goc=1')->assertOk()->json('data');
    expect($b['blocks'])->toEqual($goc)->and($b['translation'])->toBeNull();

    $goc[7]['x'] = 'Học danh từ luôn kèm mạo từ (đã sửa).';
    DB::table('grammar_lessons')->where('slug', 'g-A1-22')->update(['blocks' => json_encode($goc, JSON_UNESCAPED_UNICODE)]);
    $b = $this->getJson('/api/v1/ngu-phap/g-A1-22')->json('data');
    expect($b['blocks'][7])->toBe(['t' => 'recap', 'x' => 'Học danh từ luôn kèm mạo từ (đã sửa).', 'vi' => true])
        ->and($b['translation'])->toBe(['machine' => 0, 'missing' => 3]);
});

it('phiên tiếng Anh: giải thích được dịch, cờ mt và vi; đề chỉ dịch phần trong ngoặc; đáp án, lựa chọn không đổi; chấm như cũ', function () {
    $this->m->taoBanDich();
    DB::table('exercises')->where('id', $this->m->cau['lb3:2'])->update(['prompt' => '____ Lampe ist hell. (cái đèn)']);
    DB::table('content_translations')->insert(['lang' => 'en', 'src_hash' => KhoBanDich::khoa('____ Lampe ist hell. (cái đèn)'),
        'src_text' => '____ Lampe ist hell. (cái đèn)', 'text' => '____ Lampe ist hell. (the lamp)', 'kind' => 'ex_prompt', 'origin' => 'machine',
        'created_at' => time(), 'updated_at' => time()]);
    $this->actingAs(nguoiDungTieng('en'));

    $ds = collect($this->getJson('/api/v1/bai-tap/phien?bo=bt-LB3&thu_tu=1&n=20')->assertOk()->json('data'))->keyBy('id');
    $c1 = $ds[$this->m->cau['lb3:1']];
    $c2 = $ds[$this->m->cau['lb3:2']];

    expect($c1)->toMatchArray(['explanation' => 'Tisch is masculine: der Tisch.', 'label' => 'Chọn đáp án đúng', 'mt' => true, 'vi' => ['label'],
        'answers' => ['Der'], 'prompt' => '____ Tisch ist neu.'])
        ->and($c1['options'])->toEqualCanonicalizing(['Der', 'Die', 'Das'])
        ->and($c2)->toMatchArray(['prompt' => '____ Lampe ist hell. (the lamp)', 'answers' => ['Die'], 'mt' => true])
        ->and($c2['vi'])->toBe(['explanation', 'label']);

    $xong = (int) now()->getTimestampMs();
    $r = $this->postJson('/api/v1/bai-tap/ket-qua', ['uid' => (string) Str::ulid(), 'mode' => 'set', 'grading' => 'instant', 'set' => 'bt-LB3',
        'started_at_ms' => $xong - 60000, 'finished_at_ms' => $xong,
        'items' => [['id' => $this->m->cau['lb3:1'], 'answer' => 'Der'], ['id' => $this->m->cau['lb3:2'], 'answer' => 'Die']]])->assertOk();
    expect($r->json('data.correct'))->toBe(2);
});

it('tên bộ tiếng Anh: title_en trước, rồi bản dịch, rồi tiếng Việt; thẻ: ghi chú, mẹo được dịch kèm cờ', function () {
    DB::table('exercise_sets')->where('id', $this->m->bo['dx-g1-1A'])->update(['title_en' => '1A · Fill in der / die / das']);
    DB::table('content_translations')->insert([
        ['lang' => 'en', 'src_hash' => KhoBanDich::khoa('Giống danh từ & mạo từ (der / die / das)'), 'src_text' => 'Giống danh từ & mạo từ (der / die / das)',
            'text' => 'Noun gender & articles (der / die / das)', 'kind' => 'set_title', 'origin' => 'machine', 'reviewed_at' => null, 'created_at' => time(), 'updated_at' => time()],
        ['lang' => 'en', 'src_hash' => KhoBanDich::khoa('Số nhiều giống số ít: ein Brötchen, zwei Brötchen.'), 'src_text' => 'Số nhiều giống số ít: ein Brötchen, zwei Brötchen.',
            'text' => 'Plural same as singular: ein Brötchen, zwei Brötchen.', 'kind' => 'card_tip', 'origin' => 'human', 'reviewed_at' => time(), 'created_at' => time(), 'updated_at' => time()],
    ]);
    DB::table('cards')->where('id', $this->m->the['das Brötchen'])->update(['note' => 'Ghi chú chưa dịch.']);
    $this->actingAs(nguoiDungTieng('en'));

    $bo = collect($this->getJson('/api/v1/bai-tap')->json('data.sets'))->keyBy('slug');
    expect($bo['bt-LB3']['title'])->toBe('Noun gender & articles (der / die / das)')
        ->and($bo['dx-g1-1A']['title'])->toBe('1A · Fill in der / die / das')
        ->and($bo['pl-e']['title'])->toBe('Số nhiều: Thêm -e')
        ->and(collect($this->getJson('/api/v1/ngu-phap/g-A1-22')->json('data.sets'))->pluck('title')->all())
        ->toBe(['Noun gender & articles (der / die / das)', '1A · Fill in der / die / das']);

    $the = $this->getJson('/api/v1/the/'.$this->m->the['das Brötchen'])->assertOk()->json('data');
    expect($the)->toMatchArray(['tip' => 'Plural same as singular: ein Brötchen, zwei Brötchen.', 'note' => 'Ghi chú chưa dịch.', 'mt' => false, 'vi' => ['note']]);
});
