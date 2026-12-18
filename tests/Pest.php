<?php

use App\Models\ContentImport;
use App\Models\Coupon;
use App\Models\DailyPhoto;
use App\Models\DailyPhotoWord;
use App\Models\Order;
use App\Models\User;
use App\Support\Ai\BoNoi\BoNoiGia;
use App\Support\Ai\CaiDatAi;
use App\Support\Ai\DanhSachThu;
use App\Support\Ai\DongYAi;
use App\Support\CongKhai\CongKhai;
use App\Support\Doc\BaiDoc;
use App\Support\Nghe\BaiNghe;
use App\Support\NhapNoiDung\LuotNhap;
use App\Support\PhatAm\BoChamGia;
use App\Support\Viet\DeViet;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

pest()->extend(TestCase::class)->use(RefreshDatabase::class)->in('Feature');

// Dùng chung cho các test học (HocApiTest, CheDoHocTest): giờ theo múi giờ của người học, một lượt chấm như app gửi.

const MUI_GIO_HOC = 'Asia/Ho_Chi_Minh';

function lucHoc(string $gio): CarbonImmutable
{
    return CarbonImmutable::parse($gio, MUI_GIO_HOC);
}

function gioHoc(?int $luc): ?string
{
    return $luc === null ? null : CarbonImmutable::createFromTimestamp($luc, MUI_GIO_HOC)->format('Y-m-d H:i:s');
}

/** @return array<string, mixed> một lượt chấm như app gửi */
function luot(int $the, int $cham, CarbonImmutable $luc, ?int $phien = null, ?int $thoiGian = 3000, string $cheDo = 'flashcard', ?string $uid = null): array
{
    return [
        'uid' => $uid ?? (string) Str::ulid(),
        'card_id' => $the,
        'session_id' => $phien,
        'mode' => $cheDo,
        'rating' => $cham,
        'reviewed_at_ms' => (int) $luc->getTimestampMs(),
        'duration_ms' => $thoiGian,
    ];
}

// Dùng chung cho các test trang quản trị (QuanTriTest, QuanTriNguoiHocTest, QuanTriNoiDungTest).

/** Nhân viên đang làm, có một vai trò (cần seed trước: vai trò và quyền nằm trong seed.sql). */
function nhanVien(string $vaiTro, array $doi = []): User
{
    $user = User::factory()->create($doi);
    $user->forceFill(['is_staff' => true])->save();
    $user->assignRole($vaiTro);

    return $user;
}

/** @return array<string, mixed> dòng nhật ký thao tác mới nhất của một việc */
function dongNhatKy(string $viec): array
{
    $dong = DB::table('audit_logs')->where('action', $viec)->latest('id')->first();
    expect($dong)->not->toBeNull("không có nhật ký {$viec}");

    return (array) $dong;
}

// Dùng chung cho các test AI (tests/Feature/Ai*Test.php): AI giả (AI_DRIVER=fake trong phpunit.xml), nội dung mẫu.

/**
 * Bật AI với các ô cài đặt cho trước. Mặc định giai đoạn thử; trần lượt mỗi phút, mỗi ngày đặt cao để không vướng
 * (test trần hệ thống tự đặt lại).
 *
 * @param  array<string, mixed>  $doi
 */
function batAi(array $doi = []): void
{
    CaiDatAi::luu($doi + ['enabled' => true, 'rpm_cap' => 10000, 'rpd_cap' => 1000000], null);
}

/**
 * Người học dùng được AI: đủ tuổi (sinh 1/1/1990), trong danh sách thử, đã đồng ý.
 *
 * @param  array<string, mixed>  $doi
 */
function nguoiHocAi(array $doi = [], bool $thu = true, bool $dongY = true): User
{
    $user = User::factory()->create($doi + ['birth_date' => gmmktime(0, 0, 0, 1, 1, 1990)]);

    if ($thu) {
        DanhSachThu::dat($user, true);
    }

    if ($dongY) {
        DongYAi::ghi($user, true);
    }

    return $user;
}

function aiGia(): BoNoiGia
{
    return app(BoNoiGia::class);
}

/** Mã thẻ mẫu của NoiDungThuSeeder theo mặt trước. */
function theMau(string $front): int
{
    return (int) DB::table('cards')->where('front', $front)->value('id');
}

/** Gọi Giải thích từ cho một thẻ bằng tài khoản đang đăng nhập. */
function giaiThich(int $the): TestResponse
{
    return test()->postJson('/api/v1/ai/giai-thich-tu', ['card_id' => $the]);
}

/**
 * Thêm các dòng nhật ký AI giả lập (vd lượt đã dùng hôm nay).
 *
 * @param  array<string, mixed>  $doi
 */
function dongAi(?User $user, int $soDong, array $doi = []): void
{
    for ($i = 0; $i < $soDong; $i++) {
        DB::table('ai_requests')->insert($doi + [
            'user_id' => $user?->id, 'kind' => 'word', 'provider' => 'fake', 'status' => 'ok', 'cache_hit' => 0,
            'cost_micro_usd' => 0, 'created_at' => now()->getTimestamp(),
        ]);
    }
}

/** Tên mười đường gọi AI (dùng làm dataset); chi tiết từng đường ở duongAi(). */
const DUONG_AI = ['giai-thich-tu', 'dich', 'sua-ngu-phap', 'tra-tu', 'ngu-phap-giai-thich', 'ngu-phap-hoi', 'kiem-dap-an', 'viet-cau', 'tro-chuyen', 'bai-hoc'];

/**
 * Một đường gọi AI kèm thân hợp lệ, ô chữ người học gõ và giới hạn (null nếu đường không có ô chữ), loại prompt.
 * Cần seed nội dung mẫu: (new NoiDungThuSeeder)->tao()->taoLuyenTap(). Trò chuyện: tạo sẵn một cuộc của $user.
 *
 * @return array{url: string, than: array<string, mixed>, o: string|null, toiDa: int|null, loai: string}
 */
function duongAi(string $ten, User $user): array
{
    $brot = (int) DB::table('cards')->where('front', 'das Brot')->value('id');

    return match ($ten) {
        'giai-thich-tu' => ['url' => '/api/v1/ai/giai-thich-tu', 'than' => ['card_id' => $brot], 'o' => null, 'toiDa' => null, 'loai' => 'word'],
        'dich' => ['url' => '/api/v1/ai/dich', 'than' => ['text' => 'Tôi muốn uống cà phê.', 'target' => 'de'], 'o' => 'text', 'toiDa' => 500, 'loai' => 'translate'],
        'sua-ngu-phap' => ['url' => '/api/v1/ai/sua-ngu-phap', 'than' => ['text' => 'Ich bin gestern gegangt.'], 'o' => 'text', 'toiDa' => 800, 'loai' => 'grammar'],
        'tra-tu' => ['url' => '/api/v1/ai/tra-tu', 'than' => ['text' => 'Fernweh'], 'o' => 'text', 'toiDa' => 60, 'loai' => 'lookup'],
        'ngu-phap-giai-thich' => ['url' => '/api/v1/ai/ngu-phap/giai-thich', 'than' => ['slug' => 'g-A1-22', 'section' => 0], 'o' => null, 'toiDa' => null, 'loai' => 'doc'],
        'ngu-phap-hoi' => ['url' => '/api/v1/ai/ngu-phap/hoi', 'than' => ['slug' => 'g-A1-22', 'question' => 'Vì sao là das Brot?'], 'o' => 'question', 'toiDa' => 300, 'loai' => 'ask'],
        'kiem-dap-an' => ['url' => '/api/v1/ai/kiem-dap-an', 'than' => ['card_id' => $brot, 'text' => 'die Semmel'], 'o' => 'text', 'toiDa' => 200, 'loai' => 'answer'],
        'viet-cau' => ['url' => '/api/v1/ai/viet-cau', 'than' => ['card_id' => $brot, 'text' => 'Ich esse Brot.'], 'o' => 'text', 'toiDa' => 200, 'loai' => 'sentence'],
        'tro-chuyen' => ['url' => '/api/v1/ai/tro-chuyen/'.cuocTroChuyen($user).'/tin', 'than' => ['text' => 'Ich möchte ein Wasser.'], 'o' => 'text', 'toiDa' => 300, 'loai' => 'chat'],
        'bai-hoc' => ['url' => '/api/v1/ai/bai-hoc', 'than' => ['topic' => 'Ăn uống', 'level' => 'A1', 'words' => ['das Brot']], 'o' => 'topic', 'toiDa' => 60, 'loai' => 'lesson'],
    };
}

/** Tạo một cuộc trò chuyện (thẳng vào database, không qua cổng AI); trả mã công khai. */
function cuocTroChuyen(User $user, string $tinhHuong = 'restaurant'): string
{
    $ma = (string) Str::ulid();
    DB::table('ai_conversations')->insert(['public_id' => $ma, 'user_id' => $user->id, 'scenario' => $tinhHuong, 'level' => 'A1', 'message_count' => 0, 'created_at' => now()->getTimestamp()]);

    return $ma;
}

// Dùng chung cho các test chấm phát âm (tests/Feature/PhatAm*Test.php): bộ chấm giả (PRON_DRIVER=fake trong phpunit.xml).

function chamGia(): BoChamGia
{
    return app(BoChamGia::class);
}

/**
 * File WAV dựng tay: sóng vuông biên độ $bienDo (0 là im lặng). Các tham số khác dùng để tạo file sai định dạng.
 * $truocData: chèn một khối LIST giữa fmt và data (như file của một số trình ghi âm).
 */
function wavMau(float $giay = 2.0, int $bienDo = 8000, int $tanSo = 16000, int $kenh = 1, int $bit = 16, int $ma = 1, bool $truocData = false): string
{
    $soMau = (int) round($giay * $tanSo) * $kenh;
    $data = '';

    for ($i = 0; $i < $soMau; $i++) {
        $v = intdiv($i, 20) % 2 === 0 ? $bienDo : -$bienDo;
        $data .= $bit === 8 ? chr(128 + intdiv($v, 256)) : pack('v', $v & 0xFFFF);
    }

    $byteMoiMau = intdiv($bit, 8);
    $fmt = pack('vvVVvv', $ma, $kenh, $tanSo, $tanSo * $kenh * $byteMoiMau, $kenh * $byteMoiMau, $bit);
    $khoi = 'fmt '.pack('V', strlen($fmt)).$fmt;

    if ($truocData) {
        $khoi .= 'LIST'.pack('V', 5).'INFOx'."\0";
    }

    $khoi .= 'data'.pack('V', strlen($data)).$data;

    return 'RIFF'.pack('V', 4 + strlen($khoi)).'WAVE'.$khoi;
}

function wav64(float $giay = 2.0, int $bienDo = 8000): string
{
    return base64_encode(wavMau($giay, $bienDo));
}

/** Mã câu ví dụ đầu tiên của thẻ mẫu. */
function viDuMau(string $front): int
{
    return (int) DB::table('card_examples')->where('card_id', theMau($front))->orderBy('sort')->value('id');
}

/**
 * File nhập mẫu A1 Essen (import/vi-du-a1-essen.lernbuch.json), dạng đối tượng để giữ được {} khác []; $sua đổi vài chỗ.
 * $mau = 'en': file mẫu tiếng Anh (import/vi-du-a1-essen-en.lernbuch.json, Đức–Anh đợt 1b).
 */
function fileMauNhap(?Closure $sua = null, string $mau = 'vi'): stdClass
{
    $tep = $mau === 'en' ? 'import/vi-du-a1-essen-en.lernbuch.json' : 'import/vi-du-a1-essen.lernbuch.json';
    $d = json_decode((string) file_get_contents(base_path($tep)), false);

    if ($sua !== null) {
        $sua($d);
    }

    return $d;
}

/** Tải file mẫu (đã sửa bằng $sua) lên như một nhân viên duyệt nội dung (có đủ content.edit, review, publish). */
function luotMau(?Closure $sua = null, ?User $nguoi = null, string $mau = 'vi'): ContentImport
{
    $nguoi ??= nhanVien('content_reviewer');
    test()->actingAs($nguoi, 'web');

    return LuotNhap::taiLen($nguoi, $mau === 'en' ? 'vi-du-a1-essen-en.lernbuch.json' : 'vi-du-a1-essen.lernbuch.json',
        (string) json_encode(fileMauNhap($sua, $mau), JSON_UNESCAPED_UNICODE));
}

/** Duyệt, nhập (hàng đợi sync trong test), và xuất bản nếu $xuatBan. */
function nhapLuot(ContentImport $luot, User $nguoi, bool $xuatBan = true): ContentImport
{
    // Cổng duyệt (G3 tuần 8): đủ ba mục; nguồn chưa rõ quyền (file Lernbuch cũ) thì xác nhận chỉ lấy dữ kiện
    LuotNhap::duyet($luot, $nguoi, [...LuotNhap::KIEM_DU, 'chi_du_kien' => true]);
    LuotNhap::nhap($luot->refresh(), $nguoi);
    expect($luot->refresh()->status)->not->toBe('failed', 'bước nhập hỏng: '.json_encode($luot->errors, JSON_UNESCAPED_UNICODE));

    if ($xuatBan) {
        LuotNhap::xuatBan($luot, $nguoi);
        expect($luot->refresh()->status)->not->toBe('failed', 'bước xuất bản hỏng: '.json_encode($luot->errors, JSON_UNESCAPED_UNICODE));
    }

    return $luot;
}

/** Các bảng nội dung mà lượt nhập có thể đụng tới (đếm trước và sau). */
const BANG_NOI_DUNG = ['topics', 'cards', 'card_translations', 'card_examples', 'word_forms', 'grammar_chapters', 'grammar_lessons',
    'exercise_sets', 'exercises', 'verbs', 'content_sources', 'content_imports', 'content_import_items'];

/** @return array<string, int> */
function demBangNoiDung(): array
{
    return array_combine(BANG_NOI_DUNG, array_map(fn ($b) => DB::table($b)->count(), BANG_NOI_DUNG));
}

// Đo thời gian cho các bài hiệu năng (nhóm hieu-nang: HieuNangHocTest, HieuNangAiTest).

/**
 * Gọi 3 lần chạy nóng (nạp route, cấu hình, bộ đệm của database) rồi đo $lan lần.
 *
 * @param  callable(int): mixed  $goi  nhận số thứ tự lần gọi (lần chạy nóng là số âm)
 * @return array{p50: float, p95: float, max: float} mili giây
 */
function doThoiGian(callable $goi, int $lan = 20): array
{
    for ($i = -3; $i < 0; $i++) {
        $goi($i);
    }

    $ms = [];
    for ($i = 0; $i < $lan; $i++) {
        $bat = hrtime(true);
        $goi($i);
        $ms[] = (hrtime(true) - $bat) / 1e6;
    }
    sort($ms);

    return ['p50' => round($ms[intdiv($lan, 2)], 1), 'p95' => round($ms[(int) ceil($lan * 0.95) - 1], 1), 'max' => round($ms[$lan - 1], 1)];
}

/**
 * G3 tuần 8 (tải dữ liệu, xoá tài khoản): mỗi bảng có dữ liệu riêng của người học một dòng ($nhan khác nhau cho hai người).
 * Thẻ dùng id 900001 trở đi (không cần có thẻ thật: bảng không có khoá ngoại).
 */
function dienDuLieuHoc(User $u, string $nhan = 'a'): void
{
    $bay = now()->getTimestamp();
    $the = 900000 + $u->id;

    DB::table('user_settings')->insert(['user_id' => $u->id, 'daily_goal' => 30, 'updated_at' => $bay]);
    DB::table('card_progress')->insert(['user_id' => $u->id, 'card_id' => $the, 'box' => 2, 'due_at' => $bay + 86400, 'reps' => 1, 'lapses' => 0, 'first_seen_at' => $bay]);
    DB::table('review_logs')->insert(['user_id' => $u->id, 'card_id' => $the, 'mode' => 'flashcard', 'rating' => 2, 'box_before' => 1, 'box_after' => 2, 'reviewed_at' => $bay]);
    DB::table('user_daily_stats')->insert(['user_id' => $u->id, 'day_start' => $bay - ($bay % 86400), 'reviews' => 1]);
    DB::table('user_card_notes')->insert(['user_id' => $u->id, 'card_id' => $the, 'is_starred' => 1, 'note' => 'ghi chú '.$nhan, 'created_at' => $bay]);
    DB::table('search_history')->insert(['user_id' => $u->id, 'term' => 'Hund-'.$nhan, 'created_at' => $bay]);
    DB::table('login_events')->insert(['user_id' => $u->id, 'event' => 'login', 'ip' => inet_pton('203.0.113.7'), 'user_agent' => 'Trình duyệt '.$nhan, 'created_at' => $bay]);
    DB::table('user_devices')->insert(['user_id' => $u->id, 'device_uid' => Str::upper(Str::ulid()), 'name' => 'Máy '.$nhan, 'last_ip' => inet_pton('203.0.113.8'), 'created_at' => $bay]);
    DB::table('push_subscriptions')->insert(['user_id' => $u->id, 'endpoint_hash' => hash('sha256', 'https://fcm.googleapis.com/fcm/send/'.$nhan), 'endpoint' => 'https://fcm.googleapis.com/fcm/send/'.$nhan, 'created_at' => $bay]);
    DB::table('consents')->insert(['user_id' => $u->id, 'kind' => 'terms', 'document_version' => 'cu', 'granted' => 1, 'source' => 'web', 'ip' => inet_pton('203.0.113.9'), 'created_at' => $bay]);
    $cuoc = DB::table('ai_conversations')->insertGetId(['public_id' => Str::upper(Str::ulid()), 'user_id' => $u->id, 'created_at' => $bay]);
    DB::table('ai_messages')->insert(['conversation_id' => $cuoc, 'role' => 'user', 'content' => 'Hallo '.$nhan, 'created_at' => $bay]);
    $ve = DB::table('support_tickets')->insertGetId(['user_id' => $u->id, 'email' => $u->email, 'subject' => 'Hỏi '.$nhan, 'created_at' => $bay]);
    DB::table('support_messages')->insert(['ticket_id' => $ve, 'author_id' => $u->id, 'body' => 'Nội dung '.$nhan, 'created_at' => $bay]);
    $bo = DB::table('decks')->insertGetId(['owner_type' => 'user', 'owner_id' => $u->id, 'lang' => 'de', 'name' => 'Bộ '.$nhan, 'created_at' => $bay]);
    DB::table('deck_cards')->insert(['deck_id' => $bo, 'card_id' => $the, 'added_at' => $bay]);
}

/** G5 tuần 1: tạo một bộ thẻ bằng API cho người đang đăng nhập, trả mã bộ. */
function taoBo($t, string $ten = 'Bánh mì của tôi'): int
{
    return (int) $t->postJson('/api/v1/bo-cua-toi', ['name' => $ten])->assertCreated()->json('data.id');
}

/** Bật, tắt công tắc "mở đủ chức năng" (plans.open_access). */
function datGoiMo(bool $mo): void
{
    DB::table('settings')->where('name', 'plans.open_access')->update(['value' => $mo ? 'true' : 'false']);
}

/** G5 tuần 2: bật, tắt trang công khai (settings he_thong.cong_khai) thẳng trong database. */
function batCongKhai(bool $bat = true): void
{
    DB::table('settings')->upsert([['name' => CongKhai::TEN, 'value' => json_encode($bat), 'is_secret' => 0, 'updated_at' => time()]], ['name'], ['value']);
}

/** G5 tuần 3: lời thoại mẫu ba câu có mốc (dạng mốc và chữ cùng dòng, không gộp). */
const LOI_THOAI_MAU = "0:00 Guten Morgen.\n0:03 Ich hätte gern einen Kaffee.\n0:07 Danke schön.";

/** G5 tuần 3: chèn thẳng một bài nghe của thư viện (đã xuất bản, kiểu YouTube) kèm câu; trả id. */
function taoBaiNghe(array $doi = [], string $loiThoai = LOI_THOAI_MAU): int
{
    $bay = time();
    $id = (int) DB::table('listening_clips')->insertGetId([
        'lang' => 'de', 'kind' => 'youtube', 'video_id' => 'aaaaaaaaaaa', 'title' => 'Im Café', 'level' => 1, 'status' => 'published',
        'created_at' => $bay, 'updated_at' => $bay, 'published_at' => $bay, ...$doi,
    ]);
    BaiNghe::ghiLoiThoai($id, $loiThoai);

    return $id;
}

/** G5 tuần 5: nội dung mẫu cho bài đọc (đủ 200 ký tự). */
const THAN_BAI_DOC = "Heute ist Samstag. Anna geht in den Supermarkt. Sie braucht Brot, Milch und Äpfel.\n\n"
    ."Das Brot ist frisch und kostet zwei Euro. Die Milch findet Anna nicht. Sie fragt eine Verkäuferin.\n\n"
    .'Anna kauft auch sechs Äpfel. An der Kasse bezahlt sie mit Karte. Dann geht sie nach Hause.';

/** Nguồn được phép dùng (allowed, có giấy phép) cho bài đọc thử; tạo nếu chưa có. */
function nguonDuocDung(): int
{
    $id = DB::table('content_sources')->where('code', 'thu-doc')->value('id');

    return $id !== null ? (int) $id : (int) DB::table('content_sources')->insertGetId([
        'code' => 'thu-doc', 'name' => 'Nguồn thử', 'license' => 'CC BY 4.0', 'commercial_use' => 'allowed', 'created_at' => time(),
    ]);
}

/** Bài đọc đã xuất bản, có nguồn allowed (G5 tuần 5). */
function taoBaiDoc(array $doi = [], ?string $than = null): int
{
    $bay = time();
    $chu = $than ?? THAN_BAI_DOC;

    return (int) DB::table('reading_texts')->insertGetId([
        'lang' => 'de', 'kind' => 'story', 'title' => 'Im Supermarkt', 'body' => $chu, 'word_count' => BaiDoc::soTu($chu),
        'level' => 1, 'status' => 'published', 'source_id' => nguonDuocDung(), 'sort' => 0,
        'created_at' => $bay, 'updated_at' => $bay, 'published_at' => $bay, ...$doi,
    ]);
}

/** Câu hỏi đọc hiểu đã xuất bản của một bài (G5 tuần 5). */
function taoCauHoiDoc(int $baiId, array $doi = []): int
{
    return (int) DB::table('reading_questions')->insertGetId([
        'text_id' => $baiId, 'sort' => 0, 'kind' => 'detail', 'question' => 'Was findet Anna nicht?', 'answer' => 'die Milch',
        'distractors' => json_encode(['das Brot', 'die Äpfel']), 'evidence' => 'Die Milch findet Anna nicht.', 'origin' => 'manual',
        'status' => 'published', 'created_at' => time(), ...$doi,
    ]);
}

/** Bài viết mẫu (G5 tuần 6): đủ 10 từ, không có chữ "deshalb" (AI giả cho mỗi tiêu chí thiếu một điểm). */
const BAI_VIET_MAU = "Liebe Lena,\nich habe am Samstag Geburtstag und mache eine Party. Kommst du?\nViele Grüße\nAnna";

/** Đề viết đã xuất bản, nguồn allowed, cấp A1, tiêu chí mặc định (G5 tuần 6). */
function taoDeViet(array $doi = []): int
{
    $bay = time();

    return (int) DB::table('writing_tasks')->insertGetId([
        'lang' => 'de', 'title' => 'E-Mail: Einladung', 'prompt' => 'Schreiben Sie eine E-Mail an Ihre Freundin Lena.',
        'prompt_note' => 'Viết email mời bạn.', 'points' => json_encode(['Warum schreiben Sie?', 'Wann ist die Party?']),
        'min_words' => 30, 'criteria' => json_encode(DeViet::docTieuChi(DeViet::TIEU_CHI_MAC_DINH)[0], JSON_UNESCAPED_UNICODE),
        'level' => 1, 'status' => 'published', 'source_id' => nguonDuocDung(), 'sort' => 0,
        'created_at' => $bay, 'updated_at' => $bay, 'published_at' => $bay, ...$doi,
    ]);
}

/** Đề nói đã xuất bản, nguồn allowed, cấp A1, 30 giây (G5 tuần 7). */
function taoDeNoi(array $doi = []): int
{
    $bay = time();

    return (int) DB::table('speaking_tasks')->insertGetId([
        'lang' => 'de', 'title' => 'Sich vorstellen', 'prompt' => 'Stellen Sie sich vor.', 'prompt_note' => 'Giới thiệu bản thân.',
        'points' => json_encode(['Wie heißen Sie?', 'Woher kommen Sie?']), 'max_seconds' => 30, 'level' => 1, 'status' => 'published',
        'source_id' => nguonDuocDung(), 'sort' => 0, 'created_at' => $bay, 'updated_at' => $bay, 'published_at' => $bay, ...$doi,
    ]);
}

/** Câu hỏi nghe hiểu đã xuất bản của một bài nghe (G5 tuần 8). */
function taoCauHoiNghe(int $clipId, array $doi = []): int
{
    return (int) DB::table('listening_questions')->insertGetId([
        'clip_id' => $clipId, 'sort' => 0, 'kind' => 'detail', 'question' => 'Was möchte die Person?', 'answer' => 'einen Kaffee',
        'distractors' => json_encode(['einen Tee', 'ein Wasser']), 'evidence' => 'Ich hätte gern einen Kaffee.', 'origin' => 'manual',
        'status' => 'published', 'created_at' => time(), ...$doi,
    ]);
}

/**
 * Đề luyện đã xuất bản (G5 tuần 8). $phan là danh sách [skill, content_id, points]; trống thì tự tạo một phần đọc 25 điểm
 * từ một bài đọc có một câu hỏi.
 *
 * @param  list<array{0: string, 1: int, 2?: int}>  $phan
 */
function taoDeLuyen(array $phan = [], array $doi = []): int
{
    $bay = time();

    if ($phan === []) {
        $bai = taoBaiDoc();
        taoCauHoiDoc($bai);
        $phan = [['read', $bai, 25]];
    }

    $id = (int) DB::table('exam_sets')->insertGetId([
        'lang' => 'de', 'title' => 'Übungstest A1', 'level' => 1, 'minutes' => 20, 'pass_percent' => 60, 'status' => 'published',
        'sort' => 0, 'created_at' => $bay, 'updated_at' => $bay, 'published_at' => $bay, ...$doi,
    ]);

    foreach ($phan as $i => $p) {
        DB::table('exam_parts')->insert([
            'set_id' => $id, 'sort' => $i + 1, 'skill' => $p[0], 'content_id' => $p[1], 'points' => $p[2] ?? 25,
            'created_at' => $bay, 'updated_at' => $bay,
        ]);
    }

    return $id;
}

/**
 * Module lộ trình đã xuất bản (G5 tuần 9): cấp 1, nhánh general, mã tự tăng. $muc là danh sách [kind, content_id]; trống thì
 * tự gắn một bài đọc mới.
 *
 * @param  list<array{0: string, 1: int}>  $muc
 */
function taoModule(array $muc = [], array $doi = []): int
{
    $so = DB::table('path_modules')->count() + 1;
    $bay = time();

    if ($muc === []) {
        $muc = [['read', taoBaiDoc(['title' => "Text {$so}"])]];
    }

    $id = (int) DB::table('path_modules')->insertGetId([
        'lang' => 'de', 'code' => sprintf('T-M%03d', $so), 'level' => 1, 'title_en' => "Module {$so}", 'title_vi' => "Module số {$so}",
        'tracks' => json_encode(['general']), 'status' => 'published', 'sort' => $so, 'published_at' => $bay, 'created_at' => $bay, 'updated_at' => $bay,
        ...array_map(fn ($v) => is_array($v) ? json_encode($v) : $v, $doi),
    ]);

    foreach ($muc as $i => [$kind, $noiDung]) {
        DB::table('path_items')->insert(['module_id' => $id, 'sort' => $i + 1, 'kind' => $kind, 'content_id' => $noiDung, 'created_at' => $bay, 'updated_at' => $bay]);
    }

    return $id;
}

/** Số thẻ hệ thống đã xuất bản của một chủ đề (G5 tuần 9). */
function soTheChuDe(int $chuDe): int
{
    return DB::table('cards')->where('topic_id', $chuDe)->whereNull('owner_user_id')->where('status', 'published')->whereNull('deleted_at')->count();
}

/** G4 tuần 1: thêm một gói đang chạy cho người này (nguồn admin); $ngay null là trọn đời. Trả mã dòng subscriptions. */
function capGoi(User $u, string $ma = 'premium_1m', ?int $ngay = 30, array $doi = []): int
{
    $bay = time();

    return (int) DB::table('subscriptions')->insertGetId([
        'user_id' => $u->id, 'plan_id' => (int) DB::table('plans')->where('code', $ma)->value('id'), 'status' => 'active', 'source' => 'admin',
        'starts_at' => $bay - 60, 'ends_at' => $ngay === null ? null : $bay + $ngay * 86400, 'created_at' => $bay, 'updated_at' => $bay, ...$doi,
    ]);
}

/** G4 tuần 1: tắt công tắc "mở đủ chức năng" rồi tạo một người học không có gói (dùng quyền lợi Free). */
function nguoiFree(array $doi = []): User
{
    datGoiMo(false);

    return User::factory()->create($doi);
}

/**
 * G4 tuần 3: bật bán (billing.*) với tài khoản nhận tiền mẫu, giá premium_1m 99.000 đang bán, khoá webhook giả Live và Test.
 *
 * @param  array<string, mixed>  $doi  ô billing.* đè lên (vd ['tester_emails' => ['a@b.c']])
 */
function batBan(string $trangThai = 'on', array $doi = []): void
{
    config(['thanh-toan.sepay.secret' => 'khoa-live', 'thanh-toan.sepay.secret_test' => 'khoa-test']);
    DB::table('plans')->where('code', 'premium_1m')->update(['price' => 99000, 'is_active' => 1, 'is_public' => 1]);
    $o = ['sales' => $trangThai, 'tester_emails' => [], 'bank_bin' => '970422', 'account_number' => '0123456789', 'account_name' => 'LERNBUCH THU',
        'seller_name' => 'Nguyễn Văn Thử', 'seller_address' => '1 Đường Thử, Hà Nội', ...$doi];
    DB::table('settings')->upsert(
        array_map(fn ($k) => ['name' => 'billing.'.$k, 'value' => json_encode($o[$k]), 'is_secret' => 0, 'updated_at' => time()], array_keys($o)),
        ['name'],
        ['value'],
    );
}

/**
 * G4 tuần 3: gửi một webhook SePay đã ký như SePay (thân thô, đầu X-SePay-Signature, X-SePay-Timestamp).
 *
 * @param  array<string, mixed>|string  $than  mảng thì mã hoá JSON; chuỗi thì gửi nguyên văn
 */
function goiSePay(array|string $than, ?string $khoa = 'khoa-live', ?int $luc = null, array $dauThem = []): TestResponse
{
    $tho = is_string($than) ? $than : (string) json_encode($than);
    $luc ??= now()->getTimestamp();
    $dau = ['CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json'];

    if ($khoa !== null) {
        $dau['HTTP_X_SEPAY_TIMESTAMP'] = (string) $luc;
        $dau['HTTP_X_SEPAY_SIGNATURE'] = 'sha256='.hash_hmac('sha256', $luc.'.'.$tho, $khoa);
    }

    return test()->call('POST', '/api/webhook/sepay', [], [], [], [...$dau, ...$dauThem], $tho);
}

/**
 * G4 tuần 3: thân webhook SePay mẫu (tiền vào tài khoản mẫu của batBan).
 *
 * @param  array<string, mixed>  $doi
 * @return array<string, mixed>
 */
function thanSePay(int $id, int $tien, string $noiDung, array $doi = []): array
{
    return [
        'id' => $id, 'gateway' => 'MBBank', 'transactionDate' => '2026-12-09 10:00:00', 'accountNumber' => '0123456789', 'subAccount' => '',
        'code' => null, 'content' => $noiDung, 'transferType' => 'in', 'description' => 'NGUYEN VAN A '.$noiDung, 'transferAmount' => $tien,
        'accumulated' => 0, 'referenceCode' => 'FT'.$id, ...$doi,
    ];
}

/**
 * G4 tuần 4: mã giảm giá mẫu (mặc định THU10, giảm 10%, mọi gói, 100 lượt mỗi người).
 *
 * @param  array<string, mixed>  $doi
 */
function taoMa(array $doi = []): Coupon
{
    $c = new Coupon;
    $c->forceFill(['code' => 'THU10', 'kind' => 'percent', 'value' => 10, 'plan_ids' => null, 'max_redemptions' => null, 'per_user_limit' => 100, 'is_active' => true, ...$doi])->save();

    return $c;
}

/**
 * G4 tuần 4: tạo đơn premium_1m (có thể kèm mã) cho người này rồi trả đủ qua webhook SePay đã ký. Cần batBan() trước.
 *
 * @param  array<string, mixed>  $doi  ['coupon' => 'THU10', 'tien' => 99000]
 */
function donDaTraQuaWebhook(User $u, array $doi = []): Order
{
    $id = test()->actingAs($u)->postJson('/api/v1/don', array_filter(['plan' => 'premium_1m', 'coupon' => $doi['coupon'] ?? null]))->assertSuccessful()->json('data.id');
    $d = Order::query()->where('public_id', $id)->firstOrFail();
    goiSePay(thanSePay(random_int(100000, 999999999), $doi['tien'] ?? $d->total, $d->code, ['transactionDate' => now()->setTimezone('Asia/Ho_Chi_Minh')->format('Y-m-d H:i:s')]))->assertOk();

    return $d->fresh() ?? $d;
}

// Giao diện L, đợt 3: một ảnh mỗi ngày đang bật, có file giả (không ghi file thật), kèm $soTu từ.
function taoAnhNgay(array $doi = [], int $soTu = 1): DailyPhoto
{
    $anh = DailyPhoto::query()->create([
        'title_vi' => 'Ảnh thử '.Str::lower(Str::random(4)), 'title_en' => null, 'alt_vi' => 'Mô tả ảnh thử', 'status' => 'active', ...$doi,
    ]);
    $anh->forceFill(['file' => $doi['file'] ?? 'p'.$anh->id.'-thu', 'has_sizes' => true, 'width' => 1920, 'height' => 1280, 'bytes' => 1000])->save();

    for ($i = 0; $i < $soTu; $i++) {
        DailyPhotoWord::query()->create(['photo_id' => $anh->id, 'sort' => $i, 'front' => "das Wort{$i}", 'meaning_vi' => "từ {$i}", 'x' => 10 + $i, 'y' => 20 + $i]);
    }

    return $anh->refresh();
}
