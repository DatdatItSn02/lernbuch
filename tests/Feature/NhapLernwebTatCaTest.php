<?php

use App\Console\Commands\NhapLernwebTatCa;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

// Đức–Anh đợt 9 (docs/viec-de-en-dot-9.md mục 3): nhập đủ các gói một lần (đợt 10 thêm tu-chu-de, đợt 11 thêm cum-tu, hoàn thiện A1, A2 thêm
// tu-vi), tự kiểm số lượng, nhập lại không đổi.

beforeEach(function () {
    $this->seed();
    config(['lernweb.vi' => base_path('tests/fixtures/lernweb-vi'), 'lernweb.ban_dich' => base_path('tests/fixtures/ban-dich')]);
});

/** Gốc mẫu: raw_v7 bản V6 (có wortschatz/, Đức–Anh đợt 10) và ba thư mục lesen, schreiben, sprechen của mẫu cũ. */
function gocLw(): string
{
    static $goc = null;

    if ($goc === null) {
        $goc = sys_get_temp_dir().'/lwg-'.uniqid();
        mkdir($goc);
        symlink(base_path('tests/fixtures/lernweb-v6/raw_v7'), "{$goc}/raw_v7");

        foreach (['lesen', 'schreiben', 'sprechen'] as $d) {
            symlink(base_path("tests/fixtures/lernweb/{$d}"), "{$goc}/{$d}");
        }
    }

    return $goc;
}

/** Số đọc được của từng gói trên mẫu (chạy thử từng gói; gói nghe cần khoá học đã nhập). @return array<string, array<string, int>> */
function soMauLw(): array
{
    $mong = [];

    foreach (NhapLernwebTatCa::GOI as $goi => $con) {
        $thuMuc = $con !== null && is_dir(gocLw()."/{$con}") ? gocLw()."/{$con}" : gocLw();
        $json = tempnam(sys_get_temp_dir(), 'lwt');
        expect(Artisan::call('app:nhap-lernweb', ['goi' => $goi, 'nguon' => $thuMuc, '--json' => $json]))->toBe(0);
        // "… sẽ tạo", "… sẽ sửa" (gói tu-vi) chỉ có khi chạy thử
        $mong[$goi] = array_filter(json_decode((string) file_get_contents($json), true)['so'], fn ($k) => ! str_contains($k, ' sẽ '), ARRAY_FILTER_USE_KEY);
    }

    return $mong;
}

it('chạy thử: đủ các gói, tu-vi chờ tu-vung, nghe chờ khoa-hoc, mã 0, không ghi dòng nào', function () {
    $ma = Artisan::call('app:nhap-lernweb-tat-ca', ['--goc' => gocLw()]);
    $ra = Artisan::output();

    expect($ma)->toBe(0, $ra)->and($ra)->toContain('chờ tu-vung')->toContain('chờ khoa-hoc')->toContain('✔ Đủ các gói');

    expect(DB::table('reading_texts')->whereNotNull('code')->count())->toBe(0)
        ->and(DB::table('listening_clips')->whereNotNull('code')->count())->toBe(0)
        ->and(DB::table('course_chapters')->count())->toBe(0);
});

it('ghi: đủ nội dung của các gói; lần hai --kiem --khong-doi khớp số và 0 tạo, 0 sửa', function () {
    test()->artisan('app:nhap-lernweb-tat-ca', ['--goc' => gocLw(), '--ghi' => true])->assertExitCode(0);

    expect(DB::table('course_chapters')->count())->toBeGreaterThan(0)
        ->and(DB::table('reading_texts')->whereNotNull('code')->count())->toBeGreaterThan(0)
        ->and(DB::table('writing_tasks')->whereNotNull('code')->count())->toBeGreaterThan(0)
        ->and(DB::table('exam_sets')->whereNotNull('code')->count())->toBeGreaterThan(0)
        ->and(DB::table('speaking_sets')->count())->toBeGreaterThan(0)
        ->and(DB::table('listening_clips')->whereNotNull('code')->count())->toBeGreaterThan(0)
        ->and(DB::table('cards')->where('card_key', 'like', 'lw-s-%')->count())->toBeGreaterThan(0)
        ->and(DB::table('cards')->where('card_key', 'like', 'lw-p-%')->count())->toBeGreaterThan(0)
        ->and(DB::table('verbs')->whereNotNull('extra')->count())->toBeGreaterThan(0)
        ->and(DB::table('card_translations')->where('lang', 'vi')->whereIn('meaning', ['tên', 'nói', 'bảng', 'hệ thống sưởi'])->count())->toBe(4);

    config(['lernweb.mong_doi' => soMauLw()]);

    test()->artisan('app:nhap-lernweb-tat-ca', ['--goc' => gocLw(), '--ghi' => true, '--kiem' => true, '--khong-doi' => true])
        ->expectsOutputToContain('✔ Đủ các gói, số lượng khớp')->assertExitCode(0);
});

it('ghi lại sau khi câu bài nghe bị sửa tay: --khong-doi báo lệch, mã 1', function () {
    test()->artisan('app:nhap-lernweb-tat-ca', ['--goc' => gocLw(), '--ghi' => true])->assertExitCode(0);
    $clip = DB::table('listening_clips')->whereNotNull('code')->value('id');
    DB::table('listening_segments')->where('clip_id', $clip)->update(['text' => 'Sửa tay']);

    test()->artisan('app:nhap-lernweb-tat-ca', ['--goc' => gocLw(), '--ghi' => true, '--khong-doi' => true])
        ->expectsOutputToContain('✘ nghe.cau_nghe')->expectsOutputToContain('✘ Chưa đạt')->assertExitCode(1);
});

it('--kiem: số mong đợi sai hoặc mục không có trong báo cáo thì mã 1', function () {
    config(['lernweb.mong_doi' => ['doc' => ['bai' => 999, 'khong_co' => 1]]]);

    test()->artisan('app:nhap-lernweb-tat-ca', ['--goc' => gocLw(), '--chi' => 'doc', '--kiem' => true])
        ->expectsOutputToContain('✘ doc.bai: mong đợi 999')
        ->expectsOutputToContain('✘ doc.khong_co: mong đợi 1, báo cáo không có mục này')->assertExitCode(1);
});

it('gốc chỉ có raw_v7: doc, viet, noi thiếu, mã 1; --bo-qua-thieu thì mã 0 và vẫn kể gói thiếu', function () {
    $goc = sys_get_temp_dir().'/lwt-'.uniqid();
    mkdir($goc);
    symlink(gocLw().'/raw_v7', "{$goc}/raw_v7");

    // Artisan::call chứ không phải artisan() của test: lệnh con phải in ra output thật thì mới biết gói nào chỉ đang chờ gói khác
    foreach ([1 => [], 0 => ['--bo-qua-thieu' => true]] as $ma => $them) {
        expect(Artisan::call('app:nhap-lernweb-tat-ca', ['--goc' => $goc, ...$them]))->toBe($ma)
            ->and(Artisan::output())->toContain('Gói thiếu file hoặc chưa đủ điều kiện: doc, viet, noi'.PHP_EOL);
    }
});

it('--chi chỉ chạy một gói; gói lạ mã 2; --ban-nhap ghi bài đọc ở dạng nháp', function () {
    test()->artisan('app:nhap-lernweb-tat-ca', ['--goc' => gocLw(), '--chi' => 'khac'])
        ->expectsOutputToContain('Không có gói "khac"')->assertExitCode(2);

    test()->artisan('app:nhap-lernweb-tat-ca', ['--goc' => gocLw(), '--chi' => 'doc', '--ghi' => true, '--ban-nhap' => true])
        ->expectsOutputToContain('== doc ==')->doesntExpectOutputToContain('== tu-vung ==')->assertExitCode(0);

    expect(DB::table('reading_texts')->whereNotNull('code')->count())->toBeGreaterThan(0)
        ->and(DB::table('reading_texts')->whereNotNull('code')->where('status', '!=', 'draft')->count())->toBe(0)
        ->and(DB::table('course_chapters')->count())->toBe(0);
});

it('--chi=tu-vi: chưa có thẻ từ thì mã 1 kèm lý do; có thẻ rồi thì ghi', function () {
    test()->artisan('app:nhap-lernweb-tat-ca', ['--goc' => gocLw(), '--chi' => 'tu-vi', '--ghi' => true])
        ->expectsOutputToContain('chạy gói tu-vung trước')->assertExitCode(1);
    test()->artisan('app:nhap-lernweb-tat-ca', ['--goc' => gocLw(), '--chi' => 'tu-vung', '--ghi' => true])->assertExitCode(0);
    test()->artisan('app:nhap-lernweb-tat-ca', ['--goc' => gocLw(), '--chi' => 'tu-vi', '--ghi' => true])->assertExitCode(0);

    expect(DB::table('card_translations')->where('lang', 'vi')->where('meaning', 'tên')->exists())->toBeTrue();
});

it('--chi=nghe chạy được sau khi đã có khoá học (gói không có thư mục con)', function () {
    test()->artisan('app:nhap-lernweb-tat-ca', ['--goc' => gocLw(), '--chi' => 'khoa-hoc', '--ghi' => true])->assertExitCode(0);
    test()->artisan('app:nhap-lernweb-tat-ca', ['--goc' => gocLw(), '--chi' => 'nghe', '--ghi' => true])->assertExitCode(0);

    expect(DB::table('listening_clips')->whereNotNull('code')->count())->toBeGreaterThan(0);
});
