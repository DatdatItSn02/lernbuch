<?php

namespace Database\Seeders;

use App\Support\Ai\GiaiThichTu;
use App\Support\CongKhai\CongKhai;
use App\Support\DichMay\KhoBanDich;
use App\Support\Doc\BaiDoc;
use App\Support\Nghe\BaiNghe;
use App\Support\NoiDung;
use App\Support\Viet\DeViet;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Nội dung mẫu nhỏ cho test và máy dev khi chưa nhập Lernbuch: 2 nhóm, 2 chủ đề vừa, 4 chủ đề nhỏ (1 đã ẩn),
 * thẻ đủ loại (có cấp, khoảng cấp, chưa xếp cấp, nháp, thẻ riêng của một người). Nghĩa và câu ví dụ đã soát.
 * taoLuyenTap(): thêm ngữ pháp, bài tập 4 dạng (theo cấp, Ôn tập, Số nhiều), động từ, câu Điền câu.
 * Chạy: php artisan db:seed --class=NoiDungThuSeeder. Không chạy trên máy chủ thật, không chạy khi đã có nội dung.
 */
class NoiDungThuSeeder extends Seeder
{
    /** @var array<string, int> mã → id chủ đề */
    public array $chuDe = [];

    /** @var array<string, int> mặt trước → id thẻ */
    public array $the = [];

    /** Số thẻ đã tạo, để đặt card_key (hai thẻ có thể cùng mặt trước). */
    private int $soThe = 0;

    /** @var array<string, int> slug → id bài ngữ pháp */
    public array $bai = [];

    /** @var array<string, int> slug → id bộ bài tập */
    public array $bo = [];

    /** @var array<string, int> mã câu (sig) → id câu bài tập */
    public array $cau = [];

    /** Tài khoản học thử có tiến độ mẫu (tests/e2e/tuan6.spec.ts). */
    public const TAI_KHOAN_TIEN_DO = 21;

    /** 22 số đếm cho chủ đề Số đếm (để có 2 trang). */
    public const SO_DEM = [
        ['null', 'số không', 'zero'], ['eins', 'số một', 'one'], ['zwei', 'số hai', 'two'], ['drei', 'số ba', 'three'],
        ['vier', 'số bốn', 'four'], ['fünf', 'số năm', 'five'], ['sechs', 'số sáu', 'six'], ['sieben', 'số bảy', 'seven'],
        ['acht', 'số tám', 'eight'], ['neun', 'số chín', 'nine'], ['zehn', 'số mười', 'ten'], ['elf', 'số mười một', 'eleven'],
        ['zwölf', 'số mười hai', 'twelve'], ['dreizehn', 'số mười ba', 'thirteen'], ['vierzehn', 'số mười bốn', 'fourteen'],
        ['fünfzehn', 'số mười lăm', 'fifteen'], ['sechzehn', 'số mười sáu', 'sixteen'], ['siebzehn', 'số mười bảy', 'seventeen'],
        ['achtzehn', 'số mười tám', 'eighteen'], ['neunzehn', 'số mười chín', 'nineteen'], ['zwanzig', 'số hai mươi', 'twenty'],
        ['dreißig', 'số ba mươi', 'thirty'],
    ];

    public function run(): void
    {
        if (app()->isProduction()) {
            $this->command?->warn('Bỏ qua: không thêm nội dung mẫu trên máy chủ thật.');

            return;
        }

        if (DB::table('topics')->where('lang', NoiDung::LANG)->exists()) {
            $this->command?->warn('Bỏ qua: database đã có chủ đề (đã nhập Lernbuch hoặc đã có nội dung mẫu).');
        } else {
            $this->tao()->taoLuyenTap()->taoBanDich();
        }

        // G5 tuần 2: máy thử bật trang công khai, bài g-A1-22 hiện đủ (các bài khác chỉ phần mở đầu)
        DB::table('settings')->upsert([['name' => CongKhai::TEN, 'value' => 'true', 'is_secret' => 0, 'updated_at' => time()]], ['name'], ['value']);
        DB::table('grammar_lessons')->where('slug', 'g-A1-22')->update(['is_public' => 1]);

        // G4 tuần 3: máy thử mở bán gói 1 tháng 99.000 đ với tài khoản nhận tiền mẫu (test trình duyệt g4-tuan3.spec.ts)
        DB::table('plans')->where('code', 'premium_1m')->update(['price' => 99000, 'is_active' => 1, 'is_public' => 1]);
        $ban = ['sales' => 'on', 'tester_emails' => [], 'bank_bin' => '970422', 'account_number' => '0123456789', 'account_name' => 'LERNBUCH THU',
            'seller_name' => 'Lernbuch Thử', 'seller_address' => '1 Đường Thử, Hà Nội'];
        DB::table('settings')->upsert(
            array_map(fn ($k) => ['name' => 'billing.'.$k, 'value' => json_encode($ban[$k]), 'is_secret' => 0, 'updated_at' => time()], array_keys($ban)),
            ['name'],
            ['value'],
        );

        // G4 tuần 4: mã THU10 (giảm 10%), một đơn đã trả và một giao dịch chưa khớp của người học thử chung (trang Đơn hàng, Giao dịch)
        self::banHangMau();

        self::tienDoMau();
        self::baiNgheMau();
        self::baiDocMau();
        self::baiDocBonLoai();
        self::giaiThichMau();
        self::giaiThichAiMau();
        self::deVietMau();
        self::deNoiMau();
        self::cauHoiNgheMau();
        self::deLuyenMau();
        self::loTrinhMau();
    }

    /**
     * Module lộ trình mẫu (G5 tuần 9, e2e g5-tuan9.spec.ts): hai module đã xuất bản (A1-M01 đủ bảy loại mục, A1-M04 hai mục),
     * một module nháp và một module không có mục (người học không thấy hai module này). Chạy lại không nhân đôi.
     */
    public static function loTrinhMau(): void
    {
        $id = fn (string $bang, string $cot, string $gt) => DB::table($bang)->where($cot, $gt)->value('id');
        $doc = $id('reading_texts', 'title', 'Im Supermarkt');
        $nghe = DB::table('listening_clips')->whereNull('owner_user_id')->where('title', 'Im Café')->value('id');
        $muc = [
            'A1-M01' => [1, true, ['general', 'daily', 'exam'], 'Personal information and introductions', 'Thông tin cá nhân và giới thiệu', [
                ['grammar', $id('grammar_lessons', 'slug', 'g-A1-22')], ['topic', $id('topics', 'slug', 'banh-mi-tu-vung')], ['read', $doc], ['listen', $nghe],
                ['write', $id('writing_tasks', 'title', 'E-Mail: Einladung zum Geburtstag')], ['speak', $id('speaking_tasks', 'title', 'Sich vorstellen')],
                ['exam', $id('exam_sets', 'title', 'Übungstest A1')],
            ]],
            'A1-M04' => [1, true, ['general'], 'Food, shopping and money', 'Ăn uống, mua sắm và tiền', [
                ['topic', $id('topics', 'slug', 'so-dem-tu-vung')], ['grammar', $id('grammar_lessons', 'slug', 'g-A1-23')],
            ]],
            'A1-M02' => [1, false, ['general'], 'Family, relationships and appearance', 'Gia đình, các mối quan hệ và ngoại hình', [
                ['grammar', $id('grammar_lessons', 'slug', 'g-A1-23')],
            ]],
            'A2-M01' => [2, true, ['general'], 'Travel and transport', 'Du lịch và phương tiện đi lại', []],
        ];
        $bay = time();

        foreach ($muc as $ma => [$cap, $xuatBan, $nhanh, $en, $vi, $ds]) {
            if (DB::table('path_modules')->where('lang', NoiDung::LANG)->where('code', $ma)->exists() || in_array(null, array_column($ds, 1), true)) {
                continue;
            }

            $m = (int) DB::table('path_modules')->insertGetId([
                'lang' => NoiDung::LANG, 'code' => $ma, 'level' => $cap, 'title_en' => $en, 'title_vi' => $vi, 'tracks' => json_encode($nhanh),
                'status' => $xuatBan ? 'published' : 'draft', 'sort' => (int) substr($ma, -2), 'published_at' => $xuatBan ? $bay : null,
                'reviewed_at' => $xuatBan ? $bay : null, 'created_at' => $bay, 'updated_at' => $bay,
            ]);

            foreach ($ds as $i => [$loai, $noiDung]) {
                DB::table('path_items')->insert(['module_id' => $m, 'sort' => $i + 1, 'kind' => $loai, 'content_id' => (int) $noiDung, 'created_at' => $bay, 'updated_at' => $bay]);
            }
        }
    }

    /** Hai câu nghe hiểu đã xuất bản cho bài "Im Café" (G5 tuần 8); chạy lại không nhân đôi. */
    public const CAU_HOI_NGHE_MAU = [
        ['main', 1, 'Was möchte die Person?', 'einen Kaffee', ['einen Tee', 'ein Wasser'], 'Ich hätte gern einen Kaffee.'],
        ['detail', 2, 'Welche Tageszeit ist es?', 'Morgen', ['Abend', 'Nacht'], 'Guten Morgen.'],
    ];

    public static function cauHoiNgheMau(): void
    {
        $bai = DB::table('listening_clips')->whereNull('owner_user_id')->where('title', 'Im Café')->value('id');

        if ($bai === null) {
            return;
        }

        foreach (self::CAU_HOI_NGHE_MAU as [$kieu, $thuTu, $hoi, $dapAn, $sai, $chung]) {
            if (DB::table('listening_questions')->where('clip_id', $bai)->where('question', $hoi)->exists()) {
                continue;
            }

            DB::table('listening_questions')->insert([
                'clip_id' => $bai, 'sort' => $thuTu, 'kind' => $kieu, 'question' => $hoi, 'answer' => $dapAn,
                'distractors' => json_encode($sai, JSON_UNESCAPED_UNICODE), 'evidence' => $chung, 'origin' => 'manual',
                'status' => 'published', 'reviewed_at' => time(), 'created_at' => time(), 'updated_at' => time(),
            ]);
        }
    }

    /** Đề luyện mẫu "Übungstest A1" (G5 tuần 8, e2e g5-tuan8.spec.ts): bốn phần 25 điểm từ nội dung mẫu; chạy lại không nhân đôi. */
    public static function deLuyenMau(): void
    {
        if (DB::table('exam_sets')->where('lang', NoiDung::LANG)->where('title', 'Übungstest A1')->exists()) {
            return;
        }

        $phan = [
            ['read', DB::table('reading_texts')->where('title', 'Im Supermarkt')->value('id')],
            ['listen', DB::table('listening_clips')->whereNull('owner_user_id')->where('title', 'Im Café')->value('id')],
            ['write', DB::table('writing_tasks')->where('title', 'E-Mail: Einladung zum Geburtstag')->value('id')],
            ['speak', DB::table('speaking_tasks')->where('title', 'Sich vorstellen')->value('id')],
        ];

        if (in_array(null, array_column($phan, 1), true)) {
            return;
        }

        $bay = time();
        $de = (int) DB::table('exam_sets')->insertGetId([
            'lang' => NoiDung::LANG, 'title' => 'Übungstest A1', 'intro' => 'Đề mẫu bốn kỹ năng.', 'level' => 1, 'minutes' => 20,
            'pass_percent' => 60, 'status' => 'published', 'sort' => 1, 'created_at' => $bay, 'updated_at' => $bay, 'published_at' => $bay,
        ]);

        foreach ($phan as $i => [$kyNang, $noiDung]) {
            DB::table('exam_parts')->insert([
                'set_id' => $de, 'sort' => $i + 1, 'skill' => $kyNang, 'content_id' => (int) $noiDung, 'points' => 25,
                'created_at' => $bay, 'updated_at' => $bay,
            ]);
        }
    }

    /** Hai bài nghe của thư viện cho G5 tuần 3 (e2e g5-tuan3.spec.ts): file im lặng 3 giây và một bài YouTube; chạy lại không nhân đôi. */
    public const BAI_NGHE_MAU = [
        ['title' => 'Im Café', 'kind' => 'file', 'sort' => 1, 'transcript' => "0:00 Guten Morgen.\n0:01 Ich hätte gern einen Kaffee.\n0:02 Danke schön."],
        ['title' => 'Am Bahnhof', 'kind' => 'youtube', 'sort' => 2, 'transcript' => "0:00 Der Zug kommt um acht Uhr.\n0:04 Wo ist Gleis drei?"],
    ];

    public static function baiNgheMau(): void
    {
        $bay = time();
        $nguon = DB::table('content_sources')->where('code', 'tu-soan')->value('id')
            ?? DB::table('content_sources')->insertGetId([
                'code' => 'tu-soan', 'name' => 'Lernbuch tự soạn', 'license' => 'tự soạn', 'commercial_use' => 'allowed', 'created_at' => $bay, 'updated_at' => $bay,
            ]);

        foreach (self::BAI_NGHE_MAU as $b) {
            if (DB::table('listening_clips')->whereNull('owner_user_id')->where('title', $b['title'])->exists()) {
                continue;
            }

            $file = null;
            if ($b['kind'] === 'file') {
                // WAV im lặng 3 giây: 8 kHz, 8 bit, một kênh (mẫu 0x80 là im lặng)
                $mau = str_repeat("\x80", 3 * 8000);
                $wav = 'RIFF'.pack('V', 36 + strlen($mau)).'WAVEfmt '.pack('VvvVVvv', 16, 1, 1, 8000, 8000, 1, 8).'data'.pack('V', strlen($mau)).$mau;
                $file = 'mau/im-cafe.wav';
                Storage::disk(BaiNghe::O)->put($file, $wav);
            }

            $id = (int) DB::table('listening_clips')->insertGetId([
                'lang' => NoiDung::LANG, 'kind' => $b['kind'], 'title' => $b['title'], 'level' => 1, 'status' => 'published', 'source_id' => $nguon,
                'sort' => $b['sort'], 'video_id' => $b['kind'] === 'youtube' ? 'aaaaaaaaaaa' : null, 'audio_path' => $file,
                'audio_bytes' => $file !== null ? Storage::disk(BaiNghe::O)->size($file) : null,
                'created_at' => $bay, 'updated_at' => $bay, 'published_at' => $bay,
            ]);
            BaiNghe::ghiLoiThoai($id, $b['transcript']);
        }
    }

    /**
     * Hai bài đọc của thư viện cho G5 tuần 5 (e2e g5-tuan5.spec.ts): một truyện A1 có ba câu đã xuất bản và một câu nháp của AI,
     * một tin A2 không có câu hỏi; chạy lại không nhân đôi.
     */
    public const BAI_DOC_MAU = [
        [
            'title' => 'Im Supermarkt', 'kind' => 'story', 'level' => 1, 'sort' => 1, 'source_url' => null,
            'body' => "Heute ist Samstag. Anna geht in den Supermarkt. Sie braucht Brot, Milch und Äpfel.\n\nDas Brot ist frisch und kostet zwei Euro. Die Milch findet Anna nicht. Sie fragt eine Verkäuferin: „Entschuldigung, wo ist die Milch?“ Die Verkäuferin sagt: „Die Milch steht neben dem Käse.“\n\nAnna kauft auch sechs Äpfel. An der Kasse bezahlt sie mit Karte. Dann geht sie nach Hause und frühstückt mit ihrem Bruder.",
            'questions' => [
                ['main', 'Worum geht es im Text?', 'Anna kauft im Supermarkt ein.', ['Anna arbeitet im Supermarkt.', 'Anna kocht mit ihrem Bruder.'], 'Anna geht in den Supermarkt.', 'published', 'manual'],
                ['detail', 'Was findet Anna nicht?', 'die Milch', ['das Brot', 'die Äpfel'], 'Die Milch findet Anna nicht.', 'published', 'manual'],
                ['detail', 'Wie bezahlt Anna?', 'mit Karte', ['bar', 'gar nicht'], 'An der Kasse bezahlt sie mit Karte.', 'published', 'manual'],
                ['detail', 'Wie viele Äpfel kauft Anna?', 'sechs', ['zwei', 'zehn'], null, 'draft', 'ai'],
            ],
        ],
        [
            'title' => 'Neue Fahrradwege in der Stadt', 'kind' => 'news', 'level' => 2, 'sort' => 2, 'source_url' => 'https://example.org/fahrradwege',
            'body' => "Die Stadt baut in diesem Jahr zehn Kilometer neue Fahrradwege. Viele Menschen fahren jeden Tag mit dem Rad zur Arbeit, aber einige Straßen sind gefährlich.\n\nDie neuen Wege sind breit und haben eigene Ampeln. Die Arbeiten beginnen im Frühling und dauern bis zum Herbst. In dieser Zeit sind manche Straßen gesperrt.\n\nDie Bürgermeisterin sagt: „Wir wollen, dass alle sicher ans Ziel kommen.“ Im nächsten Jahr plant die Stadt weitere Wege.",
            'questions' => [],
        ],
    ];

    /** Lời giải thích mẫu (việc từ, nghe, đọc C3, e2e tu-nghe-doc.spec.ts): mặt trước thẻ => lời tiếng Việt. */
    public const GIAI_THICH_MAU = [
        'die Zahl' => 'Danh từ: con số. Khác "zählen" là động từ đếm.',
        'zählen' => 'Động từ: đếm. Khác "zahlen" (không có umlaut) là trả tiền.',
        'zahlen' => 'Động từ: trả tiền. Khác "zählen" (có umlaut) là đếm.',
    ];

    /** Ghi lời giải thích mẫu cho vài thẻ đã có (chỉ khi note đang trống). */
    public static function giaiThichMau(): void
    {
        foreach (self::GIAI_THICH_MAU as $front => $chu) {
            // So đúng từng chữ: collation của MySQL coi "zählen" và "zahlen" là một
            $id = array_search($front, DB::table('cards')->whereNull('owner_user_id')->where('front', $front)->pluck('front', 'id')->all(), true);

            if ($id !== false) {
                DB::table('card_translations')->where('card_id', $id)->where('lang', 'vi')->whereNull('note')->update(['note' => $chu]);
            }
        }
    }

    /** Từ đã có lời giải thích AI lưu sẵn (26/12/2026, dùng ở tests/e2e/ai.spec.ts và trang quản trị Lời giải thích AI). */
    public const TU_CO_GIAI_THICH_AI = 'dreißig';

    /** Một lời giải thích AI đã lưu trước 01/01/2027 (còn câu ví dụ, app không hiện nữa), chưa duyệt, bản tiếng Việt. Chạy lại không nhân đôi. */
    public static function giaiThichAiMau(): void
    {
        $id = DB::table('cards')->whereNull('owner_user_id')->where('front', self::TU_CO_GIAI_THICH_AI)->value('id');

        if ($id === null || DB::table('card_ai_explanations')->where('card_id', $id)->exists()) {
            return;
        }

        DB::table('card_ai_explanations')->insert([
            'card_id' => $id, 'lang' => 'vi', 'src_hash' => GiaiThichTu::khoaNguon(self::TU_CO_GIAI_THICH_AI, 'số ba mươi'), 'model' => 'gemini-3.1-flash-lite',
            'content' => json_encode([
                'meaning' => 'Số ba mươi.',
                'usage' => 'Đứng trước danh từ thì không đổi đuôi: dreißig Euro, dreißig Minuten.',
                'examples' => [['de' => 'Der Bus kommt in dreißig Minuten.', 'vi' => 'Ba mươi phút nữa xe buýt đến.'], ['de' => 'Das kostet dreißig Euro.', 'vi' => 'Cái này giá ba mươi euro.']],
                'common_mistakes' => ['Viết đuôi -zig như các số chục khác: "dreizig" là sai, chỉ số này có đuôi -ßig.'],
            ], JSON_UNESCAPED_UNICODE),
            'created_at' => time(), 'updated_at' => time(),
        ]);
    }

    /** Bài đọc có đủ bốn loại câu hỏi (việc từ, nghe, đọc B6, e2e tu-nghe-doc.spec.ts). */
    public const BAI_BON_LOAI = 'Ein Tag im Park';

    /** Bài "Ein Tag im Park" với bốn câu đã xuất bản, mỗi loại một câu. Chạy lại không nhân đôi. */
    public static function baiDocBonLoai(): void
    {
        if (DB::table('reading_texts')->where('lang', NoiDung::LANG)->where('title', self::BAI_BON_LOAI)->exists()) {
            return;
        }

        $bay = time();
        $nguon = DB::table('content_sources')->where('code', 'tu-soan')->value('id');
        $than = BaiDoc::chuanThan("Am Sonntag scheint die Sonne. Lena und ihr Bruder Tim gehen in den Park.\n\n"
            ."Zuerst füttern sie die Enten am See. Dann spielen sie Fußball auf der Wiese. Tim schießt zwei Tore.\n\n"
            .'Am Nachmittag essen sie ein Eis. Lena nimmt Schokolade, Tim nimmt Erdbeere. Um fünf Uhr fahren sie mit dem Bus nach Hause.');
        $id = (int) DB::table('reading_texts')->insertGetId([
            'lang' => NoiDung::LANG, 'kind' => 'story', 'title' => self::BAI_BON_LOAI, 'body' => $than, 'word_count' => BaiDoc::soTu($than),
            'level' => 1, 'status' => 'published', 'source_id' => $nguon, 'sort' => 3, 'created_at' => $bay, 'updated_at' => $bay, 'published_at' => $bay,
        ]);
        $cau = [
            ['main', 'choice', 'Wohin gehen Lena und Tim?', 'in den Park', ['in den Zoo', 'ins Kino'], null, 'Lena und ihr Bruder Tim gehen in den Park.'],
            ['detail', 'tfn', 'Tim schießt drei Tore.', 'falsch', [], null, 'Tim schießt zwei Tore.'],
            ['main', 'order', 'Bringen Sie die Sätze in die richtige Reihenfolge.', '', [], ['Sie füttern die Enten.', 'Sie spielen Fußball.', 'Sie essen ein Eis.'], null],
            ['detail', 'gap', 'Lena nimmt ein Eis mit ___ .', 'Schokolade', [], [], 'Lena nimmt Schokolade, Tim nimmt Erdbeere.'],
        ];

        foreach ($cau as $i => [$dang, $loai, $hoi, $dapAn, $sai, $muc, $chung]) {
            DB::table('reading_questions')->insert([
                'text_id' => $id, 'sort' => $i + 1, 'kind' => $dang, 'type' => $loai, 'question' => $hoi, 'answer' => $dapAn,
                'distractors' => json_encode($sai, JSON_UNESCAPED_UNICODE), 'items' => $muc === [] ? null : json_encode($muc, JSON_UNESCAPED_UNICODE),
                'evidence' => $chung, 'origin' => 'manual', 'status' => 'published', 'reviewed_at' => $bay, 'created_at' => $bay,
            ]);
        }
    }

    public static function baiDocMau(): void
    {
        $bay = time();
        $nguon = DB::table('content_sources')->where('code', 'tu-soan')->value('id');

        foreach (self::BAI_DOC_MAU as $b) {
            if (DB::table('reading_texts')->where('lang', NoiDung::LANG)->where('title', $b['title'])->exists()) {
                continue;
            }

            $than = BaiDoc::chuanThan($b['body']);
            $id = (int) DB::table('reading_texts')->insertGetId([
                'lang' => NoiDung::LANG, 'kind' => $b['kind'], 'title' => $b['title'], 'body' => $than, 'word_count' => BaiDoc::soTu($than),
                'level' => $b['level'], 'status' => 'published', 'source_id' => $nguon, 'source_url' => $b['source_url'], 'sort' => $b['sort'],
                'created_at' => $bay, 'updated_at' => $bay, 'published_at' => $bay,
            ]);

            foreach ($b['questions'] as $i => [$dang, $hoi, $dapAn, $sai, $chung, $trangThai, $goc]) {
                DB::table('reading_questions')->insert([
                    'text_id' => $id, 'sort' => $i + 1, 'kind' => $dang, 'question' => $hoi, 'answer' => $dapAn,
                    'distractors' => json_encode($sai, JSON_UNESCAPED_UNICODE), 'evidence' => $chung, 'origin' => $goc, 'status' => $trangThai,
                    'reviewed_at' => $trangThai === 'published' ? $bay : null, 'created_at' => $bay,
                ]);
            }
        }
    }

    /** Hai đề viết của thư viện cho G5 tuần 6 (e2e g5-tuan6.spec.ts); tiêu chí mặc định; chạy lại không nhân đôi. */
    public const DE_VIET_MAU = [
        [
            'title' => 'E-Mail: Einladung zum Geburtstag', 'level' => 1, 'sort' => 1, 'min_words' => 30,
            'prompt' => 'Sie haben am Samstag Geburtstag und machen eine Party. Schreiben Sie eine E-Mail an Ihre Freundin Lena.',
            'prompt_note' => 'Viết email mời bạn dự sinh nhật. Nhớ có lời chào và lời kết.',
            'points' => ['Warum schreiben Sie?', 'Wann und wo ist die Party?', 'Was soll Lena mitbringen?'],
            'sample' => "Liebe Lena,\n\nich habe am Samstag Geburtstag und mache eine Party. Ich lade dich herzlich ein. Die Party beginnt um 18 Uhr bei mir zu Hause. Kannst du bitte einen Salat mitbringen?\n\nViele Grüße\nAnna",
        ],
        [
            'title' => 'Meine Wohnung', 'level' => 2, 'sort' => 2, 'min_words' => 50,
            'prompt' => 'Beschreiben Sie Ihre Wohnung oder Ihr Zimmer. Was gefällt Ihnen, was gefällt Ihnen nicht?',
            'prompt_note' => null, 'points' => null, 'sample' => null,
        ],
    ];

    public static function deVietMau(): void
    {
        $bay = time();
        $nguon = DB::table('content_sources')->where('code', 'tu-soan')->value('id');
        $tieuChi = json_encode(DeViet::docTieuChi(DeViet::TIEU_CHI_MAC_DINH)[0], JSON_UNESCAPED_UNICODE);

        foreach (self::DE_VIET_MAU as $d) {
            if (DB::table('writing_tasks')->where('lang', NoiDung::LANG)->where('title', $d['title'])->exists()) {
                continue;
            }

            DB::table('writing_tasks')->insert([
                'lang' => NoiDung::LANG, 'title' => $d['title'], 'prompt' => $d['prompt'], 'prompt_note' => $d['prompt_note'],
                'points' => $d['points'] === null ? null : json_encode($d['points'], JSON_UNESCAPED_UNICODE), 'min_words' => $d['min_words'],
                'criteria' => $tieuChi, 'sample' => $d['sample'], 'level' => $d['level'], 'status' => 'published', 'source_id' => $nguon,
                'sort' => $d['sort'], 'created_at' => $bay, 'updated_at' => $bay, 'published_at' => $bay,
            ]);
        }
    }

    /** Hai đề nói của thư viện cho G5 tuần 7 (e2e g5-tuan7.spec.ts); chạy lại không nhân đôi. */
    public const DE_NOI_MAU = [
        [
            'title' => 'Sich vorstellen', 'level' => 1, 'sort' => 1, 'max_seconds' => 30, 'prompt' => 'Stellen Sie sich vor.',
            'prompt_note' => 'Giới thiệu bản thân trong khoảng nửa phút.',
            'points' => ['Wie heißen Sie?', 'Woher kommen Sie?', 'Wo wohnen Sie?', 'Was machen Sie beruflich?'],
        ],
        [
            'title' => 'Mein Wochenende', 'level' => 2, 'sort' => 2, 'max_seconds' => 20,
            'prompt' => 'Was machen Sie gern am Wochenende? Erzählen Sie.', 'prompt_note' => null, 'points' => null,
        ],
    ];

    public static function deNoiMau(): void
    {
        $bay = time();
        $nguon = DB::table('content_sources')->where('code', 'tu-soan')->value('id');

        foreach (self::DE_NOI_MAU as $d) {
            if (DB::table('speaking_tasks')->where('lang', NoiDung::LANG)->where('title', $d['title'])->exists()) {
                continue;
            }

            DB::table('speaking_tasks')->insert([
                'lang' => NoiDung::LANG, 'title' => $d['title'], 'prompt' => $d['prompt'], 'prompt_note' => $d['prompt_note'],
                'points' => $d['points'] === null ? null : json_encode($d['points'], JSON_UNESCAPED_UNICODE), 'max_seconds' => $d['max_seconds'],
                'level' => $d['level'], 'status' => 'published', 'source_id' => $nguon, 'sort' => $d['sort'],
                'created_at' => $bay, 'updated_at' => $bay, 'published_at' => $bay,
            ]);
        }
    }

    /**
     * Tiến độ mẫu cho test lọc theo tiến độ (G3 tuần 6): ở chủ đề "Bánh mì · bánh ngọt", tài khoản 21 của mỗi cỡ màn hình có
     * "das Brot" mức 2 đến hạn từ hôm qua và "das Mehl" mức 5 còn 30 ngày. Tài khoản 25 (G3 tuần 9, học khi mất mạng) có hai
     * thẻ đó mức 1 đến hạn từ hôm qua. Xoá tiến độ cũ của các tài khoản đó rồi ghi lại; không có chủ đề hay tài khoản thì thôi.
     * Chạy sau NguoiHocThuSeeder (lúc đó mới có tài khoản).
     */
    public static function tienDoMau(): void
    {
        $chuDe = DB::table('topics')->where('lang', NoiDung::LANG)->where('slug', 'banh-mi-tu-vung')->value('id');

        if ($chuDe === null) {
            return;
        }

        $the = DB::table('cards')->where('topic_id', $chuDe)->whereIn('front', ['das Brot', 'das Mehl'])->pluck('id', 'front');

        if (count($the) < 2) {
            return;
        }

        $bay = time();

        foreach (NguoiHocThuSeeder::CO_MAN_HINH as $co) {
            $id = DB::table('users')->where('email', NguoiHocThuSeeder::emailHoc($co, self::TAI_KHOAN_TIEN_DO))->value('id');

            if ($id === null) {
                continue;
            }

            DB::table('card_progress')->where('user_id', $id)->delete();
            DB::table('card_progress')->insert([
                ['user_id' => $id, 'card_id' => $the['das Brot'], 'box' => 2, 'due_at' => $bay - 86400, 'reps' => 3, 'last_rating' => 2,
                    'first_seen_at' => $bay - 5 * 86400, 'last_seen_at' => $bay - 2 * 86400],
                ['user_id' => $id, 'card_id' => $the['das Mehl'], 'box' => 5, 'due_at' => $bay + 30 * 86400, 'reps' => 8, 'last_rating' => 2,
                    'first_seen_at' => $bay - 60 * 86400, 'last_seen_at' => $bay - 86400],
            ]);
        }

        foreach (NguoiHocThuSeeder::CO_MAN_HINH as $co) {
            foreach (NguoiHocThuSeeder::TAI_KHOAN_TUAN_9 as $so) {
                $id = DB::table('users')->where('email', NguoiHocThuSeeder::emailHoc($co, $so))->value('id');

                if ($id === null) {
                    continue;
                }

                DB::table('card_progress')->where('user_id', $id)->delete();
                DB::table('card_progress')->insert(array_map(fn ($the) => ['user_id' => $id, 'card_id' => (int) $the, 'box' => 1, 'due_at' => $bay - 86400,
                    'reps' => 1, 'last_rating' => 2, 'first_seen_at' => $bay - 2 * 86400, 'last_seen_at' => $bay - 2 * 86400], array_values($the->all())));
            }
        }
    }

    /** Thêm nội dung mẫu; $chuTheRieng là người có một thẻ riêng (thẻ "der Hefezopf"), để test quyền xem. */
    public function tao(?int $chuTheRieng = null): static
    {
        $m = $this;
        $bay = time();
        $chuDe = function (string $ma, int $depth, ?string $cha, ?string $bo, string $slug, string $vi, ?string $en, int $sort, string $trangThai = 'published') use ($m, $bay): void {
            $m->chuDe[$ma] = (int) DB::table('topics')->insertGetId([
                'lang' => 'de', 'parent_id' => $cha !== null ? $m->chuDe[$cha] : null, 'depth' => $depth, 'collection' => $bo, 'code' => $ma,
                'slug' => $slug, 'name_vi' => $vi, 'name_en' => $en, 'icon' => $depth === 3 ? '1F35E' : null, 'sort' => $sort, 'status' => $trangThai,
                'created_at' => $bay, 'updated_at' => $bay,
            ]);
        };

        $chuDe('g1', 1, null, null, 'an-uong', 'Ăn uống', 'Food & drink', 2);
        $chuDe('g2', 1, null, null, 'con-so', 'Con số', 'Numbers', 1);
        $chuDe('p1', 2, 'g1', null, 'banh-va-tiem-banh', 'Bánh và tiệm bánh', 'Bread and bakery', 1);
        $chuDe('p2', 2, 'g2', null, 'dem-so', 'Đếm số', 'Counting', 1);
        $chuDe('t-banh.v', 3, 'p1', 'vocab', 'banh-mi-tu-vung', 'Bánh mì · bánh ngọt', 'Bread · cake', 1);
        $chuDe('t-banh.c', 3, 'p1', 'comm', 'o-tiem-banh-giao-tiep', 'Ở tiệm bánh', 'At the bakery', 2);
        $chuDe('t-so.v', 3, 'p2', 'vocab', 'so-dem-tu-vung', 'Số đếm', 'Numbers', 1);
        $chuDe('t-cu.v', 3, 'p2', 'vocab', 'chu-de-da-an-tu-vung', 'Chủ đề đã ẩn', null, 2, 'archived');

        $m->themThe('t-banh.v', 'das Brötchen', 'noun', 'die Brötchen', 1, 1, 1, ['vi' => 'bánh mì nhỏ (ổ tròn)', 'en' => 'bread roll', 'zh' => '小面包'],
            ['lemma' => ['brötchen'], 'plural' => ['brötchen']], 'das',
            [['Ich möchte zwei Brötchen, bitte.', ['vi' => 'Cho tôi hai cái bánh mì nhỏ.', 'en' => 'Two bread rolls, please.']], ['Die Brötchen sind frisch.', ['vi' => 'Bánh mì nhỏ còn tươi.']]],
            tip: 'Số nhiều giống số ít: ein Brötchen, zwei Brötchen.', image: '1F956');
        $m->themThe('t-banh.v', 'das Brot', 'noun', 'die Brote', 1, 1, 1, ['vi' => 'bánh mì', 'en' => 'bread', 'zh' => '面包'],
            ['lemma' => ['brot'], 'plural' => ['brote']], 'das', [['Das Brot ist noch frisch.', ['vi' => 'Bánh mì vẫn còn tươi.']]]);
        $m->themThe('t-banh.v', 'das Mehl', 'noun', '–', 2, 2, 2, ['vi' => 'bột mì', 'en' => 'flour', 'zh' => '面粉'], ['lemma' => ['mehl']], 'das');
        $m->themThe('t-banh.v', 'backen', 'verb', 'er backt · hat gebacken', 2, 2, 2, ['vi' => 'nướng (bánh)', 'en' => 'to bake', 'zh' => '烤'],
            ['lemma' => ['backen'], 'conj' => ['backt', 'gebacken']]);
        $m->themThe('t-banh.v', 'süß', 'adj', 'süßer · am süßesten', null, 1, 6, ['vi' => 'ngọt', 'en' => 'sweet', 'zh' => '甜'],
            ['lemma' => ['süß'], 'comparative' => ['süßer', 'süßesten']]);
        $m->themThe('t-banh.v', 'der Teig', 'noun', 'die Teige', 3, 3, 3, ['vi' => 'bột nhào', 'en' => 'dough'], ['lemma' => ['teig'], 'plural' => ['teige']], 'der', trangThai: 'draft');
        if ($chuTheRieng !== null) {
            $m->themThe('t-banh.v', 'der Hefezopf', 'noun', 'die Hefezöpfe', 2, 2, 2, ['vi' => 'bánh mì bện'], ['lemma' => ['hefezopf']], 'der', chu: $chuTheRieng);
        }

        $m->themThe('t-banh.c', 'Ich hätte gern zwei Brötchen.', 'sentence', null, 1, 1, 1, ['vi' => 'Cho tôi hai cái bánh mì nhỏ.', 'en' => "I'd like two bread rolls."],
            ['lemma' => ['ich hätte gern zwei brötchen']], bo: 'comm', extra: ['register' => 'Trang trọng']);

        $m->themThe('t-so.v', 'zahlen', 'verb', 'er zahlt · hat gezahlt', 1, 1, 1, ['vi' => 'trả tiền', 'en' => 'to pay', 'zh' => '付钱'],
            ['lemma' => ['zahlen'], 'conj' => ['zahlt', 'gezahlt']]);
        $m->themThe('t-so.v', 'zählen', 'verb', 'er zählt · hat gezählt', 1, 1, 1, ['vi' => 'đếm', 'en' => 'to count', 'zh' => '数'],
            ['lemma' => ['zählen'], 'conj' => ['zählt', 'gezählt']]);
        $m->themThe('t-so.v', 'die Zahl', 'noun', 'die Zahlen', 1, 1, 1, ['vi' => 'con số', 'en' => 'number', 'zh' => '数字'],
            ['lemma' => ['zahl'], 'plural' => ['zahlen']], 'die');
        foreach (self::SO_DEM as [$de, $vi, $en]) {
            $m->themThe('t-so.v', $de, 'other', null, 1, 1, 1, ['vi' => $vi, 'en' => $en], ['lemma' => [$de]]);
        }

        DB::table('verbs')->insert([
            'lang' => 'de', 'card_id' => $m->the['backen'], 'infinitive' => 'backen', 'level' => 2, 'is_separable' => 0, 'auxiliary' => 'haben',
            'form_du' => 'backst', 'form_er' => 'backt', 'preterite' => 'backte', 'perfect' => 'hat gebacken',
            'meanings' => json_encode(['vi' => 'nướng (bánh)', 'en' => 'to bake'], JSON_UNESCAPED_UNICODE),
            'conjugation' => json_encode([
                'pres' => ['backe', 'backst', 'backt', 'backen', 'backt', 'backen'],
                'prat' => ['backte', 'backtest', 'backte', 'backten', 'backtet', 'backten'],
                'perf' => ['habe gebacken', 'hast gebacken', 'hat gebacken', 'haben gebacken', 'habt gebacken', 'haben gebacken'],
            ]),
            'status' => 'published', 'created_at' => $bay, 'updated_at' => $bay,
        ]);

        return $m;
    }

    /**
     * Luyện tập: 1 chương, 4 bài ngữ pháp (2 bài theo chương, 1 bài giáo trình gốc, 1 chuyên đề không cấp) và 1 bài nháp;
     * 4 bộ bài tập (theo cấp, Ôn tập ngữ pháp gắn với bài, Ôn tập từ vựng, Số nhiều) đủ 4 dạng câu, 1 bộ nháp, 1 câu nháp;
     * thêm 2 động từ (một động từ tách); câu Điền câu cho vài thẻ (cả thẻ Giao tiếp và thẻ nháp, để test bỏ chúng).
     */
    /**
     * Bản dịch máy mẫu (G3 tuần 3, gọi sau taoLuyenTap; test Pest nào cần thì tự gọi): bài g-A1-22 có một khối dịch chưa duyệt
     * (recap), một khối đã duyệt ("Ví dụ"), còn "Bảng mạo từ" và các ô bảng chưa có bản dịch; câu lb3:1 có giải thích dịch chưa duyệt.
     */
    public function taoBanDich(): static
    {
        $bay = time();
        $dong = fn (string $goc, string $dich, string $kind, string $ref, bool $daDuyet) => [
            'lang' => 'en', 'src_hash' => KhoBanDich::khoa($goc), 'src_text' => $goc, 'text' => $dich, 'kind' => $kind, 'ref' => $ref,
            'origin' => $daDuyet ? 'human' : 'machine', 'model' => $daDuyet ? null : 'gemini-3.1-flash-lite', 'reviewed_at' => $daDuyet ? $bay : null,
            'created_at' => $bay, 'updated_at' => $bay,
        ];
        DB::table('content_translations')->insert([
            $dong('Học danh từ luôn kèm mạo từ: der Tisch, die Lampe, das Buch.', 'Always learn a noun together with its article: der Tisch, die Lampe, das Buch.', 'grammar_text', 'g-A1-22', false),
            $dong('Ví dụ', 'Examples', 'grammar_text', 'g-A1-22', true),
            $dong('Tisch là giống đực: der Tisch.', 'Tisch is masculine: der Tisch.', 'ex_explanation', 'bt-LB3', false),
        ]);

        return $this;
    }

    public function taoLuyenTap(): static
    {
        $bay = time();
        $chuong = (int) DB::table('grammar_chapters')->insertGetId(['lang' => 'de', 'code' => 'A1-1', 'name_vi' => 'Danh từ & mạo từ', 'sort' => 101, 'created_at' => $bay, 'updated_at' => $bay]);
        $bai = function (string $slug, string $tieuDe, ?int $cap, ?int $chuongId, int $sort, array $khoi, string $trangThai = 'published') use ($bay): void {
            $this->bai[$slug] = (int) DB::table('grammar_lessons')->insertGetId([
                'lang' => 'de', 'base_lang' => 'vi', 'chapter_id' => $chuongId, 'slug' => $slug, 'level' => $cap, 'title' => $tieuDe,
                'blocks' => json_encode($khoi, JSON_UNESCAPED_UNICODE), 'status' => $trangThai, 'sort' => $sort, 'published_at' => $bay,
                'created_at' => $bay, 'updated_at' => $bay,
            ]);
        };

        $bai('g-A1-22', 'Genus: der, die, das  ·  Giống: der, die, das', 1, $chuong, 10122, [
            ['t' => 'fm', 'x' => 'der (m) · die (f) · das (n) · die (Plural)', 'L' => ['vi' => 'Mỗi danh từ có một giống. Luôn học danh từ kèm mạo từ.', 'en' => 'Every noun has a gender. Always learn the noun with its article.']],
            ['t' => 'tipl', 'L' => ['vi' => 'Đuôi -ung, -heit, -keit → die; đuôi -chen, -lein → das.', 'en' => 'Endings -ung, -heit, -keit → die; -chen, -lein → das.']],
            ['t' => 'h2', 'x' => 'Ví dụ'],
            ['t' => 'ex', 'x' => 'Das Brot ist frisch.', 'who' => 'das', 'L' => ['vi' => 'Bánh mì còn tươi.', 'en' => 'The bread is fresh.']],
            ['t' => 'ex', 'x' => 'Die Zeitung liegt auf dem Tisch.', 'who' => 'die', 'L' => ['vi' => 'Tờ báo nằm trên bàn.', 'en' => 'The newspaper is on the table.']],
            ['t' => 'h2', 'x' => 'Bảng mạo từ'],
            ['t' => 'tbl', 'rows' => [[['', 1, 0], ['giống đực', 1, 1], ['giống cái', 1, 1], ['giống trung', 1, 1]], [['Nominativ', 1, 2], ['der', 1, 0], ['die', 1, 0], ['das', 1, 0]]]],
            ['t' => 'recap', 'x' => 'Học danh từ luôn kèm mạo từ: der Tisch, die Lampe, das Buch.'],
        ]);
        $bai('g-A1-23', 'Plural  ·  Số nhiều', 1, $chuong, 10123, [
            ['t' => 'p', 'x' => 'Danh từ số nhiều luôn đi với mạo từ die.'],
            ['t' => 'kv', 'k' => '-e', 'x' => 'der Tisch → die Tische · der Hund → die Hunde'],
            ['t' => 'kv', 'k' => '-(e)n', 'x' => 'die Lampe → die Lampen · die Frau → die Frauen'],
            ['t' => 'note', 'x' => 'Danh từ đuôi -chen, -lein không đổi ở số nhiều: das Brötchen → die Brötchen.'],
        ]);
        $bai('a1-1', 'Nền tảng: đại từ, mạo từ, chia động từ, trật tự câu', 1, null, 1, [
            ['t' => 'h2', 'x' => 'Đại từ nhân xưng'],
            ['t' => 'tbl', 'rows' => [[['', 1, 0], ['ich', 1, 1], ['du', 1, 1], ['er', 1, 1], ['wir', 1, 1]], [['Nominativ', 1, 2], ['ich', 1, 0], ['du', 1, 0], ['er', 1, 0], ['wir', 1, 0]]]],
            ['t' => 'li', 'x' => 'Câu khẳng định: động từ chia ở vị trí 2 (Ich wohne in Berlin.).'],
        ]);
        $bai('slang', 'Tiếng lóng & tiếng Đức đời thường', null, null, 9000, [['t' => 'kv', 'k' => 'Na?', 'x' => 'Thế nào? Khoẻ không? (chào hỏi thân mật)']]);
        $bai('g-A1-99', 'Bài nháp', 1, $chuong, 10199, [['t' => 'p', 'x' => 'Chưa xuất bản.']], 'draft');

        $bo = function (string $slug, string $tieuDe, string $phan, ?int $cap, ?string $bai, ?string $nhom, ?string $ghiChu, int $sort, string $trangThai = 'published') use ($bay): void {
            $this->bo[$slug] = (int) DB::table('exercise_sets')->insertGetId([
                'lang' => 'de', 'base_lang' => 'vi', 'slug' => $slug, 'title' => $tieuDe, 'section' => $phan, 'level' => $cap,
                'grammar_lesson_id' => $bai !== null ? $this->bai[$bai] : null, 'group_name' => $nhom, 'description' => $ghiChu,
                'status' => $trangThai, 'sort' => $sort, 'created_at' => $bay, 'updated_at' => $bay,
            ]);
        };
        $cau = function (string $bo, string $sig, string $loai, string $de, array $dapAn, ?array $luaChon = null, ?string $goiY = null, ?string $giaiThich = null, array $extra = [], string $trangThai = 'published') use ($bay): void {
            $this->cau[$sig] = (int) DB::table('exercises')->insertGetId([
                'set_id' => $this->bo[$bo], 'sig' => $sig, 'kind' => $loai, 'prompt' => $de, 'answers' => json_encode($dapAn, JSON_UNESCAPED_UNICODE),
                'choices' => $luaChon !== null ? json_encode($luaChon, JSON_UNESCAPED_UNICODE) : null, 'hint' => $goiY, 'explanation' => $giaiThich,
                'extra' => $extra !== [] ? json_encode($extra, JSON_UNESCAPED_UNICODE) : null, 'sort' => count($this->cau), 'status' => $trangThai,
                'created_at' => $bay, 'updated_at' => $bay,
            ]);
        };

        $bo('bt-LB3', 'Giống danh từ & mạo từ (der / die / das)', 'level', 1, 'g-A1-22', null, null, 6);
        $cau('bt-LB3', 'lb3:1', 'mc', '____ Tisch ist neu.', ['Der'], ['Der', 'Die', 'Das'], null, 'Tisch là giống đực: der Tisch.', ['label' => 'Chọn đáp án đúng']);
        $cau('bt-LB3', 'lb3:2', 'mc', '____ Lampe ist hell.', ['Die'], ['Der', 'Die', 'Das'], null, 'Lampe là giống cái: die Lampe.', ['label' => 'Chọn đáp án đúng']);
        $cau('bt-LB3', 'lb3:3', 'fill', '____ Buch ist interessant.', ['Das'], null, null, 'Buch là giống trung: das Buch.', ['label' => 'Điền vào chỗ trống', 'case_sensitive' => true]);
        $cau('bt-LB3', 'lb3:4', 'fill', 'Ich lese ____ Zeitung.', ['die'], null, null, 'Zeitung là giống cái; ở Akkusativ vẫn là die.', ['label' => 'Điền vào chỗ trống']);
        $cau('bt-LB3', 'lb3:nhap', 'fill', 'Câu nháp ____.', ['x'], null, null, null, [], 'draft');

        $bo('dx-g1-1A', '1A · Điền der / die / das', 'level', 1, 'g-A1-22', 'Chương 1 · Artikel & Genus', 'Mạo từ xác định ở Nominativ: der, die, das.', 1510);
        $cau('dx-g1-1A', 'dx:g1:1A:1', 'fill', 'Hier ist ____ Lehrer.', ['der'], null, null, 'Lehrer là giống đực: der Lehrer.', ['label' => 'Điền vào chỗ trống', 'instr' => 'Điền der, die hoặc das.']);
        $cau('dx-g1-1A', 'dx:g1:1A:2', 'fix', 'Das Frau heißt Anna.', ['Die Frau heißt Anna'], null, 'Sửa lại cho đúng', 'Frau là giống cái → die Frau.', ['label' => 'Tìm và sửa lỗi', 'frag' => ['Die Frau']]);
        $cau('dx-g1-1A', 'dx:g1:1A:3', 'order', '', ['Das Kind spielt im Garten'], null, 'Từ đầu câu viết hoa.', 'Động từ đứng ở vị trí 2.', ['label' => 'Sắp xếp thành câu', 'tokens' => ['spielt', 'Das Kind', 'im Garten'], 'lead' => '']);

        $bo('dx-v1-1A', '1A · Điền từ vào chỗ trống', 'review', null, null, 'Bài 1 · Person & Familie', null, 9010);
        $kho = ['Familie', 'Geschwister', 'Onkel'];
        $cau('dx-v1-1A', 'dx:v1:1A:1', 'fill', 'Meine ___ ist groß: Wir sind sechs Personen.', ['Familie'], null, null, null, ['label' => 'Điền vào chỗ trống', 'bank' => $kho]);
        $cau('dx-v1-1A', 'dx:v1:1A:2', 'fill', 'Ich habe keine ___. Ich bin Einzelkind.', ['Geschwister'], null, null, null, ['label' => 'Điền vào chỗ trống', 'bank' => $kho]);

        $bo('pl-e', 'Số nhiều: Thêm -e', 'plural', null, 'g-A1-23', 'Số nhiều', 'Việc cần làm: viết dạng số nhiều của danh từ. Quy tắc: nhiều danh từ giống đực và giống trung một âm tiết thêm -e.', 9501);
        foreach ([['der Tisch', 'Tische'], ['der Hund', 'Hunde'], ['das Brot', 'Brote']] as [$so, $nhieu]) {
            $cau('pl-e', 'pl:e:'.substr($so, 4), 'fill', $so.'  →  die ____', [$nhieu], null, null, null, ['label' => 'Viết số nhiều', 'case_sensitive' => true]);
        }

        $bo('bt-nhap', 'Bộ nháp', 'level', 1, null, null, null, 7, 'draft');
        $cau('bt-nhap', 'nhap:1', 'fill', 'Câu của bộ nháp ____.', ['x']);

        DB::table('verbs')->insert([
            [
                'lang' => 'de', 'card_id' => null, 'infinitive' => 'lesen', 'level' => 1, 'is_separable' => 0, 'prefix' => null, 'auxiliary' => 'haben', 'is_irregular' => 1,
                'form_du' => 'liest', 'form_er' => 'liest', 'preterite' => 'las', 'perfect' => 'hat gelesen',
                'meanings' => json_encode(['vi' => 'đọc', 'en' => 'to read'], JSON_UNESCAPED_UNICODE),
                'conjugation' => json_encode([
                    'pres' => ['lese', 'liest', 'liest', 'lesen', 'lest', 'lesen'],
                    'prat' => ['las', 'last', 'las', 'lasen', 'last', 'lasen'],
                    'perf' => ['habe gelesen', 'hast gelesen', 'hat gelesen', 'haben gelesen', 'habt gelesen', 'haben gelesen'],
                    'imp' => ['lies!', 'lest!', 'lesen Sie!'],
                ]),
                'status' => 'published', 'created_at' => $bay, 'updated_at' => $bay,
            ],
            [
                'lang' => 'de', 'card_id' => null, 'infinitive' => 'anrufen', 'level' => 1, 'is_separable' => 1, 'prefix' => 'an', 'auxiliary' => 'haben', 'is_irregular' => 1,
                'form_du' => 'rufst an', 'form_er' => 'ruft an', 'preterite' => 'rief an', 'perfect' => 'hat angerufen',
                'meanings' => json_encode(['vi' => 'gọi điện', 'en' => 'to call (on the phone)'], JSON_UNESCAPED_UNICODE),
                'conjugation' => null, 'status' => 'published', 'created_at' => $bay, 'updated_at' => $bay,
            ],
        ]);

        // Câu Điền câu (từ câu ví dụ, chỗ trống là ____); thẻ Giao tiếp và thẻ nháp có câu nhưng không được hỏi
        foreach ([
            ['das Brot', 'Das ____ ist noch frisch.', 'Brot'],
            ['zählen', 'Das Kind ____ bis zehn.', 'zählt'],
            ['die Zahl', 'Die ____ ist sehr groß.', 'Zahl'],
            ['Ich hätte gern zwei Brötchen.', 'Ich hätte gern zwei ____.', 'Brötchen'],
            ['der Teig', 'Der ____ muss ruhen.', 'Teig'],
        ] as [$front, $cauTrong, $dapAn]) {
            DB::table('cards')->where('id', $this->the[$front])->update(['cloze' => $cauTrong, 'cloze_answer' => $dapAn]);
        }

        return $this;
    }

    /**
     * Dữ liệu G3 (gọi sau taoLuyenTap, chỉ test mới gọi): một bài tra cứu không chương; chương B2-6 có hai nhóm con và ba bài
     * (bài không nhóm xếp trước để thấy nó vẫn hiện sau cùng); chương A2-1 có một bài chính chưa có bộ bài;
     * bộ chỉ cho người học qua tiếng Việt; bộ 40 câu cỡ phiên 10; liên kết bài → chủ đề Bánh mì (và một chủ đề đã ẩn, không được lộ).
     */
    public function taoG3(): static
    {
        $bay = time();
        $chuong = fn (string $ma, string $vi, string $en, int $sort, ?array $nhom = null) => (int) DB::table('grammar_chapters')->insertGetId([
            'lang' => 'de', 'code' => $ma, 'name_vi' => $vi, 'name_en' => $en, 'sort' => $sort,
            'subgroups' => $nhom !== null ? json_encode($nhom, JSON_UNESCAPED_UNICODE) : null, 'created_at' => $bay, 'updated_at' => $bay,
        ]);
        $bai = function (string $slug, string $de, string $vi, ?string $en, ?int $cap, ?int $chuongId, int $sort, string $vaiTro = 'core', ?string $nhom = null) use ($bay): void {
            $this->bai[$slug] = (int) DB::table('grammar_lessons')->insertGetId([
                'lang' => 'de', 'base_lang' => 'vi', 'chapter_id' => $chuongId, 'slug' => $slug, 'level' => $cap, 'title' => $de !== '' ? $de.'  ·  '.$vi : $vi,
                'blocks' => json_encode([['t' => 'p', 'x' => $vi]], JSON_UNESCAPED_UNICODE), 'status' => 'published', 'sort' => $sort, 'published_at' => $bay,
                'role' => $vaiTro, 'subgroup' => $nhom, 'title_de' => $de !== '' ? $de : null, 'title_vi' => $vi, 'title_en' => $en,
                'created_at' => $bay, 'updated_at' => $bay,
            ]);
        };

        $bai('tra-nhanh', '', 'Tra nhanh: mạo từ, đại từ', 'Quick reference: articles, pronouns', 1, null, 2, 'reference');

        $b26 = $chuong('B2-6', 'Từ nối và mệnh đề', 'Connectors and clauses', 406, [
            ['code' => 'B2-6A', 'name_vi' => 'Nghĩa của từ nối', 'name_en' => 'Connector meaning'],
            ['code' => 'B2-6B', 'name_vi' => 'Mục đích và điều kiện', 'name_en' => 'Purpose and condition'],
        ]);
        $bai('g-B2-63', 'Textkohärenz', 'Liên kết văn bản', 'Text cohesion', 4, $b26, 40600);
        $bai('g-B2-61', 'Konnektoren', 'Từ nối', 'Connectors', 4, $b26, 40601, nhom: 'B2-6A');
        $bai('g-B2-62', 'Finalsätze', 'Câu chỉ mục đích', 'Purpose clauses', 4, $b26, 40602, nhom: 'B2-6B');

        $a21 = $chuong('A2-1', 'Động từ khuyết thiếu', 'Modal verbs', 201);
        $bai('g-A2-11', 'Modalverben', 'Động từ khuyết thiếu', null, 2, $a21, 20111);

        $bo = function (string $slug, string $tieuDe, ?string $tieuDeEn, ?int $cap, ?string $bai, array $them, int $soCau) use ($bay): void {
            $this->bo[$slug] = (int) DB::table('exercise_sets')->insertGetId([
                'lang' => 'de', 'base_lang' => 'vi', 'slug' => $slug, 'title' => $tieuDe, 'title_en' => $tieuDeEn, 'section' => 'level', 'level' => $cap,
                'grammar_lesson_id' => $bai !== null ? $this->bai[$bai] : null, 'status' => 'published', 'sort' => 8000 + count($this->bo),
                'created_at' => $bay, 'updated_at' => $bay, ...$them,
            ]);
            for ($i = 1; $i <= $soCau; $i++) {
                $this->cau["$slug:$i"] = (int) DB::table('exercises')->insertGetId([
                    'set_id' => $this->bo[$slug], 'sig' => "$slug:$i", 'kind' => 'fill', 'prompt' => "Câu $i: ____.", 'answers' => json_encode(["x$i"]),
                    'explanation' => "Đáp án x$i.", 'extra' => json_encode(['label' => 'Điền vào chỗ trống'], JSON_UNESCAPED_UNICODE), 'sort' => $i, 'status' => 'published',
                    'created_at' => $bay, 'updated_at' => $bay,
                ]);
            }
        };
        $bo('dich-vi', 'Dịch câu Việt → Đức', null, 1, null, ['needs_base_lang' => 'vi'], 3);
        $bo('bt-dai', 'Từ nối: bộ dài', 'Connectors: long set', 4, 'g-B2-61', ['session_size' => 10, 'group_name' => 'Nhóm dài', 'group_name_en' => 'Long group'], 40);

        foreach (['t-banh.v' => 1, 't-cu.v' => 2] as $chuDe => $sort) {
            DB::table('grammar_lesson_links')->insert([
                'lesson_id' => $this->bai['g-B2-61'], 'kind' => 'topic', 'target_topic_id' => $this->chuDe[$chuDe], 'sort' => $sort, 'created_at' => $bay, 'updated_at' => $bay,
            ]);
        }

        return $this;
    }

    /**
     * @param  array<string, string>  $nghia
     * @param  array<string, list<string>>  $dang  kiểu → các dạng (viết thường)
     * @param  list<array{string, array<string, string>}>  $viDu
     * @param  array<string, mixed>|null  $extra  cột extra (vd sắc thái: ['register' => 'Trang trọng'])
     */
    public function themThe(
        string $chuDe, string $front, ?string $pos, ?string $forms, ?int $cap, int $capThap, int $capCao, array $nghia, array $dang = [],
        ?string $article = null, array $viDu = [], string $bo = 'vocab', ?string $tip = null, ?string $image = null, string $trangThai = 'published', ?int $chu = null,
        ?array $extra = null,
    ): int {
        $bay = time();
        $id = (int) DB::table('cards')->insertGetId([
            'lang' => 'de', 'collection' => $bo, 'card_key' => 'k-'.($this->soThe = max($this->soThe, count($this->the)) + 1), 'owner_user_id' => $chu, 'topic_id' => $this->chuDe[$chuDe],
            'front' => $front, 'article' => $article, 'gender' => ['der' => 'm', 'die' => 'f', 'das' => 'n'][$article] ?? null, 'pos' => $pos,
            'forms' => $forms, 'level' => $cap, 'level_min' => $capThap, 'level_max' => $capCao, 'image' => $image, 'tip' => $tip,
            'extra' => $extra !== null ? json_encode($extra, JSON_UNESCAPED_UNICODE) : null,
            'search_text' => NoiDung::chuTim($front, $forms, $nghia), 'status' => $trangThai, 'published_at' => $bay, 'created_at' => $bay, 'updated_at' => $bay,
        ]);
        $this->the[$front] = $id;

        foreach ($nghia as $lang => $chuNghia) {
            DB::table('card_translations')->insert(['card_id' => $id, 'lang' => $lang, 'meaning' => $chuNghia, 'updated_at' => $bay]);
        }
        foreach ($viDu as $i => [$cau, $dich]) {
            DB::table('card_examples')->insert(['card_id' => $id, 'sort' => $i, 'sentence' => $cau, 'translations' => json_encode($dich, JSON_UNESCAPED_UNICODE), 'created_at' => $bay]);
        }
        foreach ($dang as $kieu => $ds) {
            foreach ($ds as $d) {
                DB::table('word_forms')->insert(['lang' => 'de', 'form' => $d, 'card_id' => $id, 'kind' => $kieu]);
            }
        }

        return $id;
    }

    /** G4 tuần 4: dữ liệu bán hàng mẫu; chạy lại không nhân đôi. */
    public static function banHangMau(): void
    {
        $bay = time();

        if (! DB::table('coupons')->where('code', 'THU10')->exists()) {
            DB::table('coupons')->insert(['code' => 'THU10', 'kind' => 'percent', 'value' => 10, 'per_user_limit' => 100, 'redeemed_count' => 0, 'is_active' => 1, 'created_at' => $bay, 'updated_at' => $bay]);
        }

        $u = DB::table('users')->where('email', NguoiHocThuSeeder::EMAIL)->value('id');
        $goi = DB::table('plans')->where('code', 'premium_1m')->value('id');

        if ($u === null || $goi === null || DB::table('orders')->where('code', 'LB2612010001')->exists()) {
            return;
        }

        $don = DB::table('orders')->insertGetId([
            'public_id' => (string) Str::ulid(), 'code' => 'LB2612010001', 'user_id' => $u, 'plan_id' => $goi, 'quantity' => 1, 'subtotal' => 99000, 'discount' => 0,
            'total' => 99000, 'status' => 'paid', 'payment_method' => 'bank_qr', 'expires_at' => $bay, 'paid_at' => $bay - 3600, 'created_at' => $bay - 7200, 'updated_at' => $bay,
        ]);
        DB::table('payments')->insert([
            ['order_id' => $don, 'gateway' => 'sepay', 'gateway_txn_id' => '900001', 'amount' => 99000, 'currency' => 'VND', 'status' => 'succeeded',
                'transfer_content' => 'LB2612010001 chuyen tien', 'payer_info' => json_encode(['bank' => 'MBBank']), 'raw' => json_encode(['id' => 900001, 'content' => 'LB2612010001 chuyen tien']),
                'paid_at' => $bay - 3600, 'created_at' => $bay - 3600, 'updated_at' => $bay - 3600],
            ['order_id' => null, 'gateway' => 'sepay', 'gateway_txn_id' => '900002', 'amount' => 50000, 'currency' => 'VND', 'status' => 'unmatched',
                'transfer_content' => 'chuyen tien hoc phi', 'payer_info' => json_encode(['bank' => 'MBBank', 'reason' => 'khong_ma']), 'raw' => json_encode(['id' => 900002, 'content' => 'chuyen tien hoc phi']),
                'paid_at' => $bay - 1800, 'created_at' => $bay - 1800, 'updated_at' => $bay - 1800],
        ]);
    }
}
