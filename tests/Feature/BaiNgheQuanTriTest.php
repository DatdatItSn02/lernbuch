<?php

use App\Filament\Resources\BaiNghes\Pages\CreateBaiNghe;
use App\Filament\Resources\BaiNghes\Pages\EditBaiNghe;
use App\Filament\Resources\BaiNghes\Pages\ListBaiNghes;
use App\Models\ListeningClip;
use App\Models\User;
use App\Support\Nghe\BaiNghe;
use Filament\Actions\DeleteAction;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Livewire\Livewire;

// G5 tuần 3, mục tự kiểm 7: trang quản trị "Bài nghe": tạo, sửa, xoá; file và link; điều kiện xuất bản; trần dung lượng.

beforeEach(function () {
    $this->seed();
    Storage::fake(BaiNghe::O);
    $this->nguon = (int) DB::table('content_sources')->insertGetId(['code' => 'tu-soan', 'name' => 'Tự soạn', 'commercial_use' => 'allowed', 'created_at' => time()]);
    $this->actingAs(nhanVien('content_editor'));
});

/** File mp3 giả: đầu ID3 để máy nhận ra audio/mpeg. */
function mp3(string $ten = 'im-cafe.mp3', int $kb = 20): UploadedFile
{
    return UploadedFile::fake()->createWithContent($ten, "ID3\x03\x00\x00\x00\x00\x00\x00".str_repeat("\xFF\xFB\x90\x00", $kb * 256));
}

it('tạo bài kiểu file: lưu file vào ổ nghe, số byte, các câu, nhật ký', function () {
    Livewire::test(CreateBaiNghe::class)
        ->fillForm(['title' => 'Im Café', 'level' => 1, 'source_id' => $this->nguon, 'kind' => 'file', 'audio_path' => mp3(), 'transcript' => LOI_THOAI_MAU, 'sort' => 1])
        ->call('create')->assertHasNoFormErrors();

    $bai = ListeningClip::query()->firstOrFail();
    Storage::disk(BaiNghe::O)->assertExists((string) $bai->audio_path);
    expect($bai->kind)->toBe('file')->and($bai->audio_bytes)->toBeGreaterThan(20000)->and($bai->segment_count)->toBe(3)
        ->and($bai->timed)->toBeTrue()->and($bai->owner_user_id)->toBeNull()->and($bai->video_id)->toBeNull()
        ->and(dongNhatKy('listening_clip.create')['subject_id'] ?? null)->toBe($bai->id);
});

it('tạo bài kiểu YouTube: lưu mã video; link không phải YouTube báo lỗi ở ô', function () {
    Livewire::test(CreateBaiNghe::class)
        ->fillForm(['title' => 'Am Bahnhof', 'kind' => 'youtube', 'video_url' => 'https://vimeo.com/1', 'transcript' => LOI_THOAI_MAU])
        ->call('create')->assertHasFormErrors(['video_url']);

    Livewire::test(CreateBaiNghe::class)
        ->fillForm(['title' => 'Am Bahnhof', 'kind' => 'youtube', 'video_url' => 'https://youtu.be/dQw4w9WgXcQ', 'transcript' => LOI_THOAI_MAU])
        ->call('create')->assertHasNoFormErrors();
    expect(ListeningClip::query()->sole()->video_id)->toBe('dQw4w9WgXcQ');
});

it('file .wav, file 6 MB bị từ chối; vượt trần tổng dung lượng bị từ chối', function () {
    $wav = UploadedFile::fake()->createWithContent('a.wav', "RIFF\x24\x00\x00\x00WAVEfmt ".str_repeat("\x00", 2000));
    Livewire::test(CreateBaiNghe::class)->fillForm(['title' => 'x', 'kind' => 'file', 'audio_path' => $wav, 'transcript' => LOI_THOAI_MAU])
        ->call('create')->assertHasFormErrors(['audio_path']);
    Livewire::test(CreateBaiNghe::class)->fillForm(['title' => 'x', 'kind' => 'file', 'audio_path' => mp3('lon.mp3', 6 * 1024), 'transcript' => LOI_THOAI_MAU])
        ->call('create')->assertHasFormErrors(['audio_path']);

    config(['nghe.tong_mb' => 1]);
    taoBaiNghe(['kind' => 'file', 'audio_bytes' => 900 * 1024]);
    Livewire::test(CreateBaiNghe::class)->fillForm(['title' => 'x', 'kind' => 'file', 'audio_path' => mp3('them.mp3', 200), 'transcript' => LOI_THOAI_MAU])
        ->call('create')->assertHasFormErrors(['audio_path']);
    expect(ListeningClip::query()->whereNotNull('audio_path')->count())->toBe(0);
});

it('xuất bản thiếu nguồn, thiếu file, thiếu link, lời thoại không có câu: báo lỗi đúng ô, không lưu', function () {
    $this->actingAs(nhanVien('content_reviewer'));

    Livewire::test(CreateBaiNghe::class)->fillForm(['title' => 'x', 'status' => 'published', 'kind' => 'file', 'audio_path' => mp3(), 'transcript' => LOI_THOAI_MAU])
        ->call('create')->assertHasFormErrors(['source_id']);
    Livewire::test(CreateBaiNghe::class)->fillForm(['title' => 'x', 'status' => 'published', 'source_id' => $this->nguon, 'kind' => 'file', 'transcript' => LOI_THOAI_MAU])
        ->call('create')->assertHasFormErrors(['audio_path']);
    Livewire::test(CreateBaiNghe::class)->fillForm(['title' => 'x', 'status' => 'published', 'source_id' => $this->nguon, 'kind' => 'youtube', 'transcript' => LOI_THOAI_MAU])
        ->call('create')->assertHasFormErrors(['video_url']);
    Livewire::test(CreateBaiNghe::class)->fillForm(['title' => 'x', 'source_id' => $this->nguon, 'kind' => 'youtube', 'video_url' => 'https://youtu.be/dQw4w9WgXcQ', 'transcript' => '[Musik]'])
        ->call('create')->assertHasFormErrors(['transcript']);

    expect(ListeningClip::query()->count())->toBe(0);

    Livewire::test(CreateBaiNghe::class)->fillForm(['title' => 'Đủ', 'status' => 'published', 'source_id' => $this->nguon, 'kind' => 'youtube',
        'video_url' => 'https://youtu.be/dQw4w9WgXcQ', 'transcript' => LOI_THOAI_MAU])->call('create')->assertHasNoFormErrors();
    expect(ListeningClip::query()->sole()->published_at)->not->toBeNull();
});

it('sửa: lời thoại điền sẵn; đổi lời thoại thay câu và xoá tiến độ; giữ lời thoại thì tiến độ còn; đổi file thì file cũ biến mất', function () {
    Livewire::test(CreateBaiNghe::class)
        ->fillForm(['title' => 'Im Café', 'source_id' => $this->nguon, 'kind' => 'file', 'audio_path' => mp3(), 'transcript' => LOI_THOAI_MAU])
        ->call('create')->assertHasNoFormErrors();
    $bai = ListeningClip::query()->sole();
    $fileCu = (string) $bai->audio_path;
    $u = User::factory()->create();
    DB::table('listening_progress')->insert(['user_id' => $u->id, 'segment_id' => BaiNghe::cacCau($bai->id)[0]['id'], 'clip_id' => $bai->id, 'attempts' => 1, 'passed' => 1, 'score' => 100]);

    Livewire::test(EditBaiNghe::class, ['record' => $bai->id])->assertFormSet(['transcript' => LOI_THOAI_MAU])
        ->fillForm(['title' => 'Im Café (neu)'])->call('save')->assertHasNoFormErrors();
    expect(DB::table('listening_progress')->where('clip_id', $bai->id)->count())->toBe(1);

    // Như trên giao diện: bỏ file cũ rồi tải file mới
    Livewire::test(EditBaiNghe::class, ['record' => $bai->id])->set('data.audio_path', [])
        ->fillForm(['transcript' => LOI_THOAI_MAU."\n0:10 Tschüss.", 'audio_path' => mp3('moi.mp3')])->call('save')->assertHasNoFormErrors();
    $bai->refresh();
    expect($bai->segment_count)->toBe(4)->and(DB::table('listening_progress')->where('clip_id', $bai->id)->count())->toBe(0)
        ->and($bai->audio_path)->not->toBe($fileCu);
    Storage::disk(BaiNghe::O)->assertMissing($fileCu);
    Storage::disk(BaiNghe::O)->assertExists((string) $bai->audio_path);
});

it('xoá bài: xoá mềm, câu và tiến độ mất, file mất', function () {
    Livewire::test(CreateBaiNghe::class)
        ->fillForm(['title' => 'Im Café', 'kind' => 'file', 'audio_path' => mp3(), 'transcript' => LOI_THOAI_MAU])->call('create')->assertHasNoFormErrors();
    $bai = ListeningClip::query()->sole();

    Livewire::test(EditBaiNghe::class, ['record' => $bai->id])->callAction(DeleteAction::class);

    expect(DB::table('listening_clips')->where('id', $bai->id)->value('deleted_at'))->not->toBeNull()
        ->and(DB::table('listening_segments')->where('clip_id', $bai->id)->count())->toBe(0);
    Storage::disk(BaiNghe::O)->assertMissing((string) $bai->audio_path);
});

it('quyền: vai trò không có quyền nội dung 403; bài riêng của người học không hiện trong danh sách', function () {
    $this->actingAs(User::factory()->create())->get('/admin/bai-nghe')->assertForbidden();
    $this->actingAs(nhanVien('support'))->get('/admin/bai-nghe')->assertForbidden();

    $this->actingAs(nhanVien('content_editor'));
    $thuVien = taoBaiNghe(['title' => 'Thư viện']);
    $rieng = taoBaiNghe(['title' => 'Của người học', 'owner_user_id' => User::factory()->create()->id]);

    Livewire::test(ListBaiNghes::class)->assertCanSeeTableRecords([ListeningClip::query()->find($thuVien)])
        ->assertCanNotSeeTableRecords([ListeningClip::query()->find($rieng)])->assertSee('File audio đã dùng');
    $this->get("/admin/bai-nghe/{$rieng}/edit")->assertNotFound();
});

it('G5 tuần 4: nút Tải subtitle điền ô lời thoại và báo số câu; quản trị không bị tính lượt ngày', function () {
    DB::table('settings')->where('name', 'plans.open_access')->update(['value' => 'false']);
    $trang = Livewire::test(CreateBaiNghe::class)->fillForm(['title' => 'Podcast', 'kind' => 'youtube', 'video_url' => 'https://youtu.be/aaaaaaaaaaa', 'transcript' => 'cũ'])
        ->assertActionVisible('taiSubtitle')->assertActionEnabled('taiSubtitle')
        ->callAction('taiSubtitle')->assertNotified('Đã tải 6 câu. Xem lại rồi lưu.');

    expect($trang->get('data.transcript'))->toStartWith("0:00 Hallo und herzlich willkommen zu unserem Podcast.\n0:03.1 Heute");
    $trang->call('create')->assertHasNoFormErrors();
    expect(ListeningClip::query()->sole()->segment_count)->toBe(6);

    foreach (['bbbbbbbbbbb', 'ccccccccccc', 'ddddddddddd'] as $ma) {
        Livewire::test(CreateBaiNghe::class)->fillForm(['title' => 'x', 'kind' => 'youtube', 'video_url' => "https://youtu.be/{$ma}"])
            ->callAction('taiSubtitle')->assertNotified('Đã tải 6 câu. Xem lại rồi lưu.');
    }
});

it('G5 tuần 4: Tải subtitle — link lạ và video không có phụ đề báo đỏ, ô không đổi; không có nguồn thì nút tắt; bài kiểu file không có nút', function () {
    Livewire::test(CreateBaiNghe::class)->fillForm(['title' => 'x', 'kind' => 'youtube', 'video_url' => 'https://vimeo.com/1', 'transcript' => 'cũ'])
        ->callAction('taiSubtitle')->assertNotified(__('api.nghe_link_la'))->assertSet('data.transcript', 'cũ');
    Livewire::test(CreateBaiNghe::class)->fillForm(['title' => 'x', 'kind' => 'youtube', 'video_url' => 'https://youtu.be/nosub000000', 'transcript' => 'cũ'])
        ->callAction('taiSubtitle')->assertNotified(__('api.phu_de_khong_co'))->assertSet('data.transcript', 'cũ');
    Livewire::test(CreateBaiNghe::class)->fillForm(['kind' => 'file'])->assertActionHidden('taiSubtitle');

    $bai = taoBaiNghe(['status' => 'draft']);
    config(['nghe.phu_de.bo' => null, 'nghe.phu_de.khoa' => '']);
    Livewire::test(EditBaiNghe::class, ['record' => $bai])->assertActionVisible('taiSubtitle')->assertActionDisabled('taiSubtitle');
});

it('Đức–Anh đợt 7a: bài nhập từ khoá học: mã, giọng chỉ xem; sửa tên giữ mã, người nói, bản dịch; cấp C2 lưu được', function () {
    $id = taoBaiNghe(['kind' => 'file', 'video_id' => null, 'status' => 'draft', 'published_at' => null, 'code' => 'K70.S01.B02', 'voice' => 'de_DE-thu', 'level' => 6, 'source_id' => $this->nguon]);
    DB::table('listening_segments')->where('clip_id', $id)->update(['speaker' => 'Ana', 'translation' => 'Hi.']);

    Livewire::test(EditBaiNghe::class, ['record' => $id])
        ->assertFormSet(['code' => 'K70.S01.B02', 'voice' => 'de_DE-thu', 'level' => 6])
        ->assertFormFieldIsDisabled('code')->assertFormFieldIsDisabled('voice')
        ->fillForm(['title' => 'K70A · Neu · Dialog', 'code' => 'khac'])->call('save')->assertHasNoFormErrors();

    $bai = ListeningClip::query()->findOrFail($id);
    expect([$bai->title, $bai->code, $bai->voice, $bai->level])->toBe(['K70A · Neu · Dialog', 'K70.S01.B02', 'de_DE-thu', 6])
        ->and(DB::table('listening_segments')->where('clip_id', $id)->pluck('speaker')->unique()->all())->toBe(['Ana']);

    Livewire::test(CreateBaiNghe::class)->assertFormFieldIsHidden('code')->assertFormFieldIsHidden('voice');
    Livewire::test(ListBaiNghes::class)->assertCanSeeTableRecords([$bai])->assertTableColumnExists('code');
});

it('Đức–Anh đợt 7b: bài giọng máy: tạo và xuất bản không cần file; không có lời thoại thì lỗi; đổi sang file vẫn đòi file', function () {
    Livewire::test(CreateBaiNghe::class)
        ->fillForm(['title' => 'Im Café (giọng máy)', 'level' => 1, 'source_id' => $this->nguon, 'kind' => 'tts', 'status' => 'published', 'transcript' => LOI_THOAI_MAU, 'sort' => 1])
        ->call('create')->assertHasNoFormErrors();
    $bai = ListeningClip::query()->sole();
    expect([$bai->kind, $bai->audio_path, $bai->video_id, $bai->segment_count])->toBe(['tts', null, null, 3]);

    // Xuất bản bài giọng máy không cần file
    Livewire::test(EditBaiNghe::class, ['record' => $bai->id])->fillForm(['status' => 'published'])->call('save')->assertHasNoFormErrors(['audio_path']);
    DB::table('listening_clips')->where('id', $bai->id)->update(['status' => 'published']);

    Livewire::test(CreateBaiNghe::class)
        ->fillForm(['title' => 'Trống', 'level' => 1, 'source_id' => $this->nguon, 'kind' => 'tts', 'status' => 'published', 'transcript' => ''])
        ->call('create')->assertHasFormErrors(['transcript']);

    Livewire::test(EditBaiNghe::class, ['record' => $bai->id])->fillForm(['kind' => 'file'])->call('save')->assertHasFormErrors(['audio_path']);
});
