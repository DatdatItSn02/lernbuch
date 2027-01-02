<?php

use App\Models\User;
use App\Support\Doc\BaiDoc;
use App\Support\Doc\TuKho;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// Từ khó được tô trong bài đọc (docs/viec-tu-kho-bai-doc.md): dữ liệu, gắn lúc nhập, API của bài, API chữ có nghĩa

beforeEach(fn () => $this->seed());

$than = "Lena steht früh auf.\n\nDie Kasse ist zu, sie sagt: „Alles klar.“";
$mau = [
    'bai' => ['x-1' => [
        ['steht ... auf', 0, 'steht … auf', [[5, 10], [16, 19]], 'aufstehen'],
        ['die Kasse, -n', 1, 'Die Kasse', [[0, 9]]],
        ['Alles klar.', 1, 'Alles klar', [[29, 39]]],
    ]],
    'them' => ['x-1' => [['de' => 'Alles klar.', 'en' => 'all right']]],
];
$bang = [['de' => 'früh', 'en' => 'early'], ['de' => 'steht ... auf', 'en' => 'gets up'], ['de' => 'die Kasse, -n', 'en' => 'checkout', 'focus' => true]];

it('file dữ liệu thật: mỗi mục đủ phần, mảnh xếp theo thứ tự, không chồng nhau trong một đoạn; mục viết thêm nào cũng được tô và có nghĩa Việt', function () {
    $d = TuKho::doc((string) config('lernweb.tu_kho'));
    $loi = [];
    $dich = [];
    foreach (file(base_path('database/data/ban-dich/vi/tu-kho.jsonl')) ?: [] as $l) {
        $x = json_decode($l, true);
        $dich[$x['de'].'|'.$x['en']] = $x['vi'];
    }

    foreach ($d['bai'] as $ma => $muc) {
        $cho = [];
        foreach ($muc as $m) {
            $dai = array_map(fn (string $s) => mb_strlen($s), explode(TuKho::NOI, $m[2]));
            foreach ($m[3] as $i => [$a, $b]) {
                $cho[$m[1]][] = [$a, $b];
                if ($b - $a !== ($dai[$i] ?? 0)) {
                    $loi[] = "{$ma} {$m[0]}: độ dài mảnh";
                }
            }
        }
        foreach ($cho as $p => $o) {
            sort($o);
            foreach (array_slice($o, 1) as $i => $x) {
                if ($x[0] < $o[$i][1]) {
                    $loi[] = "{$ma} đoạn {$p}: chồng nhau";
                }
            }
        }
        foreach ($d['them'][$ma] ?? [] as $t) {
            if (! in_array($t['de'], array_column($muc, 0), true) || ($dich[$t['de'].'|'.$t['en']] ?? '') === '') {
                $loi[] = "{$ma} {$t['de']}: mục thêm không tô hoặc chưa dịch";
            }
        }
    }

    expect($loi)->toBe([])->and(count($d['bai']))->toBe(113);
});

it('gắn: mục đúng chỗ có mark và nguyên mẫu, mục viết thêm vào cuối; sai chữ, sai vị trí, không có trong bảng từ thì bỏ và đếm', function () use ($than, $mau, $bang) {
    $r = TuKho::gan($mau, 'x-1', $than, $bang);
    expect($r)->toMatchArray(['to' => 3, 'them' => 1, 'lech' => 0])
        ->and($r['bang'][0])->toBe(['de' => 'früh', 'en' => 'early'])
        ->and($r['bang'][1])->toBe(['de' => 'steht ... auf', 'en' => 'gets up', 'base' => 'aufstehen', 'mark' => ['p' => 0, 'at' => [[5, 10], [16, 19]], 'text' => 'steht … auf']])
        ->and($r['bang'][3]['mark']['text'])->toBe('Alles klar');

    $sai = $mau;
    $sai['bai']['x-1'] = [
        ['früh', 0, 'früh', [[0, 4]]], ['früh', 9, 'früh', [[11, 15]]], ['früh', 0, 'früh', []], ['lạ', 0, 'früh', [[11, 15]]],
        ['steht ... auf', 0, 'auf … steht', [[16, 19], [5, 10]]],
    ];
    expect(TuKho::gan($sai, 'x-1', $than, $bang))->toMatchArray(['to' => 0, 'lech' => 5])
        ->and(TuKho::gan($mau, 'bai-khac', $than, $bang))->toMatchArray(['bang' => $bang, 'to' => 0, 'them' => 0, 'lech' => 0]);
});

it('file hỏng thì báo lỗi', fn () => TuKho::doc('/khong/co.json'))->throws(RuntimeException::class);

it('chữ đầu thẻ nghĩa gọn lại', function (string $vao, string $ra) {
    expect(TuKho::dau($vao))->toBe($ra);
})->with([['drehte ... zu', 'drehte … zu'], ['...,. nehme ich an', 'nehme ich an'], ['Glaubst du ...?', 'Glaubst du?'], ['Ich komme aus ...', 'Ich komme aus'], ['das Ehepaar, -e', 'das Ehepaar, -e'], ['...', '...']]);

it('API của bài: mục được tô có head, mark, thẻ trùng đúng chữ kèm sao; sửa chữ trong bài thì bỏ chỗ tô; không lộ gì khi bài không có', function () use ($than, $mau, $bang) {
    $m = (new NoiDungThuSeeder)->tao();
    $dung = $m->themThe('t-so.v', 'aufstehen', 'verb', null, 1, 1, 1, ['vi' => 'dậy'], ['lemma' => ['aufstehen']]);
    $kasse = $m->themThe('t-so.v', 'die Kasse', 'noun', null, 1, 1, 1, ['vi' => 'quầy'], ['lemma' => ['kasse']], 'die');
    $m->themThe('t-so.v', 'das Alles', 'noun', null, 1, 1, 1, ['vi' => 'tất cả'], ['lemma' => ['alles klar']], 'das');
    $bai = taoBaiDoc(['body' => $than, 'glossary' => json_encode(TuKho::gan($mau, 'x-1', $than, $bang)['bang'])]);
    $this->actingAs($user = User::factory()->create());
    DB::table('user_card_notes')->insert(['user_id' => $user->id, 'card_id' => $kasse, 'is_starred' => 1, 'created_at' => time(), 'updated_at' => time()]);

    $g = $this->getJson("/api/v1/doc/{$bai}")->assertOk()->json('data.glossary');
    expect($g[0])->toBe(['de' => 'früh', 'en' => 'early'])
        ->and($g[1])->toMatchArray(['head' => 'steht … auf', 'base' => 'aufstehen', 'card' => ['id' => $dung, 'starred' => false]])
        ->and($g[1]['mark'])->toEqual(['p' => 0, 'at' => [[5, 10], [16, 19]], 'text' => 'steht … auf'])
        ->and($g[2])->toMatchArray(['focus' => true, 'card' => ['id' => $kasse, 'starred' => true]])
        ->and($g[3])->not->toHaveKey('card');

    DB::table('reading_texts')->where('id', $bai)->update(['body' => str_replace('Lena', 'Helena', $than)]);
    $g = $this->getJson("/api/v1/doc/{$bai}")->json('data.glossary');
    expect($g[1])->toBe(['de' => 'steht ... auf', 'en' => 'gets up'])->and($g[2])->toHaveKey('mark');
});

it('nhập gói doc: dùng tu-kho.json cạnh lesen.json, chạy lại không đổi gì', function () {
    $chay = function (): array {
        $json = tempnam(sys_get_temp_dir(), 'lwt');
        $this->artisan('app:nhap-lernweb', ['goi' => 'doc', 'nguon' => base_path('tests/fixtures/lernweb'), '--json' => $json, '--ghi' => true])->assertExitCode(0)->run();

        return json_decode((string) file_get_contents($json), true);
    };
    $bc = $chay();
    expect($bc['so'])->toMatchArray(['tu_kho' => 6, 'tu_kho_them' => 3])->and($bc['canh_bao'])->toBe([]);
    $b = DB::table('reading_texts')->where('code', 'lesen-a1-01')->first();
    $g = collect(json_decode($b->glossary, true))->keyBy('de');
    expect($g['dabei haben']['mark']['text'])->toBe('hat … dabei')->and($g['der See'])->not->toHaveKey('mark')
        ->and(mb_substr(BaiDoc::doan($b->body)[2], ...[$g['treffen']['mark']['at'][0][0], 6]))->toBe('trifft');
    expect($chay()['ghi']['bai_doc'])->toMatchArray(['tao' => 0, 'sua' => 0]);
});

it('chữ nào bấm vào có nghĩa: đếm theo thứ tự chữ, bỏ số và chữ không có thẻ; câu hỏi sai dạng thì 422', function () {
    (new NoiDungThuSeeder)->tao();
    $this->actingAs(User::factory()->create());
    $hoi = fn (array $cau) => $this->getJson('/api/v1/tra-chu/co-nghia?'.http_build_query(['cau' => $cau]));

    // Anna(0) backt(1) 2(2) Brote(3) heute(4)
    $lan1 = $hoi(['Anna backt 2 Brote heute.', 'Xyz!', '…'])->assertOk()->json('data');
    expect($lan1)->toBe([[1, 3], [], []])->and($hoi(['Anna backt 2 Brote heute.'])->json('data'))->toBe([[1, 3]]);
    $hoi([])->assertStatus(422);
    $hoi(array_fill(0, 13, 'Brot'))->assertStatus(422);
    $hoi([str_repeat('a', 601)])->assertStatus(422);
});
