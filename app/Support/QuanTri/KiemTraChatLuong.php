<?php

namespace App\Support\QuanTri;

use App\Filament\Resources\BanDichs\BanDichResource;
use App\Filament\Resources\BoBaiTaps\BoBaiTapResource;
use App\Filament\Resources\ChuDes\ChuDeResource;
use App\Filament\Resources\NguPhaps\NguPhapResource;
use App\Filament\Resources\Thes\TheResource;
use App\Support\DichMay\NguonDich;
use App\Support\LuyenTap\BaiTap;
use App\Support\LuyenTap\DongTu;
use App\Support\NoiDung;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use stdClass;

/**
 * Trang Kiểm tra chất lượng (G3): đếm chỗ nội dung còn thiếu hay lệch, kèm tối đa 10 dòng mẫu có liên kết tới trang sửa.
 * Chỉ tính nội dung đang xuất bản, tiếng Đức, của hệ thống (thẻ riêng của người học không tính). Chỉ đọc.
 */
class KiemTraChatLuong
{
    public const SO_MAU = 10;

    public const KHOA_CHUA_DICH = 'kiem-tra-chat-luong:chuoi-chua-dich';

    /**
     * @return list<array{ma: string, ten: string, so: int, mau: list<array{nhan: string, url: string|null}>}>
     */
    public static function tatCa(): array
    {
        $the = fn (stdClass $r) => ['nhan' => (string) $r->front, 'url' => TheResource::getUrl('edit', ['record' => $r->id], panel: 'admin')];
        $bo = fn (stdClass $r) => ['nhan' => $r->title.' ('.$r->slug.')', 'url' => BoBaiTapResource::getUrl('edit', ['record' => $r->id], panel: 'admin')];
        $bai = fn (stdClass $r) => ['nhan' => $r->title.' ('.$r->slug.')', 'url' => NguPhapResource::getUrl('edit', ['record' => $r->id], panel: 'admin')];
        $chuDe = fn (stdClass $r) => ['nhan' => $r->name_vi.' ('.$r->slug.')', 'url' => ChuDeResource::getUrl('edit', ['record' => $r->id], panel: 'admin')];
        $trong = fn (Builder $q, string $cot) => $q->where(fn (Builder $w) => $w->whereNull($cot)->orWhere($cot, ''));

        $ra = [
            self::muc('danh_tu_thieu_mao_tu', 'Danh từ thiếu mạo từ', $trong(self::the()->where('pos', 'noun'), 'article'), $the),
            self::muc('danh_tu_thieu_so_nhieu', 'Danh từ thiếu số nhiều', $trong(self::the()->where('pos', 'noun'), 'forms'), $the),
            self::muc('the_chua_co_cap', 'Thẻ chưa xếp cấp', self::the()->whereNull('level'), $the),
            self::muc('the_loai_other', 'Thẻ loại từ "khác"', self::the()->where('pos', 'other'), $the),
            self::muc('the_loai_adj_adv', 'Thẻ loại từ "tính từ / trạng từ" (cần phân loại lại)', self::the()->where('pos', 'adj_adv'), $the),
            self::dongTuThieuDang($the),
            self::muc('cau_thieu_giai_thich', 'Câu bài tập chưa có giải thích',
                $trong(self::cau(), 'exercises.explanation')->select('exercises.id', 'exercises.prompt', 'exercise_sets.id as set_id', 'exercise_sets.slug'),
                fn (stdClass $r) => ['nhan' => $r->slug.': '.Str::limit((string) $r->prompt, 70), 'url' => BoBaiTapResource::getUrl('edit', ['record' => $r->set_id], panel: 'admin')],
                'exercises.id'),
            self::muc('bo_lech_so_cau', 'Bộ bài có số câu đếm sẵn lệch với số câu đang xuất bản',
                self::bo()->whereRaw('exercise_sets.item_count <> ('.self::demCau().')'), $bo),
            self::muc('bai_chua_co_bo', 'Bài chính, bài giao tiếp chưa có bộ bài',
                self::bai()->whereIn('role', ['core', 'functional'])->whereNotExists(fn (Builder $q) => $q->from('exercise_sets as s')
                    ->whereColumn('s.grammar_lesson_id', 'grammar_lessons.id')->where('s.status', 'published')->whereNull('s.deleted_at')), $bai),
        ];

        $chuong = BaiTap::chuongChuaCoBo();
        $ra[] = [
            'ma' => 'chuong_trong', 'ten' => 'Chương có bài mà chưa có bộ bài nào', 'so' => count($chuong),
            'mau' => array_map(fn (array $c) => ['nhan' => $c['code'].' · '.$c['name'].' ('.$c['lessons'].' bài)', 'url' => null], array_slice($chuong, 0, self::SO_MAU)),
        ];

        return [
            ...$ra,
            self::muc('chu_de_duoi_10', 'Chủ đề nhỏ dưới 10 thẻ', self::chuDe()->where('depth', 3)->where('card_count', '<', 10), $chuDe),
            self::muc('chu_de_10_den_19', 'Chủ đề nhỏ từ 10 đến 19 thẻ', self::chuDe()->where('depth', 3)->whereBetween('card_count', [10, 19]), $chuDe),
            self::muc('bo_on_tap_chua_noi', 'Bộ Ôn tập chưa nối chủ đề', self::bo()->where('section', 'review')->whereNull('topic_id'), $bo),
            self::muc('thieu_ten_anh_chu_de', 'Chủ đề thiếu tên tiếng Anh', $trong(self::chuDe(), 'name_en'), $chuDe),
            self::muc('thieu_ten_anh_chuong', 'Chương thiếu tên tiếng Anh',
                $trong(DB::table('grammar_chapters')->where('lang', NoiDung::LANG)->whereNull('deleted_at'), 'name_en'),
                fn (stdClass $r) => ['nhan' => $r->code.' · '.$r->name_vi, 'url' => null]),
            self::muc('thieu_ten_anh_bo_bai', 'Bộ bài thiếu tên tiếng Anh', $trong(self::bo(), 'title_en'), $bo),
            self::muc('thieu_ten_anh_bai', 'Bài ngữ pháp thiếu tên tiếng Anh', $trong(self::bai(), 'title_en'), $bai),
            self::chuoiChuaDich(),
            self::muc('ban_dich_chua_duyet', 'Bản dịch máy chưa duyệt',
                DB::table('content_translations')->where('lang', 'en')->whereNull('reviewed_at'),
                fn (stdClass $r) => ['nhan' => Str::limit((string) $r->src_text, 80), 'url' => BanDichResource::getUrl('edit', ['record' => $r->id], panel: 'admin')]),
            self::nguonChuaRoQuyen($the, $bai),
        ];
    }

    /**
     * Thẻ và bài ngữ pháp đang hiện mà nguồn chưa rõ quyền, cấm dùng, hoặc không ghi nguồn (G3 tuần 8, Sổ giấy phép). Chỉ đếm, không chặn.
     *
     * @param  callable(stdClass): array{nhan: string, url: string|null}  $the
     * @param  callable(stdClass): array{nhan: string, url: string|null}  $bai
     * @return array{ma: string, ten: string, so: int, mau: list<array{nhan: string, url: string|null}>}
     */
    private static function nguonChuaRoQuyen(callable $the, callable $bai): array
    {
        $chuaRo = fn (Builder $q, string $bang) => $q->where(fn (Builder $w) => $w->whereNull($bang.'.source_id')
            ->orWhereIn($bang.'.source_id', DB::table('content_sources')->whereIn('commercial_use', ['unknown', 'forbidden'])->select('id')));
        $qThe = $chuaRo(self::the(), 'cards');
        $qBai = $chuaRo(self::bai(), 'grammar_lessons');
        $mau = $qThe->clone()->orderBy('id')->limit(self::SO_MAU)->get()->map(fn (stdClass $r) => $the($r))->values()->all();
        $con = self::SO_MAU - count($mau);

        if ($con > 0) {
            $mau = [...$mau, ...$qBai->clone()->orderBy('id')->limit($con)->get()->map(fn (stdClass $r) => $bai($r))->values()->all()];
        }

        return [
            'ma' => 'nguon_chua_ro_quyen',
            'ten' => 'Thẻ và bài ngữ pháp đang hiện từ nguồn chưa rõ quyền, cấm dùng hoặc không ghi nguồn (kiểm ở Sổ giấy phép, trang Nguồn)',
            'so' => $qThe->clone()->count() + $qBai->clone()->count(),
            'mau' => $mau,
        ];
    }

    /**
     * Chuỗi tiếng Việt của nội dung đang xuất bản chưa có dòng bản dịch tiếng Anh (G3 tuần 3). Phải đi hết nội dung nên nhớ 10 phút.
     *
     * @return array{ma: string, ten: string, so: int, mau: list<array{nhan: string, url: string|null}>}
     */
    private static function chuoiChuaDich(): array
    {
        /** @var array{so: int, mau: list<array{nhan: string, url: string|null}>} $kq */
        $kq = Cache::remember(self::KHOA_CHUA_DICH, 600, function (): array {
            $ds = NguonDich::canDich('en');

            return [
                'so' => count($ds),
                'mau' => array_map(fn (array $c) => ['nhan' => Str::limit($c['text'], 80), 'url' => null], array_slice($ds, 0, self::SO_MAU)),
            ];
        });

        return ['ma' => 'chuoi_chua_dich', 'ten' => 'Chuỗi tiếng Việt chưa có bản tiếng Anh', ...$kq];
    }

    /**
     * Một mục: đếm, rồi lấy tối đa SO_MAU dòng đầu (theo khoá chính) làm mẫu.
     *
     * @param  callable(stdClass): array{nhan: string, url: string|null}  $nhan
     * @return array{ma: string, ten: string, so: int, mau: list<array{nhan: string, url: string|null}>}
     */
    private static function muc(string $ma, string $ten, Builder $q, callable $nhan, string $khoa = 'id'): array
    {
        return [
            'ma' => $ma,
            'ten' => $ten,
            'so' => (clone $q)->count(),
            'mau' => $q->orderBy($khoa)->limit(self::SO_MAU)->get()->map(fn (stdClass $r) => $nhan($r))->values()->all(),
        ];
    }

    /**
     * Thẻ động từ không có dạng từ mà bảng động từ cũng không có (G3 tuần 6): những thẻ này không hiện được ba dạng chính.
     *
     * @param  callable(stdClass): array{nhan: string, url: string|null}  $the
     * @return array{ma: string, ten: string, so: int, mau: list<array{nhan: string, url: string|null}>}
     */
    private static function dongTuThieuDang(callable $the): array
    {
        $thieu = [];
        $q = self::the()->whereIn('pos', ['verb', 'sepverb'])->where(fn (Builder $w) => $w->whereNull('forms')->orWhere('forms', ''))
            ->orderBy('id')->select(['id', 'front', 'pos']);

        $q->chunk(500, function ($lo) use (&$thieu): void {
            $co = DongTu::cuaThe($lo->all());

            foreach ($lo as $r) {
                if (! isset($co[(int) $r->id])) {
                    $thieu[] = $r;
                }
            }
        });

        return [
            'ma' => 'dong_tu_thieu_dang',
            'ten' => 'Động từ chưa có dạng (thẻ không có dạng từ, bảng động từ cũng không có)',
            'so' => count($thieu),
            'mau' => array_map($the, array_slice($thieu, 0, self::SO_MAU)),
        ];
    }

    private static function the(): Builder
    {
        return DB::table('cards')->where('lang', NoiDung::LANG)->where('status', 'published')->whereNull('deleted_at')->whereNull('owner_user_id');
    }

    private static function cau(): Builder
    {
        return DB::table('exercises')->join('exercise_sets', 'exercise_sets.id', '=', 'exercises.set_id')
            ->where('exercise_sets.lang', NoiDung::LANG)->where('exercise_sets.status', 'published')->whereNull('exercise_sets.deleted_at')
            ->where('exercises.status', 'published')->whereNull('exercises.deleted_at');
    }

    private static function bo(): Builder
    {
        return DB::table('exercise_sets')->where('lang', NoiDung::LANG)->where('status', 'published')->whereNull('deleted_at');
    }

    /** Số câu đang xuất bản của một bộ (câu con của truy vấn exercise_sets). */
    private static function demCau(): string
    {
        return "SELECT COUNT(*) FROM exercises e WHERE e.set_id = exercise_sets.id AND e.status = 'published' AND e.deleted_at IS NULL";
    }

    private static function bai(): Builder
    {
        return DB::table('grammar_lessons')->where('lang', NoiDung::LANG)->where('status', 'published')->whereNull('deleted_at');
    }

    private static function chuDe(): Builder
    {
        return DB::table('topics')->where('lang', NoiDung::LANG)->where('status', 'published')->whereNull('deleted_at');
    }
}
