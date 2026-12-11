<?php

use App\Support\NhapModule\BoNhap;
use App\Support\NhapModule\NhapModule;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// Việc từ, nghe, đọc D4: bộ nhập JSON chung (NhapModule::chay) với cả sáu bộ nhập của module mới.

const BANG_MODULE = [
    'reading' => ['reading_texts', 'title'], 'listening' => ['listening_clips', 'title'], 'writing' => ['writing_tasks', 'title'],
    'speaking' => ['speaking_tasks', 'title'], 'exam' => ['exam_sets', 'title'], 'path' => ['path_modules', 'code'],
];

beforeEach(function () {
    $this->seed();
    $this->seed(NoiDungThuSeeder::class);
    $this->nv = nhanVien('content_editor');
    $this->actingAs($this->nv);
});

/** File lernbuch-module của bộ nhập; $items null thì dùng ví dụ. */
function fileModule(BoNhap $bo, ?array $items = null, array $doi = []): string
{
    return (string) json_encode([...['format' => 'lernbuch-module', 'version' => 1, 'module' => $bo->ma(), 'items' => $items ?? $bo->viDu()], ...$doi], JSON_UNESCAPED_UNICODE);
}

function demModule(string $ma): int
{
    return DB::table(BANG_MODULE[$ma][0])->count();
}

function duongLoi(array $kq): array
{
    return array_column($kq['loi'], 'duong');
}

dataset('bo_nhap', array_map(fn (string $lop) => [new $lop], NhapModule::BO));

it('ví dụ: chỉ kiểm không ghi; nhập thật tạo nháp có người tạo và nhật ký; nhập lại thì bỏ qua hết', function (BoNhap $bo) {
    $truoc = demModule($bo->ma());
    $kq = NhapModule::chay($bo, fileModule($bo), $this->nv, true);
    expect($kq)->toBe(['loi' => [], 'tao' => 2, 'trung' => 0])->and(demModule($bo->ma()))->toBe($truoc);

    $kq = NhapModule::chay($bo, fileModule($bo), $this->nv, false, 'vi-du.json');
    expect($kq)->toBe(['loi' => [], 'tao' => 2, 'trung' => 0])->and(demModule($bo->ma()))->toBe($truoc + 2);

    [$bang, $khoa] = BANG_MODULE[$bo->ma()];
    $dong = DB::table($bang)->whereIn($khoa, array_column($bo->viDu(), $khoa))->get();
    expect($dong)->toHaveCount(2)->and($dong->pluck('status')->unique()->all())->toBe(['draft'])
        ->and($dong->pluck('created_by')->map(fn ($v) => (int) $v)->unique()->values()->all())->toBe([$this->nv->id]);

    $nk = dongNhatKy('nhap_module.'.$bo->ma());
    expect(json_decode((string) $nk['changes'], true)['after'])->toMatchArray(['tao' => 2, 'trung' => 0, 'file' => 'vi-du.json']);

    expect(NhapModule::chay($bo, fileModule($bo), $this->nv, false))->toBe(['loi' => [], 'tao' => 0, 'trung' => 2])
        ->and(NhapModule::chay($bo, fileModule($bo), $this->nv, true))->toBe(['loi' => [], 'tao' => 0, 'trung' => 2])
        ->and(demModule($bo->ma()))->toBe($truoc + 2);
})->with('bo_nhap');

it('file hỏng, sai khung, sai module, items rỗng hoặc quá nhiều, quá 2 MB: báo lỗi, không ghi', function (BoNhap $bo) {
    $truoc = demModule($bo->ma());
    $khac = $bo->ma() === 'reading' ? 'listening' : 'reading';

    expect(duongLoi(NhapModule::chay($bo, '{hỏng', $this->nv, false)))->toBe(['(gốc)'])
        ->and(duongLoi(NhapModule::chay($bo, '[1, 2]', $this->nv, false)))->toBe(['(gốc)'])
        ->and(duongLoi(NhapModule::chay($bo, fileModule($bo, null, ['format' => 'lernbuch-import']), $this->nv, false)))->toContain('format')
        ->and(duongLoi(NhapModule::chay($bo, fileModule($bo, null, ['version' => 2]), $this->nv, false)))->toContain('version')
        ->and(duongLoi(NhapModule::chay($bo, fileModule($bo, []), $this->nv, false)))->toContain('items')
        ->and(duongLoi(NhapModule::chay($bo, fileModule($bo, array_fill(0, $bo->toiDa() + 1, $bo->viDu()[0])), $this->nv, false)))->toContain('items')
        ->and(duongLoi(NhapModule::chay($bo, fileModule($bo, null, ['la' => 1]), $this->nv, false)))->toContain('(gốc)')
        ->and(duongLoi(NhapModule::chay($bo, str_repeat(' ', NhapModule::TOI_DA_BYTE + 1), $this->nv, false)))->toBe(['(gốc)']);

    $sai = NhapModule::chay($bo, fileModule($bo, null, ['module' => $khac]), $this->nv, false);
    expect(duongLoi($sai))->toBe(['module'])->and($sai['loi'][0]['chu'])->toContain(NhapModule::bo($khac)->ten());

    expect(demModule($bo->ma()))->toBe($truoc);
})->with('bo_nhap');

it('hai mục trùng khoá trong file, hoặc một mục lỗi: cả file không ghi', function (BoNhap $bo) {
    $truoc = demModule($bo->ma());
    [$a, $b] = $bo->viDu();
    $trung = NhapModule::chay($bo, fileModule($bo, [$a, $b, $a]), $this->nv, false);
    expect($trung['loi'])->toBe([['duong' => 'items/2', 'chu' => 'Trùng với items/0 trong cùng file.']]);

    $hong = $b;
    unset($hong[$bo->khuon()['required'][0]]);
    expect(duongLoi(NhapModule::chay($bo, fileModule($bo, [$a, $hong]), $this->nv, false)))->toContain('items/1')
        ->and(demModule($bo->ma()))->toBe($truoc);
})->with('bo_nhap');

it('source: mã lạ thì lỗi; mã đúng thì gán cho mục có cột nguồn', function (BoNhap $bo) {
    expect(NhapModule::chay($bo, fileModule($bo, null, ['source' => 'khong-co']), $this->nv, false)['loi'])
        ->toBe([['duong' => 'source', 'chu' => 'Chưa có nguồn mã "khong-co": tạo ở Quản trị → Nguồn trước, hoặc bỏ trường này.']]);

    expect(NhapModule::chay($bo, fileModule($bo, null, ['source' => 'tu-soan']), $this->nv, false)['tao'])->toBe(2);
    [$bang, $khoa] = BANG_MODULE[$bo->ma()];

    if (in_array($bo->ma(), ['exam', 'path'], true)) {
        return;
    }

    $nguon = DB::table('content_sources')->where('code', 'tu-soan')->value('id');
    expect(DB::table($bang)->whereIn($khoa, array_column($bo->viDu(), $khoa))->pluck('source_id')->map(fn ($v) => (int) $v)->unique()->values()->all())->toBe([(int) $nguon]);
})->with('bo_nhap');
