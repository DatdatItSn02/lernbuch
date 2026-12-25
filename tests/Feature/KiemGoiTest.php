<?php

use App\Models\User;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G4 tuần 1 (docs/viec-g4-tuan-1.md 1.3, mục tự kiểm 4 đến 6): middleware goi chặn nội dung khoá ở các route có {id}, {slug}.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao()->taoLuyenTap();
    // Nội dung khoá với Free: cấp 3, Premium; bài ngữ pháp g-A1-22 nâng lên cấp 3; chủ đề bánh mì để Premium (mặc định)
    $this->khoa = [
        'read' => taoBaiDoc(['level' => 3]),
        'listen' => taoBaiNghe(['level' => 3]),
        'write' => taoDeViet(['level' => 3]),
        'speak' => taoDeNoi(['level' => 3]),
        'exam' => taoDeLuyen([], ['level' => 3]),
        'module' => taoModule([], ['level' => 3]),
    ];
    DB::table('grammar_lessons')->where('slug', 'g-A1-22')->update(['level' => 3]);
});

/** @return list<array{0: string, 1: string, 2: string}> [phương thức, đường dẫn, kind] cho mọi route có middleware goi */
function duongGoi(array $id): array
{
    return [
        ['GET', "doc/{$id['read']}", 'read'], ['PUT', "doc/{$id['read']}/da-doc", 'read'], ['POST', "doc/{$id['read']}/kiem-cau", 'read'], ['POST', "doc/{$id['read']}/tra-loi", 'read'],
        ['GET', "nghe/{$id['listen']}", 'listen'], ['POST', "nghe/{$id['listen']}/ket-qua", 'listen'], ['POST', "nghe/{$id['listen']}/kiem-cau", 'listen'], ['POST', "nghe/{$id['listen']}/tra-loi", 'listen'],
        ['POST', "nghe/{$id['listen']}/tu-vung", 'listen'], ['POST', "nghe/{$id['listen']}/tu-vung/luu", 'listen'],
        ['GET', "viet/{$id['write']}", 'write'], ['GET', "viet/{$id['write']}/bai/1", 'write'], ['POST', "viet/{$id['write']}/nop", 'write'],
        ['GET', "noi/{$id['speak']}", 'speak'], ['GET', "noi/{$id['speak']}/luot/1", 'speak'], ['POST', "noi/{$id['speak']}/nop", 'speak'],
        ['POST', "noi/{$id['speak']}/nop/du-phong", 'speak'], ['POST', "noi/{$id['speak']}/nghe-tam", 'speak'],
        ['GET', "de-luyen/{$id['exam']}", 'exam'], ['POST', "de-luyen/{$id['exam']}/bat-dau", 'exam'], ['POST', "de-luyen/{$id['exam']}/nop-bai", 'exam'],
        ['GET', "lo-trinh/{$id['module']}", 'module'],
        ['GET', 'ngu-phap/g-A1-22', 'grammar'], ['PUT', 'ngu-phap/g-A1-22/da-doc', 'grammar'],
        ['GET', 'chu-de/banh-mi-tu-vung', 'topic'],
    ];
}

it('công tắc bật: không gì đổi, mọi route chi tiết của nội dung cấp 3 trả như trước và không đọc access_tier', function () {
    $this->actingAs(User::factory()->create());
    $sql = [];
    DB::listen(function ($q) use (&$sql) {
        $sql[] = $q->sql;
    });

    foreach (['doc/'.$this->khoa['read'], 'nghe/'.$this->khoa['listen'], 'viet/'.$this->khoa['write'], 'noi/'.$this->khoa['speak'],
        'de-luyen/'.$this->khoa['exam'], 'lo-trinh/'.$this->khoa['module'], 'ngu-phap/g-A1-22', 'chu-de/banh-mi-tu-vung'] as $duong) {
        $this->getJson('/api/v1/'.$duong)->assertOk();
    }

    expect(collect($sql)->filter(fn ($s) => str_contains($s, 'access_tier'))->all())->toBe([]);
});

it('công tắc tắt, Free: mỗi route có goi trả 403 can_goi đúng kind khi nội dung khoá', function () {
    $this->actingAs(nguoiFree());

    foreach (duongGoi($this->khoa) as [$cach, $duong, $kind]) {
        $this->json($cach, '/api/v1/'.$duong, [])->assertForbidden()
            ->assertJson(['code' => 'can_goi', 'kind' => $kind, 'need' => 'premium', 'message' => 'Nội dung này thuộc gói Premium.']);
    }

    expect(DB::table('exam_attempts')->count())->toBe(0)->and(DB::table('reading_progress')->count())->toBe(0);
});

it('công tắc tắt, Free: nội dung cấp 1 hay đặt Free thì 200; id không có 404; bài nghe riêng của mình 200; câu báo theo tiếng', function () {
    $u = nguoiFree();
    $this->actingAs($u);
    $this->getJson('/api/v1/doc/'.taoBaiDoc())->assertOk();
    $this->getJson('/api/v1/doc/'.taoBaiDoc(['level' => 5, 'access_tier' => 1]))->assertOk();
    $this->getJson('/api/v1/ngu-phap/g-A1-23')->assertOk();
    DB::table('topics')->where('slug', 'so-dem-tu-vung')->update(['access_tier' => 1]);
    $this->getJson('/api/v1/chu-de/so-dem-tu-vung')->assertOk();
    $this->getJson('/api/v1/doc/999999')->assertNotFound();
    $this->getJson('/api/v1/ngu-phap/khong-co')->assertNotFound();

    $rieng = taoBaiNghe(['level' => 5, 'owner_user_id' => $u->id]);
    $this->getJson("/api/v1/nghe/{$rieng}")->assertOk();
    expect($this->putJson("/api/v1/nghe/{$rieng}", ['title' => 'Mới'])->status())->not->toBe(403);

    $this->actingAs(nguoiFree(['ui_locale' => 'en']));
    $this->getJson('/api/v1/doc/'.$this->khoa['read'])->assertForbidden()->assertJsonPath('message', 'This is part of Premium.');
});

it('lượt đề luyện đang làm không kiểm gói; phần đề khoá nằm trong đề Free thì mở', function () {
    $u = nguoiFree();
    $this->actingAs($u);
    $bai = taoBaiDoc(['level' => 4]);
    taoCauHoiDoc($bai);
    $de = taoDeLuyen([['read', $bai, 25]], ['level' => 4, 'access_tier' => 1]);
    $luot = $this->postJson("/api/v1/de-luyen/{$de}/bat-dau")->assertCreated()->json('data.id');
    $this->getJson("/api/v1/doc/{$bai}")->assertOk();

    DB::table('exam_sets')->where('id', $de)->update(['access_tier' => 2]);
    $this->getJson("/api/v1/de-luyen/luot/{$luot}")->assertOk();
    $this->getJson("/api/v1/doc/{$bai}")->assertForbidden();
});

it('Premium (công tắc tắt): mọi nội dung khoá với Free đều mở; gói hết hạn hay bị thu hồi thì lại 403', function () {
    $u = nguoiFree();
    $sub = capGoi($u);
    $this->actingAs($u);

    foreach (['doc/'.$this->khoa['read'], 'nghe/'.$this->khoa['listen'], 'viet/'.$this->khoa['write'], 'noi/'.$this->khoa['speak'],
        'de-luyen/'.$this->khoa['exam'], 'lo-trinh/'.$this->khoa['module'], 'ngu-phap/g-A1-22', 'chu-de/banh-mi-tu-vung'] as $duong) {
        $this->getJson('/api/v1/'.$duong)->assertOk();
    }

    DB::table('subscriptions')->where('id', $sub)->update(['ends_at' => time() - 1]);
    $this->getJson('/api/v1/doc/'.$this->khoa['read'])->assertForbidden();
    DB::table('subscriptions')->where('id', $sub)->update(['ends_at' => time() + 3600, 'status' => 'revoked']);
    $this->getJson('/api/v1/doc/'.$this->khoa['read'])->assertForbidden();
});
