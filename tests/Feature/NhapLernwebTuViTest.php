<?php

use App\Filament\Resources\Thes\Pages\EditThe;
use App\Models\User;
use App\Support\NhapLernweb\GoiTuVi;
use Filament\Forms\Components\Repeater;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;

// Hoàn thiện A1, A2 chặng 3 (docs/viec-hoan-thien-a1-a2.md): gói tu-vi ghi nghĩa Việt, câu ví dụ, mẹo giống từ vào thẻ từ của gói tu-vung.
// Mẫu tests/fixtures/lernweb-vi (4 thẻ) trên thẻ của tests/fixtures/lernweb-v6.

const GOC_TU_VI = 'tests/fixtures/lernweb-v6';

beforeEach(function () {
    $this->seed();
    config(['lernweb.vi' => base_path('tests/fixtures/lernweb-vi')]);
    nhapTuVi('tu-vung');
});

/**
 * @param  array<string, mixed>  $them
 * @return array<string, mixed>
 */
function nhapTuVi(string $goi = 'tu-vi', array $them = ['--ghi' => true], int $maThoat = 0): array
{
    $json = tempnam(sys_get_temp_dir(), 'lwvi');
    test()->artisan('app:nhap-lernweb', ['goi' => $goi, 'nguon' => base_path(GOC_TU_VI), '--json' => $json, ...$them])->assertExitCode($maThoat)->run();

    return json_decode((string) file_get_contents($json), true) ?? [];
}

/** Gói tu-vi đọc các dòng này thay cho file mẫu. @param  list<array<string, mixed>>  $dong */
function datDongTuVi(array $dong): void
{
    $thuMuc = sys_get_temp_dir().'/lwvi-'.uniqid();
    mkdir($thuMuc);
    file_put_contents("{$thuMuc}/tu-mau.jsonl", implode("\n", array_map(fn ($d) => json_encode($d, JSON_UNESCAPED_UNICODE), $dong)));
    config(['lernweb.vi' => $thuMuc]);
}

function theTuVi(string $khoa): stdClass
{
    return DB::table('cards')->where('card_key', $khoa)->whereNull('owner_user_id')->first();
}

function nghiaTuVi(string $khoa): ?stdClass
{
    return DB::table('card_translations')->where('card_id', theTuVi($khoa)->id)->where('lang', 'vi')->first();
}

/** @return list<array{0: string, 1: array<string, string>|null}> câu ví dụ theo thứ tự: câu, bản dịch */
function cauTuVi(string $khoa): array
{
    return DB::table('card_examples')->where('card_id', theTuVi($khoa)->id)->orderBy('sort')->get()
        ->map(fn ($c) => [(string) $c->sentence, $c->translations !== null ? json_decode($c->translations, true) : null])->all();
}

/** @return array<string, mixed> */
function extraTuVi(string $khoa): array
{
    return json_decode((string) theTuVi($khoa)->extra, true) ?? [];
}

it('chạy thử: báo số sẽ tạo, sẽ sửa, không ghi gì', function () {
    $truoc = DB::table('cards')->orderBy('id')->get(['id', 'version', 'extra', 'search_text'])->all();
    $dem = fn () => [DB::table('card_examples')->count(), DB::table('card_translations')->count(), DB::table('content_sources')->count()];
    $so = $dem();
    $bc = nhapTuVi('tu-vi', []);

    expect($bc['loi'])->toBe([])->and($bc['canh_bao'])->toBe([])->and($bc['da_ghi'])->toBeFalse()->and($bc['ghi'])->toBe([])
        ->and($bc['so'])->toMatchArray(['dong' => 4, 'cau' => 3, 'meo' => 2, 'the_khop' => 4, 'nghia_vi sẽ tạo' => 4, 'nghia_vi sẽ sửa' => 0,
            'vi_du_vi sẽ tạo' => 2, 'vi_du_vi sẽ sửa' => 1, 'meo_giong sẽ tạo' => 2, 'meo_giong sẽ sửa' => 0])
        ->and(DB::table('cards')->orderBy('id')->get(['id', 'version', 'extra', 'search_text'])->all())->toEqual($truoc)
        ->and($dem())->toBe($so)->and(nghiaTuVi('lw-v-00003-1'))->toBeNull();
});

it('ghi: nghĩa Việt, câu mới, câu có sẵn nhận bản dịch, mẹo; nghĩa Anh và khoá extra khác còn nguyên; chữ để tìm có tiếng Việt', function () {
    $truoc = theTuVi('lw-v-00003-1');
    $bc = nhapTuVi();
    $nguon = DB::table('content_sources')->where('code', 'lernbuch-tu-vi')->first();

    expect($bc['da_ghi'])->toBeTrue()->and($bc['ghi'])->toBe([
        'nghia_vi' => ['tao' => 4, 'sua' => 0, 'giu' => 0], 'vi_du_vi' => ['tao' => 2, 'sua' => 1, 'giu' => 0], 'meo_giong' => ['tao' => 2, 'sua' => 0, 'giu' => 0],
    ])->and($nguon->commercial_use)->toBe('allowed')->and($nguon->license)->toBe('tự soạn');

    // der Name: hai câu có bản dịch Anh giữ chỗ, câu tiếng Việt đứng sau; mẹo ngoại lệ nằm cạnh IPA, cụm từ
    $name = theTuVi('lw-v-00003-1');
    $nghia = nghiaTuVi('lw-v-00003-1');
    expect([$nghia->meaning, (int) $nghia->is_verified, (int) $nghia->source_id, $nghia->updated_by])->toBe(['tên', 0, (int) $nguon->id, null])
        ->and(DB::table('card_translations')->where('card_id', $name->id)->where('lang', 'en')->exists())->toBeTrue()
        ->and(cauTuVi('lw-v-00003-1'))->toEqual([
            ['Mein Name ist Tom.', ['en' => 'My name is Tom.']], ['Wie ist dein Name?', ['en' => 'What is your name?']],
            ['Wie ist Ihr Name?', ['vi' => 'Tên anh/chị là gì?']],
        ])
        ->and(extraTuVi('lw-v-00003-1'))->toEqual([...json_decode($truoc->extra, true), 'gender_tip' => ['kind' => 'exception', 'ending' => '-e', 'usual' => 'die']])
        ->and((int) $name->version)->toBe((int) $truoc->version + 1)->and($name->note)->toBe($truoc->note)->and($name->status)->toBe($truoc->status)
        ->and($name->search_text)->toContain('tên')->toContain('ten')->toContain('die namen');

    // sprechen: câu có sẵn nhận thêm bản dịch, không thêm câu trùng; động từ không có mẹo
    expect(cauTuVi('lw-v-00004-1')[0])->toEqual(['Sprechen Sie Deutsch?', ['en' => 'Do you speak German?', 'vi' => 'Anh/chị nói tiếng Đức không?']])
        ->and(cauTuVi('lw-v-00004-1'))->toHaveCount(2)->and(extraTuVi('lw-v-00004-1'))->not->toHaveKey('gender_tip')
        // die Tafel: chỉ có nghĩa; die Heizung: thẻ thêm (lw-x-…), extra trước đó trống
        ->and(nghiaTuVi('lw-v-00006-1')->meaning)->toBe('bảng')->and(cauTuVi('lw-v-00006-1'))->toHaveCount(1)
        ->and(extraTuVi('lw-x-00001-1')['gender_tip'])->toEqual(['kind' => 'ending', 'ending' => '-ung'])
        ->and(array_column(cauTuVi('lw-x-00001-1'), 0))->toBe(['Die Heizung ist kaputt.', 'Die Heizung ist an.']);

    expect(json_decode(dongNhatKy('noi_dung.nhap_lernweb')['changes'], true)['after']['goi'])->toBe('tu-vi');
});

it('chạy lại: 0 tạo, 0 sửa, version giữ nguyên; tu-vung chạy lại cũng 0 sửa', function () {
    nhapTuVi();
    $version = DB::table('cards')->pluck('version', 'id')->all();
    $bc = nhapTuVi();

    expect($bc['ghi'])->toBe([
        'nghia_vi' => ['tao' => 0, 'sua' => 0, 'giu' => 4], 'vi_du_vi' => ['tao' => 0, 'sua' => 0, 'giu' => 3], 'meo_giong' => ['tao' => 0, 'sua' => 0, 'giu' => 2],
    ])->and($bc['so'])->not->toHaveKey('nguoi_sua_nghia_vi')
        ->and(nhapTuVi('tu-vung')['ghi']['the'])->toBe(['tao' => 0, 'sua' => 0, 'giu' => 14])
        ->and(DB::table('cards')->pluck('version', 'id')->all())->toBe($version);
});

it('file đổi: sửa nghĩa, câu, mẹo của gói; bỏ mẹo khỏi file thì gỡ khỏi thẻ', function () {
    nhapTuVi();
    datDongTuVi([
        ['k' => 'lw-v-00003-1', 'de' => 'der Name', 'vi' => 'tên, họ tên', 'vd' => ['de' => 'Der Name steht hier.', 'vi' => 'Tên ghi ở đây.']],
        ['k' => 'lw-x-00001-1', 'de' => 'die Heizung', 'vi' => 'hệ thống sưởi', 'vd' => ['de' => 'Die Heizung ist kaputt.', 'vi' => 'Lò sưởi bị hỏng.'], 'meo' => ['kind' => 'ending', 'ending' => '-ung', 'often' => true]],
    ]);
    $bc = nhapTuVi();

    expect($bc['ghi'])->toBe([
        'nghia_vi' => ['tao' => 0, 'sua' => 1, 'giu' => 1], 'vi_du_vi' => ['tao' => 0, 'sua' => 2, 'giu' => 0], 'meo_giong' => ['tao' => 0, 'sua' => 2, 'giu' => 0],
    ])->and(nghiaTuVi('lw-v-00003-1')->meaning)->toBe('tên, họ tên')
        ->and(cauTuVi('lw-v-00003-1')[2])->toEqual(['Der Name steht hier.', ['vi' => 'Tên ghi ở đây.']])
        ->and(extraTuVi('lw-v-00003-1'))->not->toHaveKey('gender_tip')->toHaveKey('ipa')
        // câu mới của file trùng câu có sẵn: câu riêng của gói bỏ đi, bản dịch vào câu có sẵn
        ->and(cauTuVi('lw-x-00001-1'))->toEqual([['Die Heizung ist kaputt.', ['vi' => 'Lò sưởi bị hỏng.']]])
        ->and(extraTuVi('lw-x-00001-1')['gender_tip'])->toEqual(['kind' => 'ending', 'ending' => '-ung', 'often' => true])
        ->and(theTuVi('lw-v-00003-1')->search_text)->toContain('họ tên');
});

it('tu-vung ghi lại một thẻ đã đổi: nghĩa Việt, câu của gói tu-vi, bản dịch của câu có sẵn, mẹo và chữ để tìm còn nguyên', function () {
    nhapTuVi();
    $truoc = fn (string $k) => [cauTuVi($k), nghiaTuVi($k)->meaning, extraTuVi($k), theTuVi($k)->search_text];
    $name = $truoc('lw-v-00003-1');
    $sprechen = $truoc('lw-v-00004-1');
    // Dạng từ trong database khác dữ liệu gốc: gói tu-vung ghi lại cả thẻ
    DB::table('cards')->whereIn('card_key', ['lw-v-00003-1', 'lw-v-00004-1'])->update(['forms' => 'sai']);

    expect(nhapTuVi('tu-vung')['ghi']['the'])->toBe(['tao' => 0, 'sua' => 2, 'giu' => 12])
        ->and($truoc('lw-v-00003-1'))->toEqual($name)->and($truoc('lw-v-00004-1'))->toEqual($sprechen)
        ->and(nhapTuVi()['ghi'])->toBe([
            'nghia_vi' => ['tao' => 0, 'sua' => 0, 'giu' => 4], 'vi_du_vi' => ['tao' => 0, 'sua' => 0, 'giu' => 3], 'meo_giong' => ['tao' => 0, 'sua' => 0, 'giu' => 2],
        ]);
});

it('người quản trị đã sửa ở trang Thẻ: nghĩa và câu ví dụ giữ nguyên, câu đã xoá không thêm lại; chỉ đếm', function () {
    nhapTuVi();
    $this->actingAs(nhanVien('content_editor'));
    $hoanTac = Repeater::fake();
    $sua = fn (string $khoa, array $o) => Livewire::test(EditThe::class, ['record' => theTuVi($khoa)->id])->fillForm($o)->call('save')->assertHasNoFormErrors();
    $sua('lw-v-00003-1', ['nghia_vi' => 'tên gọi', 'cau_vi_du' => [['sentence' => 'Mein Name ist Tom.', 'vi' => 'Tôi tên là Tom.', 'en' => 'My name is Tom.']]]);
    $sua('lw-x-00001-1', ['cau_vi_du' => [['sentence' => 'Die Heizung ist an.', 'vi' => 'Máy sưởi đang chạy.', 'en' => '']]]);
    $hoanTac();
    $bc = nhapTuVi();

    expect($bc['ghi']['nghia_vi'])->toBe(['tao' => 0, 'sua' => 0, 'giu' => 4])->and($bc['ghi']['vi_du_vi'])->toBe(['tao' => 0, 'sua' => 0, 'giu' => 3])
        ->and($bc['so']['nguoi_sua_nghia_vi'])->toBe(1)->and($bc['so']['nguoi_sua_vi_du_vi'])->toBe(2)
        ->and(nghiaTuVi('lw-v-00003-1')->meaning)->toBe('tên gọi')
        ->and(cauTuVi('lw-v-00003-1'))->toEqual([['Mein Name ist Tom.', ['en' => 'My name is Tom.', 'vi' => 'Tôi tên là Tom.']]])
        ->and(cauTuVi('lw-x-00001-1'))->toEqual([['Die Heizung ist an.', ['vi' => 'Máy sưởi đang chạy.']]])
        // Mẹo không sửa được ở trang quản trị và vẫn còn sau khi lưu
        ->and(extraTuVi('lw-v-00003-1')['gender_tip']['kind'])->toBe('exception');
});

it('nghĩa Việt đã duyệt hay của nguồn khác thì giữ; lời giải thích của dòng nghĩa không mất khi gói sửa nghĩa', function () {
    nhapTuVi();
    $dat = fn (string $khoa, array $cot) => DB::table('card_translations')->where('card_id', theTuVi($khoa)->id)->where('lang', 'vi')->update($cot);
    $dat('lw-v-00003-1', ['meaning' => 'tên (đã duyệt)', 'is_verified' => 1]);
    $dat('lw-v-00004-1', ['meaning' => 'nói (nguồn khác)', 'source_id' => null]);
    $dat('lw-v-00006-1', ['meaning' => 'cũ', 'note' => 'Bảng viết phấn.']);
    $bc = nhapTuVi();

    expect($bc['ghi']['nghia_vi'])->toBe(['tao' => 0, 'sua' => 1, 'giu' => 3])->and($bc['so']['nguoi_sua_nghia_vi'])->toBe(2)
        ->and(nghiaTuVi('lw-v-00003-1')->meaning)->toBe('tên (đã duyệt)')->and(nghiaTuVi('lw-v-00004-1')->meaning)->toBe('nói (nguồn khác)')
        ->and(nghiaTuVi('lw-v-00006-1')->meaning)->toBe('bảng')->and(nghiaTuVi('lw-v-00006-1')->note)->toBe('Bảng viết phấn.');
});

it('thẻ trong file chưa có, hay mặt trước khác file: bỏ qua và cảnh báo, các thẻ khác vẫn ghi', function () {
    datDongTuVi([
        ['k' => 'lw-v-00003-1', 'de' => 'der Name', 'vi' => 'tên'],
        ['k' => 'lw-v-00006-1', 'de' => 'die Wandtafel', 'vi' => 'bảng treo tường'],
        ['k' => 'lw-v-09999-1', 'de' => 'der Elefant', 'vi' => 'con voi'],
    ]);
    $bc = nhapTuVi();

    expect($bc['so']['the_khop'])->toBe(1)->and($bc['ghi']['nghia_vi'])->toBe(['tao' => 1, 'sua' => 0, 'giu' => 0])
        ->and(implode("\n", $bc['canh_bao']))->toContain('1 thẻ trong file chưa có trong database, bỏ qua: lw-v-09999-1')
        ->toContain('1 thẻ có mặt trước khác file (thẻ / file), bỏ qua: lw-v-00006-1 (die Tafel / die Wandtafel)')
        ->and(nghiaTuVi('lw-v-00006-1'))->toBeNull();
});

it('file hỏng thì mã 1, không ghi gì; chưa có thẻ nào của file, nguồn khác, thiếu thư mục thì mã 2', function () {
    datDongTuVi([['k' => 'lw-v-00003-1', 'de' => 'der Name', 'vi' => 'tên'], ['k' => 'lw-v-00004-1', 'de' => 'sprechen', 'vi' => '']]);
    $bc = nhapTuVi('tu-vi', ['--ghi' => true], 1);
    expect(implode("\n", $bc['loi']))->toContain('tu-mau.jsonl dòng 2 (lw-v-00004-1): vi trống')->and(nghiaTuVi('lw-v-00003-1'))->toBeNull();

    $goi = ['goi' => 'tu-vi', 'nguon' => base_path(GOC_TU_VI), '--ghi' => true];
    datDongTuVi([['k' => 'lw-v-09999-1', 'de' => 'der Elefant', 'vi' => 'con voi']]);
    $this->artisan('app:nhap-lernweb', $goi)->expectsOutputToContain('chạy gói tu-vung trước')->assertExitCode(2);
    $this->artisan('app:nhap-lernweb', [...$goi, '--nguon-ma' => 'lernweb'])->expectsOutputToContain('chỉ dùng nguồn lernbuch-tu-vi')->assertExitCode(2);
    config(['lernweb.vi' => sys_get_temp_dir().'/khong-co-'.uniqid()]);
    $this->artisan('app:nhap-lernweb', $goi)->expectsOutputToContain('Không thấy file tu-*.jsonl')->assertExitCode(2);
});

it('--ban-nhap và nguồn bị cấm dùng: không ghi, báo lý do', function () {
    $bc = nhapTuVi('tu-vi', ['--ghi' => true, '--ban-nhap' => true]);
    expect($bc['da_ghi'])->toBeFalse()->and(implode("\n", $bc['canh_bao']))->toContain('--ban-nhap thì không ghi')->and(nghiaTuVi('lw-v-00003-1'))->toBeNull();

    DB::table('content_sources')->insert(['code' => GoiTuVi::NGUON, 'name' => 'x', 'commercial_use' => 'forbidden', 'created_at' => time()]);
    $bc = nhapTuVi();
    expect($bc['da_ghi'])->toBeFalse()->and(implode("\n", $bc['canh_bao']))->toContain('có quyền dùng "forbidden": không ghi')->and(nghiaTuVi('lw-v-00003-1'))->toBeNull();
});

it('API: thẻ, danh sách chủ đề có nghĩa Việt và mẹo; câu có bản dịch tiếng giao diện đứng trước; tìm bằng tiếng Việt không dấu', function () {
    nhapTuVi();
    $id = theTuVi('lw-v-00003-1')->id;
    $lay = function (string $tieng) use ($id) {
        $this->actingAs(User::factory()->create(['ui_locale' => $tieng]));

        return $this->getJson("/api/v1/the/{$id}")->assertOk()->json('data');
    };
    $vi = $lay('vi');

    expect($vi['meanings']['vi'])->toBe('tên')->and($vi['gender_tip'])->toEqual(['kind' => 'exception', 'ending' => '-e', 'usual' => 'die'])
        ->and(array_column($vi['examples'], 'sentence'))->toBe(['Wie ist Ihr Name?', 'Mein Name ist Tom.', 'Wie ist dein Name?'])
        ->and(array_column($lay('en')['examples'], 'sentence'))->toBe(['Mein Name ist Tom.', 'Wie ist dein Name?', 'Wie ist Ihr Name?']);

    expect($this->getJson('/api/v1/the/'.theTuVi('lw-v-00006-1')->id)->assertOk()->json('data'))->not->toHaveKey('gender_tip')
        ->and(array_column($this->getJson('/api/v1/tra-tu?q='.rawurlencode('he thong suoi'))->assertOk()->json('data'), 'front'))->toContain('die Heizung');
});
