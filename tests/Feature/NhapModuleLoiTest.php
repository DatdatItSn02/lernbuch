<?php

use App\Models\ReadingQuestion;
use App\Support\Nghe\LoiThoai;
use App\Support\NhapModule\BoNhapBaiDoc;
use App\Support\NhapModule\BoNhapBaiNghe;
use App\Support\NhapModule\BoNhapDeLuyen;
use App\Support\NhapModule\BoNhapDeViet;
use App\Support\NhapModule\BoNhapLoTrinh;
use App\Support\NhapModule\NhapModule;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// Việc từ, nghe, đọc D4: lỗi riêng của từng bộ nhập, và dữ liệu ghi ra đúng cột.

beforeEach(function () {
    $this->seed();
    $this->seed(NoiDungThuSeeder::class);
    $this->nv = nhanVien('content_editor');
    $this->actingAs($this->nv);
});

function chayMuc(object $bo, array $muc): array
{
    return NhapModule::chay($bo, fileModule($bo, [$muc]), test()->nv, false);
}

it('bài đọc: ghi đủ bốn loại câu hỏi đúng cột; câu nháp, origin manual', function () {
    $bo = new BoNhapBaiDoc;
    expect(chayMuc($bo, $bo->viDu()[0])['tao'])->toBe(1);
    $id = DB::table('reading_texts')->where('title', 'Ein Tag am See')->value('id');
    $cau = ReadingQuestion::query()->where('text_id', $id)->orderBy('sort')->get();

    expect($cau->pluck('type')->all())->toBe(['choice', 'tfn', 'tfn', 'order', 'gap'])
        ->and($cau->pluck('status')->unique()->all())->toBe(['draft'])->and($cau->pluck('origin')->unique()->all())->toBe(['manual'])
        ->and($cau[0]->distractors)->toBe(['in die Stadt', 'in die Berge'])
        ->and($cau[3]->items)->toBe(['Die Kinder schwimmen.', 'Alle essen Brot mit Käse.', 'Sie fahren nach Hause.'])->and($cau[3]->answer)->toBe('')
        ->and($cau[4]->items)->toBe(['Wagen'])->and($cau[2]->answer)->toBe('nicht')
        ->and((int) DB::table('reading_texts')->where('id', $id)->value('access_tier'))->toBe(1)
        ->and((int) DB::table('reading_texts')->where('id', $id)->value('level'))->toBe(1);
});

it('bài đọc: từng dạng câu hỏi sai, hơn 20 câu, thân ngắn, loại lạ', function () {
    $bo = new BoNhapBaiDoc;
    $muc = $bo->viDu()[0];
    $sua = function (callable $f) use ($muc) {
        $m = $muc;
        $f($m);

        return $m;
    };

    expect(chayMuc($bo, $sua(fn (&$m) => $m['questions'][1]['answer'] = 'vielleicht'))['loi'])
        ->toBe([['duong' => 'items/0/questions/1/answer', 'chu' => 'Đáp án phải là richtig, falsch hoặc nicht.']])
        ->and(duongLoi(chayMuc($bo, $sua(fn (&$m) => $m['questions'][3]['items'] = ['A.', 'B.']))))->toBe(['items/0/questions/3/items'])
        ->and(duongLoi(chayMuc($bo, $sua(fn (&$m) => $m['questions'][4]['question'] = 'Kein Platzhalter.'))))->toBe(['items/0/questions/4/question'])
        ->and(duongLoi(chayMuc($bo, $sua(fn (&$m) => $m['questions'][0]['distractors'] = ['an den See']))))->toBe(['items/0/questions/0/distractors'])
        ->and(duongLoi(chayMuc($bo, $sua(fn (&$m) => $m['questions'] = array_fill(0, 21, $m['questions'][1])))))->toBe(['items/0/questions'])
        ->and(duongLoi(chayMuc($bo, $sua(fn (&$m) => $m['body'] = str_repeat('Kurz. ', 10)))))->toContain('items/0/body')
        ->and(duongLoi(chayMuc($bo, $sua(fn (&$m) => $m['questions'][0]['type'] = 'essay'))))->toBe(['items/0/questions/0/type'])
        ->and(duongLoi(chayMuc($bo, $sua(fn (&$m) => $m['level'] = 'C1'))))->toBe(['items/0/level'])
        ->and(DB::table('reading_texts')->where('title', 'Ein Tag am See')->exists())->toBeFalse();
});

it('bài nghe: YouTube, lời thoại tách câu có mốc; video_id sai, lời thoại hỏng, câu hỏi dạng khác choice', function () {
    $bo = new BoNhapBaiNghe;
    expect(chayMuc($bo, $bo->viDu()[0])['tao'])->toBe(1);
    $bai = DB::table('listening_clips')->where('title', 'Beim Bäcker')->first();
    expect($bai->kind)->toBe('youtube')->and($bai->video_id)->toBe('aBcDeFgHiJk')->and((int) $bai->timed)->toBe(1)
        ->and((int) $bai->segment_count)->toBe(count(LoiThoai::doc($bo->viDu()[0]['transcript'])['cau']))->toBeGreaterThan(3)->and($bai->owner_user_id)->toBeNull()
        ->and(DB::table('listening_questions')->where('clip_id', $bai->id)->count())->toBe(1);

    $muc = $bo->viDu()[1];
    expect(duongLoi(chayMuc($bo, ['video_id' => 'ngan'] + $muc)))->toBe(['items/0/video_id'])
        ->and(duongLoi(chayMuc($bo, ['transcript' => str_repeat('Hallo. ', LoiThoai::LOI_THOAI_TOI_DA)] + $muc)))->toContain('items/0/transcript')
        ->and(duongLoi(chayMuc($bo, ['transcript' => "  \n "] + $muc)))->toBe(['items/0/transcript'])
        ->and(duongLoi(chayMuc($bo, $muc + ['questions' => [['type' => 'tfn', 'kind' => 'main', 'question' => 'X?', 'answer' => 'richtig', 'distractors' => ['a']]]])))
        ->toBe(['items/0/questions/0'])
        ->and(duongLoi(chayMuc($bo, $muc + ['questions' => [['kind' => 'main', 'question' => 'X?', 'answer' => 'a', 'distractors' => ['A']]]])))
        ->toBe(['items/0/questions/0/distractors']);
});

it('đề viết: bảng tiêu chí mặc định khi không có; mã trùng, tên có dấu |, điểm quá 10', function () {
    $bo = new BoNhapDeViet;
    expect(NhapModule::chay($bo, fileModule($bo), $this->nv, false)['tao'])->toBe(2);
    $tieuChi = fn (string $ten) => json_decode((string) DB::table('writing_tasks')->where('title', $ten)->value('criteria'), true);
    expect(array_column($tieuChi('E-Mail an einen Freund: Einladung'), 'code'))->toBe(['task', 'coherence', 'vocab', 'grammar'])
        ->and($tieuChi('Beschwerde an den Vermieter')[1])->toEqual(['code' => 'register', 'name' => 'Văn phong trang trọng', 'max' => 5, 'desc' => '']);

    $muc = ['title' => 'Mới', 'prompt' => 'Schreiben Sie.'];
    $tc = fn (array $c) => $muc + ['criteria' => $c];
    expect(chayMuc($bo, $tc([['code' => 'task', 'name' => 'A', 'max' => 5], ['code' => 'task', 'name' => 'B', 'max' => 5]]))['loi'])
        ->toBe([['duong' => 'items/0/criteria', 'chu' => 'Mã tiêu chí bị trùng.']])
        ->and(duongLoi(chayMuc($bo, $tc([['code' => 'task', 'name' => 'A | B', 'max' => 5]]))))->toBe(['items/0/criteria/0/name'])
        ->and(duongLoi(chayMuc($bo, $tc([['code' => 'task', 'name' => 'A', 'max' => 11]]))))->toBe(['items/0/criteria/0/max'])
        ->and(duongLoi(chayMuc($bo, $tc([['code' => 'Task', 'name' => 'A', 'max' => 5]]))))->toBe(['items/0/criteria/0/code'])
        ->and(duongLoi(chayMuc($bo, $muc + ['min_words' => 5])))->toBe(['items/0/min_words']);
});

it('đề luyện: phần trỏ đúng nội dung; ref không thấy, ref trùng tên hai dòng, một nội dung hai lần', function () {
    $bo = new BoNhapDeLuyen;
    expect(chayMuc($bo, $bo->viDu()[0])['tao'])->toBe(1);
    $de = DB::table('exam_sets')->where('title', 'Modelltest A1: Lesen und Hören')->value('id');
    expect(DB::table('exam_parts')->where('set_id', $de)->orderBy('sort')->get(['skill', 'content_id', 'points', 'title'])->map(fn ($p) => [$p->skill, (int) $p->content_id, (int) $p->points, $p->title])->all())->toBe([
        ['read', (int) DB::table('reading_texts')->where('title', 'Im Supermarkt')->value('id'), 50, 'Teil 1: Lesen'],
        ['listen', (int) DB::table('listening_clips')->whereNull('owner_user_id')->where('title', 'Im Café')->value('id'), 50, 'Teil 2: Hören'],
    ]);

    $muc = fn (array $parts) => ['title' => 'Neu', 'parts' => $parts];
    expect(chayMuc($bo, $muc([['skill' => 'read', 'ref' => 'Gibt es nicht']]))['loi'][0])
        ->toBe(['duong' => 'items/0/parts/0/ref', 'chu' => 'Không tìm thấy "Gibt es nicht": nhập nội dung đó trước, hoặc sửa lại cho đúng.'])
        ->and(duongLoi(chayMuc($bo, $muc([['skill' => 'listen', 'ref' => 'Im Supermarkt']]))))->toBe(['items/0/parts/0/ref'])
        ->and(chayMuc($bo, $muc([['skill' => 'read', 'ref' => 'Im Supermarkt'], ['skill' => 'read', 'ref' => 'Im Supermarkt']]))['loi'])
        ->toBe([['duong' => 'items/0/parts/1/ref', 'chu' => 'Trùng với parts/0.']]);

    $dong = (array) DB::table('reading_texts')->where('title', 'Im Supermarkt')->first();
    DB::table('reading_texts')->insert(array_diff_key($dong, ['id' => 1]));
    expect(chayMuc($bo, $muc([['skill' => 'read', 'ref' => 'Im Supermarkt']]))['loi'][0]['chu'])->toContain('Có hơn một nội dung tên');
});

it('lộ trình: mã đã có thì bỏ qua; mục đúng loại; ref lạ, nhánh lạ, nhánh trùng, mục trùng', function () {
    $bo = new BoNhapLoTrinh;
    expect(chayMuc($bo, $bo->viDu()[0])['tao'])->toBe(1);
    $m = DB::table('path_modules')->where('code', 'A1-M05')->first();
    expect((int) $m->level)->toBe(1)->and(json_decode((string) $m->tracks, true))->toBe(['general', 'daily'])->and($m->status)->toBe('draft')
        ->and(DB::table('path_items')->where('module_id', $m->id)->orderBy('sort')->pluck('kind')->all())->toBe(['topic', 'grammar', 'read', 'exam'])
        ->and((int) DB::table('path_items')->where('module_id', $m->id)->where('kind', 'topic')->value('content_id'))
        ->toBe((int) DB::table('topics')->where('code', 't-banh.v')->value('id'));

    expect(chayMuc($bo, ['code' => 'A1-M01', 'level' => 'A1', 'title_en' => 'X', 'tracks' => ['general']]))->toBe(['loi' => [], 'tao' => 0, 'trung' => 1]);

    $moi = ['code' => 'B1-M01', 'level' => 'B1', 'title_en' => 'X', 'tracks' => ['general']];
    expect(duongLoi(chayMuc($bo, $moi + ['items' => [['kind' => 'grammar', 'ref' => 'g-khong-co']]])))->toBe(['items/0/items/0/ref'])
        ->and(duongLoi(chayMuc($bo, $moi + ['items' => [['kind' => 'topic', 'ref' => 'banh-mi-tu-vung']]])))->toBe(['items/0/items/0/ref'])
        ->and(duongLoi(chayMuc($bo, ['tracks' => ['travel']] + $moi)))->toBe(['items/0/tracks/0'])
        ->and(chayMuc($bo, ['tracks' => ['general', 'general']] + $moi)['loi'])->toBe([['duong' => 'items/0/tracks', 'chu' => 'Nhánh bị trùng.']])
        ->and(duongLoi(chayMuc($bo, $moi + ['items' => [['kind' => 'exam', 'ref' => 'Übungstest A1'], ['kind' => 'exam', 'ref' => 'Übungstest A1']]])))
        ->toBe(['items/0/items/1/ref'])
        ->and(duongLoi(chayMuc($bo, ['code' => 'a b'] + $moi)))->toBe(['items/0/code'])
        ->and(DB::table('path_modules')->where('code', 'B1-M01')->exists())->toBeFalse();
});
