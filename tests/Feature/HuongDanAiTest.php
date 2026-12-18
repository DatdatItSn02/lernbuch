<?php

use App\Filament\Resources\BaiDocs\BaiDocResource;
use App\Filament\Resources\BaiDocs\Pages\ListBaiDocs;
use App\Filament\Resources\BaiNghes\Pages\ListBaiNghes;
use App\Filament\Resources\BoBaiTaps\Pages\ListBoBaiTaps;
use App\Filament\Resources\ChuDes\Pages\ListChuDes;
use App\Filament\Resources\DeLuyens\Pages\ListDeLuyens;
use App\Filament\Resources\DeNois\Pages\ListDeNois;
use App\Filament\Resources\DeViets\Pages\ListDeViets;
use App\Filament\Resources\DongTus\Pages\ListDongTus;
use App\Filament\Resources\LoTrinhs\Pages\ListLoTrinhs;
use App\Filament\Resources\LuotNhaps\LuotNhapResource;
use App\Filament\Resources\LuotNhaps\Pages\CreateLuotNhap;
use App\Filament\Resources\NguPhaps\Pages\ListNguPhaps;
use App\Filament\Resources\Thes\Pages\ListThes;
use App\Filament\Resources\Thes\TheResource;
use App\Support\NhapModule\BoNhap;
use App\Support\NhapModule\HuongDanAi;
use App\Support\NhapModule\NhapModule;
use App\Support\NhapNoiDung\KiemTep;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;

// Việc từ, nghe, đọc D4: file hướng dẫn cho AI (sinh từ khuôn và ví dụ của bộ nhập) và hai nút ở mười một trang danh sách.

beforeEach(function () {
    $this->seed();
    $this->seed(NoiDungThuSeeder::class);
    $this->nv = nhanVien('content_editor');
    $this->actingAs($this->nv);
});

/** Khối ```json đầu tiên của file hướng dẫn. */
function khoiJson(string $md): string
{
    expect(preg_match('/```json\n(.*?)\n```/s', $md, $m))->toBe(1);

    return $m[1];
}

/** Mọi tên trường (đường dẫn) của khuôn một mục, như bảng trong file hướng dẫn. */
function duongTruong(array $k, string $tien = ''): array
{
    $ra = [];

    foreach ($k['properties'] ?? [] as $ten => $con) {
        $ra[] = $tien.$ten;

        if (($con['items']['type'] ?? null) === 'object') {
            array_push($ra, ...duongTruong($con['items'], $tien.$ten.'[].'));
        }
    }

    return $ra;
}

dataset('bo_huong_dan', array_map(fn (string $lop) => [new $lop], NhapModule::BO));

it('module mới: đủ mọi trường và luật; khối ví dụ trong file nhập được không lỗi', function (BoNhap $bo) {
    $md = HuongDanAi::choModule($bo);

    foreach (duongTruong($bo->khuon()) as $t) {
        expect($md)->toContain('| `'.$t.'` |');
    }

    foreach ($bo->luat() as $l) {
        expect($md)->toContain('- '.$l);
    }

    expect($md)->toContain('| `format` |')->toContain('| `source` |')->toContain('Chỉ trả về JSON hợp lệ')
        ->and(NhapModule::chay($bo, khoiJson($md), $this->nv, false))->toBe(['loi' => [], 'tao' => 2, 'trung' => 0]);
})->with('bo_huong_dan');

it('đường nhập cũ: từng phần và bản đủ năm phần có phần đầu, bảng trường, ví dụ qua được KiemTep', function () {
    $dau = explode("\n", trim((string) file_get_contents(base_path('import/huong-dan-claude.md'))))[0];
    $schema = json_decode((string) file_get_contents(base_path('import/lernbuch-import.schema.json')), true);

    foreach ([...array_keys(HuongDanAi::PHAN), null] as $phan) {
        $md = HuongDanAi::choLernbuchImport($phan);
        $doc = KiemTep::doc(khoiJson($md));
        expect($md)->toStartWith($dau)->toContain('| `course` |')->and($doc['errors'])->toBe([])
            ->and(KiemTep::kiem($doc['data'])['errors'])->toBe([]);

        foreach ($phan === null ? array_keys(HuongDanAi::PHAN) : [$phan] as $p) {
            foreach (array_keys($schema['$defs'][HuongDanAi::PHAN[$p][0]]['properties']) as $t) {
                expect($md)->toContain('| `'.$t.'` |');
            }

            expect(json_decode(khoiJson($md), true))->toHaveKey($p);
        }
    }

    expect(json_decode(khoiJson(HuongDanAi::choLernbuchImport('cards')), true))->toHaveKeys(['cards', 'topics'])->not->toHaveKey('verbs')
        ->and(fn () => HuongDanAi::choLernbuchImport('khac'))->toThrow(InvalidArgumentException::class);
});

it('mọi trường của schema cũ có mô tả', function () {
    $thieu = [];
    $duyet = function (array $n, string $p) use (&$duyet, &$thieu): void {
        foreach ($n['properties'] ?? [] as $k => $v) {
            if (! isset($v['description'])) {
                $thieu[] = "{$p}.{$k}";
            }

            $duyet($v, "{$p}.{$k}");
        }
    };
    $schema = json_decode((string) file_get_contents(base_path('import/lernbuch-import.schema.json')), true);
    $duyet($schema, '');

    foreach ($schema['$defs'] as $k => $v) {
        $duyet($v, '$defs.'.$k);
    }

    expect($thieu)->toBe([]);
});

it('mười một trang danh sách có hai nút; tải hướng dẫn ra file .md đúng tên', function () {
    $trang = [
        ListChuDes::class => 'topics', ListThes::class => 'cards', ListNguPhaps::class => 'grammar', ListBoBaiTaps::class => 'exercises',
        ListDongTus::class => 'verbs', ListBaiDocs::class => 'reading', ListBaiNghes::class => 'listening', ListDeViets::class => 'writing',
        ListDeNois::class => 'speaking', ListDeLuyens::class => 'exam', ListLoTrinhs::class => 'path',
    ];

    foreach ($trang as $lop => $ma) {
        Livewire::test($lop)->assertActionVisible('nhap-json')->assertActionVisible('huong-dan-ai')
            ->callAction('huong-dan-ai')->assertFileDownloaded(HuongDanAi::tenFile($ma));
    }

    Livewire::test(ListThes::class)->assertActionHasUrl('nhap-json', LuotNhapResource::getUrl('create'));
    Livewire::test(CreateLuotNhap::class)->callAction('huong-dan-ai')->assertFileDownloaded('huong-dan-ai-lernbuch-import.md');
});

it('nút Nhập JSON: file lỗi hiện lỗi, không ghi; chỉ kiểm thì không ghi; tắt chỉ kiểm thì tạo nháp', function () {
    $bo = NhapModule::bo('reading');
    $tep = fn (string $chu, string $ten = 'bai-doc.json') => UploadedFile::fake()->createWithContent($ten, $chu);
    $truoc = DB::table('reading_texts')->count();

    Livewire::test(ListBaiDocs::class)->callAction('nhap-json', ['tep' => $tep('{hỏng'), 'chi_kiem' => false])
        ->assertNotified('File có 1 lỗi, chưa ghi gì.');
    Livewire::test(ListBaiDocs::class)->callAction('nhap-json', ['tep' => $tep(fileModule($bo), 'bai-doc.txt'), 'chi_kiem' => false])
        ->assertNotified('File phải có đuôi .json.');
    Livewire::test(ListBaiDocs::class)->callAction('nhap-json', ['tep' => $tep(fileModule($bo))])
        ->assertNotified('File hợp lệ: sẽ tạo 2 mục, bỏ qua 0 mục đã có.');
    expect(DB::table('reading_texts')->count())->toBe($truoc);

    Livewire::test(ListBaiDocs::class)->callAction('nhap-json', ['tep' => $tep(fileModule($bo)), 'chi_kiem' => false])
        ->assertNotified('Đã tạo 2 mục nháp, bỏ qua 0 mục đã có.');
    expect(DB::table('reading_texts')->count())->toBe($truoc + 2);
});

it('người không có quyền sửa nội dung không vào được trang (nên không thấy hai nút)', function () {
    $this->actingAs(nhanVien('support'));
    $this->get(BaiDocResource::getUrl('index'))->assertForbidden();
    $this->get(TheResource::getUrl('index'))->assertForbidden();
});

it('Đức–Anh đợt 1b: hướng dẫn file nhập có tiếng gốc base_lang, các trường tiếng Anh, tên file mẫu tiếng Anh', function () {
    $md = HuongDanAi::choLernbuchImport();

    expect($md)->toContain('| `base_lang` |')->toContain('| `title_en` |')->toContain('| `meanings_en` |')->toContain('| `explain_en` |')
        ->toContain('"base_lang": "en"')->toContain('vi-du-a1-essen-en.lernbuch.json');
});
