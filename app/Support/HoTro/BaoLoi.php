<?php

namespace App\Support\HoTro;

use App\Http\Middleware\KhachXemThu;
use App\Models\ContentReport;
use App\Models\User;
use App\Support\Ai\TuChoiAi;
use App\Support\Hoc\LapLich;
use App\Support\LuyenTap\BaiTap;
use App\Support\LuyenTap\DongTu;
use App\Support\LuyenTap\NguPhap;
use App\Support\NhatKy;
use App\Support\NoiDung;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

/**
 * Báo lỗi nội dung: người học gửi (tối đa 10 mỗi ngày theo múi giờ của họ), nhân viên reports.handle xử lý.
 * Trạng thái: open (đang mở) → accepted (đã nhận) → fixed (đã sửa) hoặc rejected (từ chối); mở lại về open.
 */
final class BaoLoi
{
    public const LOAI = ['card' => 'Thẻ', 'card_example' => 'Câu ví dụ', 'exercise' => 'Câu bài tập', 'grammar_lesson' => 'Bài ngữ pháp', 'verb' => 'Động từ', 'card_ai' => 'Lời giải thích AI'];

    public const LY_DO = ['wrong_meaning' => 'Sai nghĩa', 'typo' => 'Lỗi chính tả', 'audio' => 'Âm thanh', 'grammar' => 'Ngữ pháp', 'other' => 'Khác'];

    public const TRANG_THAI = ['open' => 'Đang mở', 'accepted' => 'Đã nhận', 'fixed' => 'Đã sửa', 'rejected' => 'Từ chối'];

    public const MOI_NGAY = 10;

    /** Mục người học đang xem được không (cùng cách lọc với app). */
    public static function coThe(User $user, string $loai, int $ma): bool
    {
        return match ($loai) {
            // Thẻ tự viết (G5 tuần 1) không báo lỗi nội dung: như thẻ không có
            'card' => NoiDung::cacThe($user)->whereNull('cards.owner_user_id')->where('cards.id', $ma)->exists(),
            'card_example' => ($the = DB::table('card_examples')->where('id', $ma)->value('card_id')) !== null
                && NoiDung::cacThe($user)->whereNull('cards.owner_user_id')->where('cards.id', (int) $the)->exists(),
            // Lời giải thích từ do AI viết, đã lưu cho mọi người (card_ai_explanations)
            'card_ai' => ($the = DB::table('card_ai_explanations')->where('id', $ma)->value('card_id')) !== null
                && NoiDung::cacThe($user)->whereNull('cards.owner_user_id')->where('cards.id', (int) $the)->exists(),
            'exercise' => BaiTap::cacCau()->where('exercises.id', $ma)->exists(),
            'grammar_lesson' => NguPhap::cacBai()->where('id', $ma)->exists(),
            'verb' => DongTu::cacDongTu()->where('id', $ma)->exists(),
            default => false,
        };
    }

    /** @param array{target_type: string, target_id: int, reason: string, message: ?string} $duLieu */
    public static function gui(User $user, array $duLieu): ContentReport
    {
        if (KhachXemThu::hanChe($user)) {
            throw new TuChoiAi('khach_khong_gui', 403);
        }

        if (! self::coThe($user, $duLieu['target_type'], $duLieu['target_id'])) {
            abort(404);
        }

        $homNay = LapLich::dauNgay(now()->getTimestamp(), $user->timezone);

        if (ContentReport::query()->where('user_id', $user->id)->where('created_at', '>=', $homNay)->count() >= self::MOI_NGAY) {
            throw new TuChoiAi('bao_loi_het_luot', 429);
        }

        return ContentReport::query()->create($duLieu + ['user_id' => $user->id, 'created_by' => $user->id, 'status' => 'open']);
    }

    /** Chữ rút gọn của mục bị báo (60 ký tự); null khi mục không còn. */
    public static function tenMuc(string $loai, int $ma): ?string
    {
        $chu = match ($loai) {
            'card' => DB::table('cards')->where('id', $ma)->value('front'),
            'card_example' => DB::table('card_examples')->where('id', $ma)->value('sentence'),
            'card_ai' => DB::table('card_ai_explanations')->join('cards', 'cards.id', '=', 'card_ai_explanations.card_id')->where('card_ai_explanations.id', $ma)->value('cards.front'),
            'exercise' => DB::table('exercises')->where('id', $ma)->value('prompt'),
            'grammar_lesson' => DB::table('grammar_lessons')->where('id', $ma)->value('title'),
            'verb' => DB::table('verbs')->where('id', $ma)->value('infinitive'),
            default => null,
        };

        return $chu === null ? null : mb_strimwidth(str_replace('**', '', (string) $chu), 0, 60, '…');
    }

    /**
     * Trang sửa trong quản trị: [resource, mã bản ghi] (câu ví dụ mở thẻ của nó, câu bài tập mở bộ bài của nó); null khi mục không còn.
     *
     * @return array{0: string, 1: int}|null
     */
    public static function noiSua(string $loai, int $ma): ?array
    {
        return match ($loai) {
            'card' => DB::table('cards')->where('id', $ma)->exists() ? ['the', $ma] : null,
            'card_example' => ($the = DB::table('card_examples')->where('id', $ma)->value('card_id')) !== null ? ['the', (int) $the] : null,
            'card_ai' => DB::table('card_ai_explanations')->where('id', $ma)->exists() ? ['giai-thich-ai', $ma] : null,
            'exercise' => ($bo = DB::table('exercises')->where('id', $ma)->value('set_id')) !== null ? ['bai-tap', (int) $bo] : null,
            'grammar_lesson' => DB::table('grammar_lessons')->where('id', $ma)->exists() ? ['ngu-phap', $ma] : null,
            'verb' => DB::table('verbs')->where('id', $ma)->exists() ? ['dong-tu', $ma] : null,
            default => null,
        };
    }

    public static function nhan(ContentReport $r, User $nhanVien): void
    {
        if ($r->status !== 'open') {
            throw new InvalidArgumentException('Chỉ nhận được báo lỗi đang mở.');
        }

        self::doi($r, 'bao_loi.nhan', ['status' => 'accepted', 'assigned_to' => $nhanVien->id, 'updated_by' => $nhanVien->id]);
    }

    public static function daSua(ContentReport $r, User $nhanVien, ?string $ghiChu): void
    {
        if (! in_array($r->status, ['open', 'accepted'], true)) {
            throw new InvalidArgumentException('Báo lỗi này đã xử lý xong.');
        }

        self::doi($r, 'bao_loi.da_sua', [
            'status' => 'fixed', 'resolution' => self::ghiChu($ghiChu), 'handled_at' => now()->getTimestamp(),
            'assigned_to' => $r->assigned_to ?? $nhanVien->id, 'updated_by' => $nhanVien->id,
        ]);
    }

    public static function tuChoi(ContentReport $r, User $nhanVien, string $ghiChu): void
    {
        if (! in_array($r->status, ['open', 'accepted'], true)) {
            throw new InvalidArgumentException('Báo lỗi này đã xử lý xong.');
        }

        if (self::ghiChu($ghiChu) === null) {
            throw new InvalidArgumentException('Cần ghi lý do từ chối.');
        }

        self::doi($r, 'bao_loi.tu_choi', [
            'status' => 'rejected', 'resolution' => self::ghiChu($ghiChu), 'handled_at' => now()->getTimestamp(),
            'assigned_to' => $r->assigned_to ?? $nhanVien->id, 'updated_by' => $nhanVien->id,
        ]);
    }

    public static function moLai(ContentReport $r, User $nhanVien): void
    {
        if (! in_array($r->status, ['fixed', 'rejected'], true)) {
            throw new InvalidArgumentException('Chỉ mở lại được báo lỗi đã xử lý xong.');
        }

        self::doi($r, 'bao_loi.mo_lai', ['status' => 'open', 'handled_at' => null, 'updated_by' => $nhanVien->id]);
    }

    private static function ghiChu(?string $chu): ?string
    {
        $chu = trim((string) $chu);

        return $chu === '' ? null : mb_substr($chu, 0, 500);
    }

    /** @param array<string, mixed> $sau */
    private static function doi(ContentReport $r, string $viec, array $sau): void
    {
        $truoc = $r->only(array_keys($sau));
        $r->forceFill($sau)->save();
        NhatKy::ghi($viec, $r, $truoc, $r->only(array_keys($sau)));
    }
}
