<?php

use App\Models\User;
use App\Support\Doc\BaiDoc;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G5 tuần 5, mục tự kiểm 1, 2: thư viện bài đọc (chỉ bài đã xuất bản, xếp đúng, tiến độ theo từng người) và không lộ đáp án.

beforeEach(function () {
    $this->seed();
    $this->actingAs($this->u = User::factory()->create());
});

it('danh sách: chỉ bài đã xuất bản; xếp theo cấp (chưa xếp cấp cuối), thứ tự, mã; read và quiz theo từng người', function () {
    $c = taoBaiDoc(['title' => 'C', 'level' => null]);
    $b = taoBaiDoc(['title' => 'B', 'level' => 2, 'sort' => 1]);
    $a2 = taoBaiDoc(['title' => 'A2', 'level' => 1, 'sort' => 5]);
    $a1 = taoBaiDoc(['title' => 'A1', 'level' => 1, 'sort' => 1, 'kind' => 'news', 'source_url' => 'https://example.org/x']);
    taoBaiDoc(['title' => 'Nháp', 'status' => 'draft']);
    taoBaiDoc(['title' => 'Ẩn', 'status' => 'archived']);
    taoBaiDoc(['title' => 'Xoá', 'deleted_at' => time()]);
    taoBaiDoc(['title' => 'Anh', 'lang' => 'en']);
    taoCauHoiDoc($a1);
    taoCauHoiDoc($a1, ['status' => 'draft']);
    taoCauHoiDoc($a1, ['deleted_at' => time()]);
    DB::table('reading_progress')->insert(['user_id' => $this->u->id, 'text_id' => $a1, 'read_at' => time(), 'quiz_correct' => 1, 'quiz_total' => 1, 'quiz_at' => time()]);
    DB::table('reading_progress')->insert(['user_id' => User::factory()->create()->id, 'text_id' => $b, 'read_at' => time()]);

    $ds = $this->getJson('/api/v1/doc')->assertOk()->json('data');
    expect(array_column($ds, 'id'))->toBe([$a1, $a2, $b, $c])
        ->and($ds[0])->toBe(['id' => $a1, 'title' => 'A1', 'kind' => 'news', 'level' => 'A1', 'words' => BaiDoc::soTu(THAN_BAI_DOC), 'questions' => 1, 'read' => true, 'quiz' => ['correct' => 1, 'total' => 1],
            'code' => null, 'teaser' => BaiDoc::moDau(THAN_BAI_DOC)])
        ->and($ds[2])->toMatchArray(['level' => 'A2', 'read' => false, 'quiz' => null, 'questions' => 0])
        ->and($ds[3]['level'])->toBeNull();
});

it('đoạn mở đầu: trọn câu trong 220 ký tự; câu quá dài thì cắt ở ranh giới từ; bài ngắn giữ nguyên', function () {
    expect(BaiDoc::moDau("Kurz.\n\nUnd  gut."))->toBe('Kurz. Und gut.')
        ->and(BaiDoc::moDau(''))->toBe('');
    $cau = 'Heute ist ein schöner Tag im Park und wir gehen spazieren. ';
    $m = BaiDoc::moDau(str_repeat($cau, 8));
    expect($m)->toBe(trim(str_repeat($cau, 3)))->and(mb_strlen($m))->toBeLessThanOrEqual(BaiDoc::MO_DAU_TOI_DA);
    // Tiêu đề phụ của bài nhập: câu hỏi giữ chữ, tên mục bỏ cả dòng, không bao giờ lộ ký hiệu
    expect(BaiDoc::moDau("## Was sind Ihre Aufgaben?\n\nIch wohne im Turm."))->toBe('Was sind Ihre Aufgaben? Ich wohne im Turm.')
        ->and(BaiDoc::moDau("## Am See\r\n\r\nTom schwimmt.\n\n## Wer kommt?\r\nMia kommt."))->toBe('Tom schwimmt. Wer kommt? Mia kommt.')
        ->and(BaiDoc::moDau('Platz #1 im Kino.'))->toBe('Platz #1 im Kino.');
    // Lời thoại: dấu câu nằm trong ngoặc kép
    expect(BaiDoc::moDau('„Willkommen im Venedig des Nordens und an der schönen Elbe!“ sagte er '.str_repeat('und lachte laut ', 20)))
        ->toBe('„Willkommen im Venedig des Nordens und an der schönen Elbe!“');
    // Một câu dài không dấu câu
    $dai = BaiDoc::moDau(str_repeat('Straßenbahnhaltestelle ', 30));
    expect($dai)->toEndWith('Straßenbahnhaltestelle …')->and(mb_strlen($dai))->toBeLessThanOrEqual(BaiDoc::MO_DAU_TOI_DA + 2);
});

it('bài nháp, đã ẩn, đã xoá: không có trong danh sách và 404 ở cả ba route có {id}', function () {
    $nhap = taoBaiDoc(['status' => 'draft']);
    $an = taoBaiDoc(['status' => 'archived']);
    $xoa = taoBaiDoc(['deleted_at' => time()]);

    expect($this->getJson('/api/v1/doc')->json('data'))->toBe([]);
    foreach ([$nhap, $an, $xoa, 999999] as $id) {
        taoCauHoiDoc($id);
        $this->getJson("/api/v1/doc/{$id}")->assertNotFound();
        $this->putJson("/api/v1/doc/{$id}/da-doc", ['read' => true])->assertNotFound();
        $this->postJson("/api/v1/doc/{$id}/tra-loi", ['answers' => []])->assertNotFound();
    }
    expect(DB::table('reading_progress')->count())->toBe(0);
});

it('chi tiết: đoạn tách đúng, nguồn và link bài gốc, câu hỏi đã xuất bản xếp theo sort', function () {
    $nguon = DB::table('content_sources')->where('id', nguonDuocDung())->first();
    $bai = taoBaiDoc(['kind' => 'news', 'intro' => 'Ein Einkauf.', 'source_url' => 'https://example.org/goc', 'body' => "Erster Absatz.\n\n\n\nZweiter   Absatz.\nNoch eine Zeile."]);
    $q2 = taoCauHoiDoc($bai, ['sort' => 2, 'kind' => 'detail']);
    $q1 = taoCauHoiDoc($bai, ['sort' => 1, 'kind' => 'main', 'question' => 'Worum geht es?']);

    $d = $this->getJson("/api/v1/doc/{$bai}")->assertOk()->json('data');
    expect($d['paragraphs'])->toBe(['Erster Absatz.', "Zweiter   Absatz.\nNoch eine Zeile."])
        ->and($d['intro'])->toBe('Ein Einkauf.')->and($d['source_url'])->toBe('https://example.org/goc')
        ->and($d['source'])->toBe(['name' => $nguon->name, 'license' => $nguon->license, 'attribution' => null, 'url' => null])
        ->and(array_column($d['questions'], 'id'))->toBe([$q1, $q2])->and($d['questions'][0]['kind'])->toBe('main')
        ->and($d['read'])->toBeFalse()->and($d['quiz'])->toBeNull();
});

it('không lộ đáp án: không có answer, evidence, distractors, câu nháp, câu đã ẩn, đã xoá; options đủ và giữ thứ tự', function () {
    $bai = taoBaiDoc();
    $q = taoCauHoiDoc($bai, ['evidence' => 'BEWEISSATZ']);
    taoCauHoiDoc($bai, ['question' => 'NHAP?', 'status' => 'draft']);
    taoCauHoiDoc($bai, ['question' => 'AN?', 'status' => 'archived']);
    taoCauHoiDoc($bai, ['question' => 'XOA?', 'deleted_at' => time()]);

    $r = $this->getJson("/api/v1/doc/{$bai}")->assertOk();
    $than = $r->getContent();
    foreach (['"answer"', '"evidence"', '"distractors"', 'BEWEISSATZ', 'NHAP?', 'AN?', 'XOA?'] as $cam) {
        expect($than)->not->toContain($cam);
    }
    $opt = $r->json('data.questions.0.options');
    expect($opt)->toHaveCount(3)->and(collect($opt)->sort()->values()->all())->toBe(['das Brot', 'die Milch', 'die Äpfel'])
        ->and($this->getJson("/api/v1/doc/{$bai}")->json('data.questions.0.options'))->toBe($opt)
        ->and(BaiDoc::luaChon(DB::table('reading_questions')->find($q)))->toBe($opt);
});

it('bài mẫu của máy thử: chạy lại không nhân đôi; truyện có 3 câu đã xuất bản (câu nháp của AI không hiện), tin có link bài gốc', function () {
    NoiDungThuSeeder::baiNgheMau();
    NoiDungThuSeeder::baiDocMau();
    NoiDungThuSeeder::baiDocMau();

    expect(DB::table('reading_texts')->count())->toBe(2)
        ->and(DB::table('reading_questions')->count())->toBe(4);

    $ds = $this->getJson('/api/v1/doc')->assertOk()->json('data');
    expect(array_column($ds, 'title'))->toBe(['Im Supermarkt', 'Neue Fahrradwege in der Stadt'])
        ->and(array_column($ds, 'questions'))->toBe([3, 0])
        ->and($ds[0]['level'])->toBe('A1')
        ->and($ds[0]['words'])->toBeGreaterThan(60);

    $bai = $this->getJson('/api/v1/doc/'.$ds[0]['id'])->assertOk()->json('data');
    expect($bai['paragraphs'])->toHaveCount(3)
        ->and(array_column($bai['questions'], 'question'))->not->toContain('Wie viele Äpfel kauft Anna?')
        ->and($this->getJson('/api/v1/doc/'.$ds[1]['id'])->json('data.source_url'))->toBe('https://example.org/fahrradwege');
});
