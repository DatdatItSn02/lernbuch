<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\LoTrinh\LoTrinh;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G5 tuần 9, mục tự kiểm 1, 2, 7: bản đồ lộ trình, mục hiện được, khoá path ở GET toi và GET hom-nay.

beforeEach(function () {
    $this->seed();
    $this->nd = (new NoiDungThuSeeder)->tao()->taoLuyenTap();
    $this->actingAs($this->u = User::factory()->create());
});

it('chưa có module nào: tracks đủ 5 với 0, levels và skills rỗng; GET toi, hom-nay không có path; banDo chạy đúng một truy vấn', function () {
    taoModule([], ['status' => 'draft']);
    $d = $this->getJson('/api/v1/lo-trinh')->assertOk()->json('data');
    expect($d['tracks'])->toBe(array_map(fn ($n) => ['code' => $n, 'modules' => 0], ['general', 'daily', 'work', 'academic', 'exam']))
        ->and([$d['track'], $d['chosen'], $d['summary'], $d['next'], $d['levels'], $d['skills']])
        ->toBe(['general', false, ['modules' => 0, 'done' => 0, 'percent' => 0], null, [], []]);
    $this->getJson('/api/v1/toi')->assertOk()->assertJsonMissingPath('data.path');
    $this->getJson('/api/v1/hom-nay')->assertOk()->assertJsonMissingPath('data.path');

    $dem = 0;
    DB::listen(function () use (&$dem) {
        $dem++;
    });
    expect(LoTrinh::banDo($this->u))->toBeNull()->and($dem)->toBe(1);
});

it('module nháp, đã ẩn, đã xoá, module không còn mục nào hiện được: không có trong bản đồ và 404 ở route có {id}', function () {
    $hien = taoModule();
    $nhap = taoModule([], ['status' => 'draft']);
    $an = taoModule([], ['status' => 'archived']);
    $xoa = taoModule([], ['deleted_at' => time()]);
    $rong = taoModule([['read', taoBaiDoc(['status' => 'draft', 'title' => 'Nháp'])]]);
    $khongMuc = taoModule([['grammar', 999999]]);

    $ds = collect($this->getJson('/api/v1/lo-trinh')->json('data.levels'))->pluck('modules')->flatten(1);
    expect($ds->pluck('id')->all())->toBe([$hien]);

    foreach ([$nhap, $an, $xoa, $rong, $khongMuc, 999999] as $id) {
        $this->getJson("/api/v1/lo-trinh/{$id}")->assertNotFound();
    }

    $this->getJson("/api/v1/lo-trinh/{$hien}")->assertOk();
});

it('xếp theo cấp rồi sort; chỉ cấp có module; đủ khoá; tên theo tiếng giao diện', function () {
    $b1 = taoModule([], ['level' => 3, 'sort' => 1]);
    $a1Sau = taoModule([], ['sort' => 9]);
    $a1 = taoModule([], ['sort' => 1, 'title_vi' => null, 'title_en' => 'Only English', 'summary_en' => 'About']);

    $d = $this->getJson('/api/v1/lo-trinh')->json('data');
    expect(array_column($d['levels'], 'level'))->toBe(['A1', 'B1'])
        ->and(array_column($d['levels'][0]['modules'], 'id'))->toBe([$a1, $a1Sau])
        ->and($d['levels'][1]['modules'][0]['id'])->toBe($b1)
        ->and(array_keys($d['levels'][0]['modules'][0]))->toBe(['id', 'code', 'title', 'title_lang', 'summary', 'items', 'done', 'percent'])
        ->and([$d['levels'][0]['modules'][0]['title'], $d['levels'][0]['modules'][0]['title_lang'], $d['levels'][0]['modules'][0]['summary']])
        ->toBe(['Only English', 'en', 'About'])
        ->and([$d['levels'][0]['modules'][1]['title_lang'], $d['levels'][0]['modules'][1]['title']])->toBe(['vi', 'Module số 2']);

    $this->actingAs(User::factory()->create(['ui_locale' => 'en']));
    $m = $this->getJson("/api/v1/lo-trinh/{$a1Sau}")->assertOk()->json('data');
    expect([$m['title'], $m['title_lang'], $m['level']])->toBe(['Module 2', 'en', 'A1'])
        ->and(array_keys($m))->toBe(['id', 'code', 'level', 'title', 'title_lang', 'summary', 'tracks', 'items', 'done', 'percent', 'list'])
        ->and(array_keys($m['list'][0]))->toBe(['kind', 'id', 'title', 'de', 'to', 'done', 'progress']);
});

it('mục không hiện được thì biến mất và không lộ tên, items giảm', function () {
    $nd = $this->nd;
    $nghe = taoBaiNghe();
    $ngheRieng = taoBaiNghe(['owner_user_id' => User::factory()->create()->id, 'title' => 'Bài riêng']);
    $deTrong = (int) DB::table('exam_sets')->insertGetId(['lang' => 'de', 'title' => 'Đề không phần', 'status' => 'published', 'created_at' => time()]);
    DB::table('grammar_lessons')->where('id', $nd->bai['g-A1-22'])->update(['title_de' => 'Genus: der, die, das']);
    $chuDeKhongThe = $nd->chuDe['t-so.v'];
    DB::table('cards')->where('topic_id', $chuDeKhongThe)->update(['status' => 'draft']);
    $id = taoModule([
        ['grammar', $nd->bai['g-A1-22']], ['grammar', $nd->bai['g-A1-99']], ['topic', $nd->chuDe['t-banh.v']], ['topic', $nd->chuDe['t-cu.v']],
        ['topic', $chuDeKhongThe], ['listen', $nghe], ['listen', $ngheRieng], ['exam', $deTrong],
    ]);

    $m = $this->getJson("/api/v1/lo-trinh/{$id}")->assertOk()->json('data');
    expect($m['items'])->toBe(3)
        ->and(array_column($m['list'], 'kind'))->toBe(['grammar', 'topic', 'listen'])
        ->and(array_column($m['list'], 'id'))->toBe([$nd->bai['g-A1-22'], $nd->chuDe['t-banh.v'], $nghe])
        ->and(json_encode($m))->not->toContain('Bài nháp')->not->toContain('Bài riêng')->not->toContain('Đề không phần');
    expect($m['list'][0])->toMatchArray(['title' => 'Genus: der, die, das', 'de' => true, 'to' => '/ngu-phap/g-A1-22'])
        ->and($m['list'][1])->toMatchArray(['de' => false, 'to' => '/chu-de/banh-mi-tu-vung', 'progress' => ['x' => 0, 'n' => soTheChuDe($nd->chuDe['t-banh.v'])]])
        ->and($m['list'][2]['to'])->toBe("/nghe/{$nghe}");
});

it('người không dùng được AI không thấy mục viết, nói và vẫn lên 100%', function () {
    $doc = taoBaiDoc();
    $id = taoModule([['read', $doc], ['write', taoDeViet()], ['speak', taoDeNoi()]]);
    DB::table('reading_progress')->insert(['user_id' => $this->u->id, 'text_id' => $doc, 'read_at' => time(), 'updated_at' => time()]);

    $m = $this->getJson("/api/v1/lo-trinh/{$id}")->json('data');
    expect([$m['items'], $m['done'], $m['percent']])->toBe([1, 1, 100]);

    batAi();
    $this->actingAs(nguoiHocAi());
    $m = $this->getJson("/api/v1/lo-trinh/{$id}")->json('data');
    expect(array_column($m['list'], 'kind'))->toBe(['read', 'write', 'speak']);
});

it('khách xem được, phần trăm 0; không có path ở hom-nay', function () {
    $doc = taoBaiDoc();
    taoModule([['read', $doc]]);
    config(['app.xem_thu' => true]);
    $khach = KhachXemThu::khach();
    DB::table('reading_progress')->insert(['user_id' => $khach->id, 'text_id' => $doc, 'read_at' => time(), 'updated_at' => time()]);
    $this->actingAs($khach);
    expect($this->getJson('/api/v1/lo-trinh')->assertOk()->json('data.summary'))->toBe(['modules' => 1, 'done' => 0, 'percent' => 0]);
    $this->getJson('/api/v1/hom-nay')->assertOk()->assertJsonMissingPath('data.path');
});

it('GET toi có path khi có module đã xuất bản; GET hom-nay có percent và next', function () {
    $doc = taoBaiDoc();
    $doc2 = taoBaiDoc(['title' => 'Zweiter Text']);
    $id = taoModule([['read', $doc], ['read', $doc2]]);
    $this->getJson('/api/v1/toi')->assertOk()->assertJsonPath('data.path', true);
    $this->getJson('/api/v1/hom-nay')->assertOk()->assertJsonPath('data.path', ['percent' => 0, 'next' => ['module_id' => $id, 'title' => 'Module số 1']]);

    DB::table('reading_progress')->insert([
        ['user_id' => $this->u->id, 'text_id' => $doc, 'read_at' => time(), 'updated_at' => time()],
        ['user_id' => $this->u->id, 'text_id' => $doc2, 'read_at' => time(), 'updated_at' => time()],
    ]);
    $this->getJson('/api/v1/hom-nay')->assertJsonPath('data.path', ['percent' => 100, 'next' => null]);

    // Nhánh đang dùng không có module: không có path
    DB::table('path_modules')->update(['tracks' => json_encode(['work'])]);
    $this->putJson('/api/v1/lo-trinh/nhanh', ['track' => 'daily'])->assertOk();
    $this->getJson('/api/v1/hom-nay')->assertJsonMissingPath('data.path');
});
