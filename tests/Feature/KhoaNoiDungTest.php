<?php

use App\Support\Ai\TuChoiAi;
use App\Support\Doc\BaiDoc;
use App\Support\Goi\Goi;
use App\Support\Goi\KhoaNoiDung;
use Illuminate\Support\Facades\DB;

// G4 tuần 1 (docs/viec-g4-tuan-1.md 1.1, 1.2): luật khoá nội dung theo gói.

beforeEach(function () {
    $this->seed();
    $this->free = Goi::cua(nguoiFree());
});

function dongNd(array $doi): stdClass
{
    return (object) ($doi + ['id' => 999999, 'access_tier' => 2, 'level' => 1, 'owner_user_id' => null]);
}

it('Free: luật khoá theo bậc và cấp, một ca mỗi dòng', function (string $kind, array $dong, bool $khoa) {
    expect(KhoaNoiDung::biKhoa($this->free, $kind, dongNd($dong)))->toBe($khoa);
})->with([
    'Premium cấp 1: mở' => ['grammar', ['access_tier' => 2, 'level' => 1], false],
    'Premium cấp 2: khoá' => ['grammar', ['access_tier' => 2, 'level' => 2], true],
    'Premium chưa xếp cấp: khoá' => ['read', ['access_tier' => 2, 'level' => null], true],
    'Free cấp 4: mở' => ['read', ['access_tier' => 1, 'level' => 4], false],
    'khách cấp 6: mở' => ['write', ['access_tier' => 0, 'level' => 6], false],
    'chủ đề Premium: khoá' => ['topic', ['access_tier' => 2, 'level' => null], true],
    'chủ đề Free: mở' => ['topic', ['access_tier' => 1, 'level' => null], false],
    'module A0: mở' => ['module', ['access_tier' => 2, 'level' => 0], false],
    'module B1: khoá' => ['module', ['access_tier' => 2, 'level' => 3], true],
    'bài nghe riêng cấp 5: mở' => ['listen', ['access_tier' => 2, 'level' => 5, 'owner_user_id' => 7], false],
    'bài nghe thư viện cấp 5: khoá' => ['listen', ['access_tier' => 2, 'level' => 5], true],
    'đề luyện cấp 2: khoá' => ['exam', ['access_tier' => 2, 'level' => 2], true],
]);

it('Premium mở hết và không chạy truy vấn nào; chan ném can_goi đúng kind; loại lạ báo lỗi', function () {
    $u = nguoiFree();
    capGoi($u);
    $prem = Goi::cua($u);
    $dem = 0;
    DB::listen(function () use (&$dem) {
        $dem++;
    });

    foreach (array_keys(KhoaNoiDung::BANG) as $kind) {
        expect(KhoaNoiDung::biKhoa($prem, $kind, dongNd(['level' => 6])))->toBeFalse();
    }

    KhoaNoiDung::canCheDo($prem, 'mixed');
    KhoaNoiDung::canOffline($prem);
    expect(KhoaNoiDung::chuDeKhoa($prem))->toBe([])->and($dem)->toBe(0);

    try {
        KhoaNoiDung::chan($this->free, 'speak', dongNd(['level' => 3]));
        $this->fail('phải ném');
    } catch (TuChoiAi $e) {
        expect($e->ma)->toBe('can_goi')->and($e->trangThai)->toBe(403)->and($e->them)->toBe(['kind' => 'speak', 'need' => 'premium']);
    }

    expect(fn () => KhoaNoiDung::biKhoa($this->free, 'verb', dongNd([])))->toThrow(InvalidArgumentException::class);
    expect(fn () => KhoaNoiDung::canCheDo($this->free, 'listening'))->toThrow(TuChoiAi::class)
        ->and(fn () => KhoaNoiDung::canOffline($this->free))->toThrow(TuChoiAi::class);
    KhoaNoiDung::canCheDo($this->free, 'quiz');
});

it('phần của đề luyện: bài đọc cấp 2 mở khi là phần của đề cấp 1 đã xuất bản; đề nháp, đã xoá, cấp 2 thì vẫn khoá', function () {
    $bai = taoBaiDoc(['level' => 2]);
    $dong = DB::table('reading_texts')->where('id', $bai)->first(['id', 'access_tier', 'level']);
    expect(KhoaNoiDung::biKhoa($this->free, 'read', $dong))->toBeTrue();

    $de = taoDeLuyen([['read', $bai, 25]], ['status' => 'draft']);
    expect(KhoaNoiDung::biKhoa($this->free, 'read', $dong))->toBeTrue();
    DB::table('exam_sets')->where('id', $de)->update(['status' => 'published', 'level' => 2]);
    expect(KhoaNoiDung::biKhoa($this->free, 'read', $dong))->toBeTrue();
    DB::table('exam_sets')->where('id', $de)->update(['level' => 1, 'deleted_at' => time()]);
    expect(KhoaNoiDung::biKhoa($this->free, 'read', $dong))->toBeTrue();
    DB::table('exam_sets')->where('id', $de)->update(['deleted_at' => null]);
    expect(KhoaNoiDung::biKhoa($this->free, 'read', $dong))->toBeFalse();
    // đề Free ở cấp cao cũng mở phần của nó
    DB::table('exam_sets')->where('id', $de)->update(['level' => 3, 'access_tier' => 1]);
    expect(KhoaNoiDung::biKhoa($this->free, 'read', $dong))->toBeFalse();
});

it('loc trả đúng tập mở cho cả 9 loại; chuDeKhoa đúng', function () {
    $u = nguoiFree();
    $mo = taoBaiNghe(['level' => 1]);
    $khoa = taoBaiNghe(['level' => 3]);
    $rieng = taoBaiNghe(['level' => 3, 'owner_user_id' => $u->id, 'status' => 'draft']);
    $mien = taoBaiNghe(['level' => 5, 'access_tier' => 1]);
    $ids = KhoaNoiDung::loc(DB::table('listening_clips'), $this->free, 'listen')->pluck('id')->map(fn ($v) => (int) $v)->all();
    expect($ids)->toContain($mo, $rieng, $mien)->not->toContain($khoa);

    foreach (KhoaNoiDung::BANG as $kind => [$bang]) {
        $tong = DB::table($bang)->count();
        $soMo = KhoaNoiDung::loc(DB::table($bang), $this->free, $kind)->count();
        $mong = DB::table($bang)->where(function ($q) use ($kind) {
            $q->where('access_tier', '<=', 1);

            if ($kind !== 'topic') {
                $q->orWhere('level', 1);
            }

            if ($kind === 'module') {
                $q->orWhere('level', 0);
            }

            if ($kind === 'listen') {
                $q->orWhereNotNull('owner_user_id');
            }
        })->count();
        expect($soMo)->toBe($mong, $kind)->and($soMo)->toBeLessThanOrEqual($tong);
    }

    $cd = DB::table('topics')->where('depth', 3)->where('status', 'published')->whereNull('deleted_at')->orderBy('id')->first();

    if ($cd !== null) {
        DB::table('topics')->where('id', $cd->id)->update(['access_tier' => 2]);
        expect(KhoaNoiDung::chuDeKhoa($this->free))->toHaveKey((int) $cd->id);
        DB::table('topics')->where('id', $cd->id)->update(['access_tier' => 1]);
        expect(KhoaNoiDung::chuDeKhoa($this->free))->not->toHaveKey((int) $cd->id);
    }
});

it('khoaTrong: bài đọc khoá là phần của đề luyện Free thì không nằm trong tập; Premium rỗng không truy vấn', function () {
    $mo = taoBaiDoc();
    $khoa = taoBaiDoc(['level' => 3]);
    $phan = taoBaiDoc(['level' => 4]);
    taoDeLuyen([['read', $phan, 25]], ['level' => 4, 'access_tier' => 1]);

    expect(KhoaNoiDung::khoaTrong(BaiDoc::thuVien(), $this->free, 'read'))->toBe([$khoa => true])
        ->and(KhoaNoiDung::khoaTrong(BaiDoc::thuVien(), ['tier' => 2, 'entitlements' => []], 'read'))->toBe([])
        ->and(KhoaNoiDung::khoaTrong(BaiDoc::thuVien()->where('id', $mo), $this->free, 'read'))->toBe([]);
});

it('danhDau: đi được mảng lồng ba tầng; mảng không có cột thì để nguyên; tập rỗng trả nguyên; không lồng thì chỉ tầng đầu', function () {
    $cay = [['slug' => 'nhom', 'parents' => [['slug' => 'vua', 'topics' => [['slug' => 'a'], ['slug' => 'b']]]]], ['ten' => 'khac']];
    $ra = KhoaNoiDung::danhDau($cay, ['b' => true], 'slug');
    expect($ra[0]['parents'][0]['topics'][1])->toBe(['slug' => 'b', 'locked' => true])
        ->and($ra[0]['parents'][0]['topics'][0])->toBe(['slug' => 'a'])
        ->and($ra[1])->toBe(['ten' => 'khac'])
        ->and(KhoaNoiDung::danhDau($cay, [], 'slug'))->toBe($cay);

    $ds = [['id' => 1, 'parts' => [['id' => 2]]], ['id' => 2]];
    expect(KhoaNoiDung::danhDau($ds, [2 => true], 'id', false))->toBe([['id' => 1, 'parts' => [['id' => 2]]], ['id' => 2, 'locked' => true]]);
});
