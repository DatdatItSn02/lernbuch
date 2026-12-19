<?php

use App\Filament\Resources\ChuongKhoaHocs\Pages\EditChuongKhoaHoc;
use App\Filament\Resources\ChuongKhoaHocs\Pages\ListChuongKhoaHocs;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;

// Đức–Anh đợt 2, phần E: trang quản trị Chương khoá học (sửa tên, giờ, trạng thái; phần và khối chỉ xem).

beforeEach(function () {
    $this->seed();
    $bay = time();
    $khoa = (int) DB::table('courses')->insertGetId(['slug' => 'deutsch-a1-c2', 'target_lang' => 'de', 'base_lang' => 'en', 'meaning_langs' => '["en"]',
        'title' => 'Deutsch A1–C2', 'level_min' => 1, 'level_max' => 6, 'status' => 'published', 'sort' => 2, 'created_at' => $bay]);
    $this->chuong = (int) DB::table('course_chapters')->insertGetId(['course_id' => $khoa, 'code' => 'K49', 'level' => 5, 'title_de' => 'Wissenschaft',
        'title_en' => 'Science', 'status' => 'published', 'sort' => 49, 'created_at' => $bay, 'updated_at' => $bay]);
    $phan = (int) DB::table('course_sections')->insertGetId(['chapter_id' => $this->chuong, 'code' => 'K49.S01', 'kind' => 'lesson', 'title_de' => 'Thesen', 'sort' => 1]);
    $bo = (int) DB::table('exercise_sets')->insertGetId(['lang' => 'de', 'base_lang' => 'en', 'slug' => 'lw-k49-s01-b04', 'title' => 'K49A · Übungen',
        'section' => 'course', 'level' => 5, 'item_count' => 12, 'context' => '**Text:** Ein Absatz.', 'created_at' => $bay, 'updated_at' => $bay]);
    DB::table('course_blocks')->insert([
        ['chapter_id' => $this->chuong, 'section_id' => $phan, 'code' => 'K49.S01.B00', 'kind' => 'goals', 'title_de' => 'Lernziele', 'exercise_set_id' => null, 'sort' => 0],
        ['chapter_id' => $this->chuong, 'section_id' => $phan, 'code' => 'K49.S01.B04', 'kind' => 'exercises', 'title_de' => 'Übungen', 'exercise_set_id' => $bo, 'sort' => 4],
    ]);
    $this->bo = $bo;
});

it('quản trị: danh sách có chương, cấp C1; sửa tên và trạng thái lưu được; phần và khối hiện để xem', function () {
    $this->actingAs(nhanVien('admin'));

    $this->get('/admin/chuong-khoa-hoc')->assertOk()->assertSee('K49')->assertSee('Wissenschaft')->assertSee('C1');
    Livewire::test(ListChuongKhoaHocs::class)->assertCanSeeTableRecords([$this->chuong]);

    Livewire::test(EditChuongKhoaHoc::class, ['record' => $this->chuong])
        ->assertSee('K49.S01.B04 · exercises · Übungen · bộ lw-k49-s01-b04 (12 câu)')
        ->fillForm(['title_en' => 'Science and research', 'hours' => 14, 'status' => 'draft'])->call('save')->assertHasNoFormErrors();

    expect(DB::table('course_chapters')->where('id', $this->chuong)->first())->toMatchObject(['title_en' => 'Science and research', 'hours' => 14, 'status' => 'draft'])
        ->and(DB::table('course_chapters')->where('id', $this->chuong)->value('code'))->toBe('K49');

    $this->get('/admin/bai-tap/'.$this->bo.'/edit')->assertOk()->assertSee('Ngữ cảnh chung (markdown)');
});

it('tên tiếng Đức bắt buộc; số giờ quá 255 thì lỗi', function () {
    $this->actingAs(nhanVien('content_editor'));

    Livewire::test(EditChuongKhoaHoc::class, ['record' => $this->chuong])
        ->fillForm(['title_de' => '', 'hours' => 300])->call('save')->assertHasFormErrors(['title_de' => 'required', 'hours']);
});

it('người không có quyền sửa nội dung bị chặn', function () {
    $this->actingAs(nhanVien('support'));
    $this->get('/admin/chuong-khoa-hoc')->assertForbidden();
});

// Lộ trình học đợt 1b: ô "Gói Free" (mặc định, mở, khoá), cột kết quả thật, thao tác hàng loạt
it('Gói Free: sửa sang Mở, Khoá, về mặc định lưu đúng; cột hiện kết quả thật; thao tác hàng loạt; nhật ký', function () {
    datGoiMo(false);
    $this->actingAs(nhanVien('admin'));
    $giu = fn () => DB::table('course_chapters')->where('id', $this->chuong)->value('free_access');

    foreach ([1 => 1, 0 => 0, '' => null] as $chon => $mong) {
        Livewire::test(EditChuongKhoaHoc::class, ['record' => $this->chuong])
            ->fillForm(['free_access' => $chon === '' ? null : $chon])->call('save')->assertHasNoFormErrors();
        expect($giu())->toBe($mong);
    }

    // K49 cấp C1, mặc định: Free bị khoá; thêm một chương A1 mặc định: mở
    $a1 = (int) DB::table('course_chapters')->insertGetId(['course_id' => DB::table('course_chapters')->where('id', $this->chuong)->value('course_id'),
        'code' => 'K01', 'level' => 1, 'title_de' => 'Hallo', 'status' => 'published', 'sort' => 1, 'created_at' => time(), 'updated_at' => time()]);
    $this->get('/admin/chuong-khoa-hoc')->assertOk()->assertSee('Khoá (mặc định)')->assertSee('Mở (mặc định)');

    Livewire::test(ListChuongKhoaHocs::class)->callTableBulkAction('mo-free', [$this->chuong, $a1]);
    expect(DB::table('course_chapters')->whereIn('id', [$this->chuong, $a1])->pluck('free_access')->unique()->values()->all())->toBe([1])
        ->and(DB::table('audit_logs')->where('action', 'content.free_access')->exists())->toBeTrue();
    $this->get('/admin/chuong-khoa-hoc')->assertOk()->assertDontSee('(mặc định)');

    Livewire::test(ListChuongKhoaHocs::class)->callTableBulkAction('khoa-free', [$a1]);
    expect(DB::table('course_chapters')->where('id', $a1)->value('free_access'))->toBe(0);
    Livewire::test(ListChuongKhoaHocs::class)->callTableBulkAction('mac-dinh-free', [$a1, $this->chuong]);
    expect(DB::table('course_chapters')->whereIn('id', [$this->chuong, $a1])->whereNotNull('free_access')->count())->toBe(0);
});
