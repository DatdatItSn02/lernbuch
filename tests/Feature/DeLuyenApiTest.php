<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use Illuminate\Support\Facades\DB;

// G5 tuần 8, mục tự kiểm 3: thư viện đề luyện, chi tiết một đề.

beforeEach(function () {
    $this->seed();
    $this->actingAs($this->u = User::factory()->create());
    $this->doc = taoBaiDoc();
    taoCauHoiDoc($this->doc);
    $this->nghe = taoBaiNghe();
    taoCauHoiNghe($this->nghe);
    $this->viet = taoDeViet();
    $this->noi = taoDeNoi();
    $this->de = taoDeLuyen([['read', $this->doc], ['listen', $this->nghe], ['write', $this->viet, 30], ['speak', $this->noi, 20]], ['intro' => 'Đề mẫu.']);
});

it('đề nháp, đã ẩn, đã xoá, đề không còn phần nào dùng được: không có trong danh sách và 404 ở cả hai route có {id}', function () {
    $nhap = taoDeLuyen([['read', $this->doc]], ['status' => 'draft', 'title' => 'Nháp']);
    $an = taoDeLuyen([['read', $this->doc]], ['status' => 'archived', 'title' => 'Ẩn']);
    $xoa = taoDeLuyen([['read', $this->doc]], ['deleted_at' => time(), 'title' => 'Xoá']);
    $rong = taoDeLuyen([['read', taoBaiDoc(['status' => 'draft'])]], ['title' => 'Rỗng']);
    $khongPhan = (int) DB::table('exam_sets')->insertGetId(['lang' => 'de', 'title' => 'Không phần', 'status' => 'published', 'created_at' => time()]);

    expect(array_column($this->getJson('/api/v1/de-luyen')->assertOk()->json('data'), 'id'))->toBe([$this->de]);

    foreach ([$nhap, $an, $xoa, $rong, $khongPhan, 999999] as $id) {
        $this->getJson("/api/v1/de-luyen/{$id}")->assertNotFound();
        $this->postJson("/api/v1/de-luyen/{$id}/bat-dau")->assertNotFound();
    }

    expect(DB::table('exam_attempts')->count())->toBe(0);
});

it('danh sách: xếp theo cấp (chưa xếp cấp cuối), sort; parts và skills chỉ tính phần còn dùng được', function () {
    $b1 = taoDeLuyen([['read', $this->doc]], ['level' => 3, 'title' => 'B1']);
    $khongCap = taoDeLuyen([['read', $this->doc]], ['level' => null, 'title' => 'Không cấp']);
    $a1Sau = taoDeLuyen([['speak', $this->noi]], ['sort' => 5, 'title' => 'A1 sau']);

    $ds = $this->getJson('/api/v1/de-luyen')->json('data');
    expect(array_column($ds, 'id'))->toBe([$this->de, $a1Sau, $b1, $khongCap])
        ->and($ds[0])->toBe(['id' => $this->de, 'title' => 'Übungstest A1', 'level' => 'A1', 'minutes' => 20, 'parts' => 4,
            'skills' => ['read', 'listen', 'write', 'speak'],
            'modules' => array_map(fn (string $k) => ['skill' => $k, 'minutes' => null], ['read', 'listen', 'write', 'speak']), 'attempts' => 0, 'best' => null, 'doing' => false])
        // Đề một kỹ năng: phần thi đó chiếm cả số phút của đề
        ->and($ds[1]['modules'])->toBe([['skill' => 'speak', 'minutes' => $ds[1]['minutes']]]);

    // Bài đọc bị ẩn, bài nghe mất câu hỏi: hai phần đó biến mất
    DB::table('reading_texts')->where('id', $this->doc)->update(['status' => 'archived']);
    DB::table('listening_questions')->where('clip_id', $this->nghe)->update(['status' => 'draft']);
    $d = collect($this->getJson('/api/v1/de-luyen')->json('data'))->firstWhere('id', $this->de);
    expect([$d['parts'], $d['skills']])->toBe([2, ['write', 'speak']]);
    expect(array_column($this->getJson("/api/v1/de-luyen/{$this->de}")->json('data.parts'), 'skill'))->toBe(['write', 'speak']);
});

it('chi tiết: đủ khoá, tên phần lấy từ nội dung khi trống, max là tổng điểm, quota', function () {
    DB::table('exam_parts')->where('set_id', $this->de)->where('skill', 'write')->update(['title' => 'Teil 3: Schreiben']);
    $d = $this->getJson("/api/v1/de-luyen/{$this->de}")->assertOk()->json('data');
    expect(array_keys($d))->toBe(['id', 'title', 'intro', 'level', 'minutes', 'pass_percent', 'max', 'parts', 'format', 'attempts', 'doing', 'quota'])
        ->and([$d['intro'], $d['minutes'], $d['pass_percent'], $d['max']])->toBe(['Đề mẫu.', 20, 60, 100])
        ->and(array_column($d['parts'], 'title'))->toBe(['Im Supermarkt', 'Im Café', 'Teil 3: Schreiben', 'Sich vorstellen'])
        ->and(array_column($d['parts'], 'points'))->toBe([25, 25, 30, 20])
        ->and($d['parts'][0])->toHaveKeys(['id', 'skill', 'title', 'points', 'content_id'])
        ->and([$d['attempts'], $d['doing']])->toBe([[], null])
        ->and($d['quota']['used'])->toBe(0);
});

it('attempts, best, doing theo từng người; no theo thứ tự làm, mới nhất trước', function () {
    $khac = User::factory()->create();
    $bay = time();
    $chen = fn (User $u, string $tt, ?int $pt, ?bool $dat, int $luc) => DB::table('exam_attempts')->insertGetId([
        'user_id' => $u->id, 'set_id' => $this->de, 'status' => $tt, 'started_at' => $luc, 'deadline_at' => $luc + 1200,
        'finished_at' => $tt === 'done' ? $luc + 600 : null, 'score' => $pt, 'score_max' => $pt !== null ? 100 : null, 'percent' => $pt,
        'passed' => $dat, 'created_at' => $luc,
    ]);
    $l1 = $chen($this->u, 'done', 55, false, $bay - 9000);
    $l2 = $chen($this->u, 'done', 82, true, $bay - 6000);
    $l3 = $chen($this->u, 'doing', null, null, $bay - 60);
    $chen($khac, 'done', 100, true, $bay - 500);

    $d = collect($this->getJson('/api/v1/de-luyen')->json('data'))->firstWhere('id', $this->de);
    expect([$d['attempts'], $d['best'], $d['doing']])->toBe([2, ['percent' => 82, 'passed' => true], true]);

    $ct = $this->getJson("/api/v1/de-luyen/{$this->de}")->json('data');
    expect(array_column($ct['attempts'], 'id'))->toBe([$l2, $l1])
        ->and(array_column($ct['attempts'], 'no'))->toBe([2, 1])
        ->and($ct['attempts'][0])->toBe(['id' => $l2, 'no' => 2, 'finished_at' => $bay - 5400, 'percent' => 82, 'passed' => true])
        ->and($ct['doing']['id'])->toBe($l3)->and($ct['doing']['no'])->toBe(3)
        ->and($ct['quota']['used'])->toBe(1);

    $this->actingAs($khac);
    $d2 = collect($this->getJson('/api/v1/de-luyen')->json('data'))->firstWhere('id', $this->de);
    expect([$d2['attempts'], $d2['best'], $d2['doing']])->toBe([1, ['percent' => 100, 'passed' => true], false]);
});

it('khách xem thử thấy đề, không có lượt, không có quota', function () {
    config(['app.xem_thu' => true]);
    $this->actingAs(KhachXemThu::khach());
    expect(array_column($this->getJson('/api/v1/de-luyen')->assertOk()->json('data'), 'id'))->toBe([$this->de]);
    $d = $this->getJson("/api/v1/de-luyen/{$this->de}")->assertOk()->json('data');
    expect([$d['attempts'], $d['doing'], $d['quota']])->toBe([[], null, null]);
});

it('đợt 21: đề thi thử có mock, family, series, no, module; đề khác không có khoá mới', function () {
    $du = taoDeLuyen([['read', $this->doc]], ['code' => 'dt-goethe-a2-03', 'title' => 'Goethe-Format A2 · Übungstest 3', 'level' => 2]);
    $modun = taoDeLuyen([['speak', $this->noi]], ['code' => 'dt-goethe-b1-02-p', 'title' => 'Goethe-Format B1 · Übungstest 2 · Sprechen', 'level' => 3]);
    $khac = taoDeLuyen([['write', $this->viet]], ['code' => 'schreiben-a1-01', 'title' => 'Schreiben 01']);
    $ds = collect($this->getJson('/api/v1/de-luyen')->assertOk()->json('data'))->keyBy('id');
    $lay = fn (int $id) => array_intersect_key($ds[$id], array_flip(['mock', 'family', 'series', 'no', 'module']));

    expect($lay($du))->toBe(['mock' => true, 'family' => 'Goethe-Format A2', 'series' => 'goethe-a2-03', 'no' => 3, 'module' => null])
        ->and($lay($modun))->toBe(['mock' => true, 'family' => 'Goethe-Format B1', 'series' => 'goethe-b1-02', 'no' => 2, 'module' => 'speak'])
        ->and($lay($khac))->toBe([])->and($lay($this->de))->toBe([]);
});
