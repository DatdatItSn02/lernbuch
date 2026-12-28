<?php

use App\Models\User;
use App\Support\BanDichAnh;
use App\Support\DichMay\KhoBanDich;
use Illuminate\Support\Facades\DB;

// docs/viec-moi-tieng.md bước 7: nghĩa của câu đọc theo, câu dịch, bảng từ, mục tiêu, ghi chú, bài mẫu, mô tả mức điểm theo tiếng giao diện;
// lựa chọn viết bằng tiếng Anh ở câu từ vựng có chữ để hiện, máy chủ vẫn chấm theo chữ gốc. Dữ liệu tự viết.

beforeEach(fn () => $this->seed());

/** @param array<string, string> $ban  chữ gốc (cặp thì "Đức | Anh") → bản tiếng Việt */
function napBanDich(array $ban): void
{
    $bay = time();

    foreach ($ban as $goc => $vi) {
        DB::table('content_translations')->insert(['lang' => 'vi', 'src_hash' => KhoBanDich::khoa($goc), 'src_text' => $goc, 'text' => $vi, 'kind' => 'lernweb', 'ref' => 'thu',
            'origin' => 'machine', 'created_at' => $bay, 'updated_at' => $bay]);
    }
}

function layTheoTieng(string $tieng, string $duong): mixed
{
    test()->actingAs(User::factory()->create(['ui_locale' => $tieng]));

    return test()->getJson($duong)->assertOk()->json('data');
}

/** @return array{bai: int, tu: int, tfn: int} */
function baiDocCoBangTu(array $sai): array
{
    $bai = taoBaiDoc(['code' => 'lesen-t-01', 'objective' => 'Understand a shopping trip.', 'glossary' => json_encode([
        ['de' => 'die Kasse', 'en' => 'checkout'], ['de' => 'frisch', 'en' => 'fresh'], ['de' => 'nett', 'en' => 'nice'], ['de' => 'schön', 'en' => 'pleasant']])]);
    $tu = taoCauHoiDoc($bai, ['sort' => 1, 'kind' => 'vocab', 'question' => 'die Kasse', 'answer' => 'checkout', 'distractors' => json_encode($sai), 'evidence' => null,
        'extra' => json_encode(['opt_lang' => 'en'])]);
    $tfn = taoCauHoiDoc($bai, ['sort' => 2, 'type' => 'tfn', 'question' => 'Anna hat einen Hund.', 'answer' => 'nicht', 'distractors' => '[]', 'evidence' => null,
        'extra' => json_encode(['note' => 'The text does not mention pets.'])]);
    taoCauHoiDoc($bai, ['sort' => 3, 'type' => 'open', 'question' => 'Was kaufen Sie gern?', 'answer' => '', 'distractors' => '[]', 'evidence' => null,
        'extra' => json_encode(['sample_de' => 'Ich kaufe gern Obst.', 'sample_en' => 'I like buying fruit.', 'criteria' => ['Antwort']])]);
    napBanDich(['Understand a shopping trip.' => 'Hiểu một chuyến đi mua sắm.', 'die Kasse | checkout' => 'quầy thu ngân', 'frisch | fresh' => 'tươi', 'nett | nice' => 'dễ chịu',
        'schön | pleasant' => 'dễ chịu', 'bakery' => 'tiệm bánh', 'The text does not mention pets.' => 'Bài không nhắc đến thú nuôi.', 'I like buying fruit.' => 'Tôi thích mua trái cây.']);

    return ['bai' => $bai, 'tu' => $tu, 'tfn' => $tfn];
}

it('cay: dịch trường được nêu tên và cặp câu ở mọi tầng, một truy vấn; trường khác, chữ chưa dịch giữ nguyên; giao diện tiếng Anh không truy vấn', function () {
    napBanDich(['Food' => 'Ăn uống', 'Ich esse. | I eat.' => 'Tôi ăn.']);
    $d = ['topic' => 'Food', 'title' => 'Food', 'so' => 3, 'ds' => [['text' => 'Ich esse.', 'en' => 'I eat.'], ['text' => 'Er isst.', 'en' => 'He eats.'], ['en' => 'I eat.', 'x' => null]]];
    app()->setLocale('vi');
    DB::enableQueryLog();
    $vi = BanDichAnh::cay($d, ['topic']);
    expect(DB::getQueryLog())->toHaveCount(1)
        ->and($vi)->toBe(['topic' => 'Ăn uống', 'title' => 'Food', 'so' => 3, 'ds' => [['text' => 'Ich esse.', 'en' => 'Tôi ăn.'], ['text' => 'Er isst.', 'en' => 'He eats.'], ['en' => 'I eat.', 'x' => null]]]);

    app()->setLocale('en');
    DB::flushQueryLog();
    expect(BanDichAnh::cay($d, ['topic']))->toBe($d)->and(DB::getQueryLog())->toBe([]);
});

it('bài đọc: mục tiêu, bảng từ, bài mẫu, ghi chú sau khi chấm theo tiếng giao diện; câu từ vựng chấm theo chữ gốc', function () {
    ['bai' => $bai, 'tu' => $tu, 'tfn' => $tfn] = baiDocCoBangTu(['fresh', 'nice', 'bakery']);
    $en = layTheoTieng('en', "/api/v1/doc/{$bai}");
    $vi = layTheoTieng('vi', "/api/v1/doc/{$bai}");
    $cau = fn (array $d) => collect($d['questions'])->firstWhere('id', $tu);

    expect($vi['objective'])->toBe('Hiểu một chuyến đi mua sắm.')->and(array_column($vi['glossary'], 'en'))->toBe(['quầy thu ngân', 'tươi', 'dễ chịu', 'dễ chịu'])
        ->and(collect($vi['questions'])->firstWhere('type', 'open')['sample'])->toBe(['de' => 'Ich kaufe gern Obst.', 'en' => 'Tôi thích mua trái cây.'])
        ->and($cau($vi)['options'])->toBe($cau($en)['options'])
        ->and(array_combine($cau($vi)['options'], $cau($vi)['options_text']))->toEqual(['checkout' => 'quầy thu ngân', 'fresh' => 'tươi', 'nice' => 'dễ chịu', 'bakery' => 'tiệm bánh'])
        ->and($en['objective'])->toBe('Understand a shopping trip.')->and(array_column($en['glossary'], 'en'))->toBe(['checkout', 'fresh', 'nice', 'pleasant'])
        ->and($cau($en))->not->toHaveKey('options_text');

    $nop = ['answers' => [['question_id' => $tu, 'choice' => 'checkout'], ['question_id' => $tfn, 'choice' => 'nicht']]];
    $this->postJson("/api/v1/doc/{$bai}/tra-loi", $nop)->assertOk()->assertJsonPath('data.correct', 2)->assertJsonPath('data.results.1.note', 'Bài không nhắc đến thú nuôi.');
    $this->actingAs(User::factory()->create(['ui_locale' => 'en']))->postJson("/api/v1/doc/{$bai}/tra-loi", $nop)
        ->assertOk()->assertJsonPath('data.results.1.note', 'The text does not mention pets.');
});

it('câu từ vựng: hai lựa chọn dịch ra giống nhau, hay có lựa chọn chưa dịch được, thì hiện chữ gốc cho cả câu', function (array $sai) {
    ['bai' => $bai, 'tu' => $tu] = baiDocCoBangTu($sai);
    expect(collect(layTheoTieng('vi', "/api/v1/doc/{$bai}")['questions'])->firstWhere('id', $tu))->not->toHaveKey('options_text');
})->with(['trùng nghĩa' => [['nice', 'pleasant']], 'chưa dịch' => [['fresh', 'garden']]]);

it('câu đọc theo: chủ đề và nghĩa theo tiếng giao diện', function () {
    $bay = time();
    DB::table('speaking_sentences')->insert(['code' => 'T-1', 'lang' => 'de', 'level' => 1, 'group_key' => 'a1-food', 'topic' => 'Food', 'grammar' => 'Präsens', 'text' => 'Ich esse Brot.',
        'meaning_en' => 'I eat bread.', 'status' => 'published', 'access_tier' => 1, 'sort' => 0, 'created_at' => $bay, 'updated_at' => $bay]);
    napBanDich(['Food' => 'Ăn uống', 'I eat bread.' => 'Tôi ăn bánh mì.']);

    expect(layTheoTieng('vi', '/api/v1/noi/doc-theo')['groups'][0]['topic'])->toBe('Ăn uống')
        ->and(layTheoTieng('vi', '/api/v1/noi/doc-theo/a1-food'))->toMatchArray(['topic' => 'Ăn uống'])
        ->and(layTheoTieng('vi', '/api/v1/noi/doc-theo/a1-food')['sentences'][0])->toMatchArray(['text' => 'Ich esse Brot.', 'en' => 'Tôi ăn bánh mì.'])
        ->and(layTheoTieng('en', '/api/v1/noi/doc-theo/a1-food')['sentences'][0]['en'])->toBe('I eat bread.');
});
