<?php

namespace App\Support\HoTro;

use App\Http\Middleware\KhachXemThu;
use App\Models\SupportMessage;
use App\Models\SupportTicket;
use App\Models\User;
use App\Notifications\TraLoiHoTro;
use App\Support\Ai\TuChoiAi;
use App\Support\Hoc\LapLich;
use App\Support\NhatKy;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use InvalidArgumentException;

/**
 * Trang Liên hệ: người học gửi yêu cầu (tối đa 5 mỗi ngày) và gửi thêm tin; nhân viên tickets.handle trả lời (gửi kèm email),
 * đánh dấu đã xong, đóng, mở lại. Người học không thấy tên nhân viên: tin của nhân viên hiện là "Lernbuch".
 */
final class LienHe
{
    public const LOAI = ['account' => 'Tài khoản', 'content' => 'Nội dung', 'bug' => 'Lỗi của web', 'other' => 'Khác'];

    public const TRANG_THAI = ['open' => 'Đang mở', 'pending' => 'Chờ người học', 'solved' => 'Đã xong', 'closed' => 'Đã đóng'];

    public const MOI_NGAY = 5;

    public const DANH_SACH = 30;

    /** @return list<array<string, mixed>> */
    public static function danhSach(User $user): array
    {
        if (KhachXemThu::la($user)) {
            return [];
        }

        return SupportTicket::query()->where('user_id', $user->id)->whereNull('deleted_at')->orderByDesc('id')->limit(self::DANH_SACH)->get()
            ->map(fn (SupportTicket $t) => self::tomTat($t))->values()->all();
    }

    /** @return array<string, mixed> */
    public static function tomTat(SupportTicket $t): array
    {
        return ['id' => $t->id, 'subject' => $t->subject, 'category' => $t->category, 'status' => $t->status, 'last_reply_at' => $t->last_reply_at, 'created_at' => $t->created_at];
    }

    /** Yêu cầu của chính người học; của người khác hoặc không có thì 404. */
    public static function cua(User $user, int $id): SupportTicket
    {
        return SupportTicket::query()->where('id', $id)->where('user_id', $user->id)->whereNull('deleted_at')->first() ?? abort(404);
    }

    /** @return array<string, mixed> */
    public static function chiTiet(SupportTicket $t): array
    {
        return self::tomTat($t) + [
            'messages' => $t->tin()->get()->map(fn (SupportMessage $m) => ['id' => $m->id, 'is_staff' => $m->is_staff, 'body' => $m->body, 'created_at' => $m->created_at])->values()->all(),
        ];
    }

    /** @param array{subject: string, category: string, body: string} $duLieu */
    public static function gui(User $user, array $duLieu): SupportTicket
    {
        self::khongPhaiKhach($user);
        $homNay = LapLich::dauNgay(now()->getTimestamp(), $user->timezone);

        if (SupportTicket::query()->where('user_id', $user->id)->where('created_at', '>=', $homNay)->count() >= self::MOI_NGAY) {
            throw new TuChoiAi('lien_he_het_luot', 429);
        }

        return DB::transaction(function () use ($user, $duLieu) {
            $t = SupportTicket::query()->create([
                'user_id' => $user->id, 'email' => $user->email, 'subject' => $duLieu['subject'], 'category' => $duLieu['category'],
                'status' => 'open', 'created_by' => $user->id,
            ]);
            SupportMessage::query()->create(['ticket_id' => $t->id, 'author_id' => $user->id, 'is_staff' => false, 'body' => $duLieu['body']]);

            return $t;
        });
    }

    public static function guiThem(User $user, SupportTicket $t, string $noiDung): SupportMessage
    {
        self::khongPhaiKhach($user);

        if ($t->status === 'closed') {
            throw new TuChoiAi('lien_he_da_dong', 422);
        }

        return DB::transaction(function () use ($user, $t, $noiDung) {
            $m = SupportMessage::query()->create(['ticket_id' => $t->id, 'author_id' => $user->id, 'is_staff' => false, 'body' => $noiDung]);
            $t->forceFill(['status' => 'open', 'updated_by' => $user->id])->save();

            return $m;
        });
    }

    /** Nhân viên trả lời: ghi tin, chuyển sang chờ người học, gửi email tới địa chỉ của yêu cầu. */
    public static function traLoi(SupportTicket $t, User $nhanVien, string $noiDung): void
    {
        $noiDung = trim($noiDung);

        if ($noiDung === '') {
            throw new InvalidArgumentException('Cần viết câu trả lời.');
        }

        $truoc = $t->only(['status', 'last_reply_at']);
        DB::transaction(function () use ($t, $nhanVien, $noiDung) {
            SupportMessage::query()->create(['ticket_id' => $t->id, 'author_id' => $nhanVien->id, 'is_staff' => true, 'body' => mb_substr($noiDung, 0, 2000)]);
            $t->forceFill(['status' => 'pending', 'last_reply_at' => now()->getTimestamp(), 'assigned_to' => $nhanVien->id, 'updated_by' => $nhanVien->id])->save();
        });
        // Nhật ký không ghi nội dung thư
        NhatKy::ghi('ho_tro.tra_loi', $t, $truoc, $t->only(['status', 'last_reply_at']));

        $thu = new TraLoiHoTro($t, $noiDung);
        $nguoiHoc = $t->user;

        if ($nguoiHoc !== null && $nguoiHoc->email === $t->email) {
            $nguoiHoc->notify($thu);
        } elseif ($t->email !== null && $t->email !== '') {
            Notification::route('mail', $t->email)->notify($thu);
        }
    }

    public static function doiTrangThai(SupportTicket $t, User $nhanVien, string $trangThai): void
    {
        $viec = ['solved' => 'ho_tro.xong', 'closed' => 'ho_tro.dong', 'open' => 'ho_tro.mo_lai'][$trangThai] ?? null;

        if ($viec === null || $t->status === $trangThai) {
            throw new InvalidArgumentException('Không đổi được sang trạng thái này.');
        }

        $truoc = $t->only(['status']);
        $t->forceFill(['status' => $trangThai, 'updated_by' => $nhanVien->id])->save();
        NhatKy::ghi($viec, $t, $truoc, $t->only(['status']));
    }

    private static function khongPhaiKhach(User $user): void
    {
        if (KhachXemThu::la($user)) {
            throw new TuChoiAi('khach_khong_gui', 403);
        }
    }
}
