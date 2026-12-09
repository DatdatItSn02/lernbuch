<?php

use App\Models\User;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G4 tuần 2 (docs/viec-g4-tuan-2.md 1.1, mục tự kiểm 1, 3): cờ locked trong các danh sách và lộ trình.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao()->taoLuyenTap();
    // Mỗi loại một nội dung mở (cấp 1) và một nội dung khoá (cấp 3); chủ đề: so-dem Free, banh-mi Premium (mặc định)
    DB::table('topics')->where('slug', 'so-dem-tu-vung')->update(['access_tier' => 1]);
    DB::table('grammar_lessons')->where('slug', 'g-A1-23')->update(['level' => 3]);
    DB::table('exercise_sets')->where('slug', 'bt-LB3')->update(['level' => 3]);
    $this->mo = ['read' => taoBaiDoc(), 'listen' => taoBaiNghe(), 'write' => taoDeViet(), 'speak' => taoDeNoi(), 'exam' => taoDeLuyen()];
    $this->khoa = ['read' => taoBaiDoc(['level' => 3]), 'listen' => taoBaiNghe(['level' => 3]), 'write' => taoDeViet(['level' => 3]),
        'speak' => taoDeNoi(['level' => 3]), 'exam' => taoDeLuyen([], ['level' => 3])];
});

/** Các mục có locked của một danh sách, theo cột. @return list<int|string> */
function biKhoa(array $ds, string $cot = 'id'): array
{
    $ra = [];
    $di = function (array $a) use (&$di, &$ra, $cot): void {
        if (($a['locked'] ?? false) === true && isset($a[$cot])) {
            $ra[] = $a[$cot];
        }

        foreach ($a as $v) {
            if (is_array($v)) {
                $di($v);
            }
        }
    };
    $di($ds);
    sort($ra);

    return $ra;
}

/** @return array<string, array> tám danh sách của người đang đăng nhập */
function tamDanhSach($t): array
{
    return [
        'chu-de' => $t->getJson('/api/v1/chu-de')->assertOk()->json('data.groups'),
        'ngu-phap' => $t->getJson('/api/v1/ngu-phap')->assertOk()->json('data.lessons'),
        'bai-tap' => $t->getJson('/api/v1/bai-tap')->assertOk()->json('data.sets'),
        'doc' => $t->getJson('/api/v1/doc')->assertOk()->json('data'),
        'nghe' => $t->getJson('/api/v1/nghe')->assertOk()->json('data'),
        'viet' => $t->getJson('/api/v1/viet')->assertOk()->json('data'),
        'noi' => $t->getJson('/api/v1/noi')->assertOk()->json('data'),
        'de-luyen' => $t->getJson('/api/v1/de-luyen')->assertOk()->json('data'),
    ];
}

it('công tắc bật: không danh sách nào có locked, không truy vấn nào đọc access_tier', function () {
    batAi(['audience' => 'adults']);
    $this->actingAs(nguoiHocAi());
    $sql = [];
    DB::listen(function ($q) use (&$sql) {
        $sql[] = $q->sql;
    });
    $ds = tamDanhSach($this);
    $this->getJson('/api/v1/hom-nay')->assertOk();

    foreach ($ds as $ten => $d) {
        expect(json_encode($d))->not->toContain('"locked"', $ten);
    }

    expect(collect($sql)->filter(fn ($s) => str_contains($s, 'access_tier'))->values()->all())->toBe([]);
});

it('công tắc tắt, Free: locked đúng ở mục cấp cao hoặc chủ đề Premium; mục mở, bài nghe riêng không có; Premium không có cờ nào', function () {
    batAi(['audience' => 'adults']);
    $u = nguoiHocAi();
    datGoiMo(false);
    $this->actingAs($u);
    $rieng = taoBaiNghe(['level' => 5, 'owner_user_id' => $u->id, 'status' => 'draft']);
    $ds = tamDanhSach($this);

    expect(biKhoa($ds['chu-de'], 'slug'))->toContain('banh-mi-tu-vung')->not->toContain('so-dem-tu-vung')
        ->and(biKhoa($ds['ngu-phap'], 'slug'))->toContain('g-A1-23')->not->toContain('g-A1-22')
        ->and(biKhoa($ds['bai-tap'], 'slug'))->toContain('bt-LB3')
        ->and(biKhoa($ds['doc']))->toBe([$this->khoa['read']])
        ->and(biKhoa($ds['nghe']['library']))->toBe([$this->khoa['listen']])
        ->and(json_encode($ds['nghe']['mine']))->not->toContain('"locked"')
        ->and(collect($ds['nghe']['mine'])->pluck('id')->all())->toContain($rieng)
        ->and(biKhoa($ds['viet']))->toBe([$this->khoa['write']])
        ->and(biKhoa($ds['noi']))->toBe([$this->khoa['speak']])
        ->and(biKhoa($ds['de-luyen']))->toBe([$this->khoa['exam']]);

    capGoi($u);

    foreach (tamDanhSach($this) as $ten => $d) {
        expect(json_encode($d))->not->toContain('"locked"', $ten);
    }
});

it('lộ trình, Free: module cấp 3 và mục khoá có locked; next bỏ qua chúng; phần trăm, tổng, kỹ năng như Premium; Hôm nay cũng vậy', function () {
    $u = User::factory()->create();
    $baiKhoa = taoBaiDoc(['level' => 3, 'title' => 'Khoá']);
    $baiMo = taoBaiDoc(['title' => 'Mở']);
    // module 1 (cấp 1, mở): mục đầu là bài khoá, mục sau là bài mở; module 2 (cấp 3, khoá)
    $m1 = taoModule([['read', $baiKhoa], ['read', $baiMo]]);
    $m2 = taoModule([['read', taoBaiDoc(['title' => 'Cấp 3'])]], ['level' => 3]);
    $this->actingAs($u);

    capGoi($u);
    datGoiMo(false);
    $prem = $this->getJson('/api/v1/lo-trinh')->assertOk()->json('data');
    DB::table('subscriptions')->where('user_id', $u->id)->delete();
    $free = $this->getJson('/api/v1/lo-trinh')->assertOk()->json('data');

    expect(json_encode($prem))->not->toContain('"locked"')
        ->and($prem['next']['title'])->toBe('Khoá')
        ->and($free['next']['title'])->toBe('Mở')->and($free['next']['module_id'])->toBe($m1)
        ->and($free['summary'])->toBe($prem['summary'])->and($free['skills'])->toBe($prem['skills']);

    $mods = collect($free['levels'])->pluck('modules')->flatten(1);
    expect($mods->firstWhere('id', $m2)['locked'] ?? null)->toBeTrue()->and($mods->firstWhere('id', $m1))->not->toHaveKey('locked');

    $mot = $this->getJson("/api/v1/lo-trinh/{$m1}")->assertOk()->json('data');
    expect(collect($mot['list'])->firstWhere('title', 'Khoá')['locked'] ?? null)->toBeTrue()
        ->and(collect($mot['list'])->firstWhere('title', 'Mở'))->not->toHaveKey('locked');
    $this->getJson("/api/v1/lo-trinh/{$m2}")->assertForbidden();
    expect($this->getJson('/api/v1/hom-nay')->json('data.path.next.module_id'))->toBe($m1);

    // làm xong mục mở duy nhất: không còn mục mở nào chưa xong
    DB::table('reading_progress')->insert(['user_id' => $u->id, 'text_id' => $baiMo, 'read_at' => time()]);
    expect($this->getJson('/api/v1/lo-trinh')->json('data.next'))->toBeNull()
        ->and($this->getJson('/api/v1/hom-nay')->json('data.path.next'))->toBeNull();
});
