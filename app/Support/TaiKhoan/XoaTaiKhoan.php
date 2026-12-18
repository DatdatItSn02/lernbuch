<?php

namespace App\Support\TaiKhoan;

use App\Models\DataRequest;
use App\Models\User;
use App\Notifications\XoaTaiKhoanDaNhan;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Throwable;

/**
 * Xoá tài khoản (G3 tuần 8): người học xin xoá → tài khoản khoá ngay (status pending_deletion), có thư để huỷ;
 * sau config('phap_ly.cho_xoa_ngay') ngày lệnh app:xoa-tai-khoan xoá dữ liệu học và ẩn danh dòng users.
 * Sổ sách (đơn hàng, đồng ý, yêu cầu dữ liệu, nhật ký, hỗ trợ) giữ lại, trỏ tới dòng users đã ẩn danh.
 */
final class XoaTaiKhoan
{
    public const CHO_XOA = 'pending_deletion';

    /** Bảng xoá theo user_id. ai_messages, decks, deck_cards, password_reset_tokens, personal_access_tokens xoá riêng. */
    public const BANG_XOA = [
        'user_settings', 'social_accounts', 'user_devices', 'login_events', 'user_card_notes', 'search_history', 'user_courses',
        'card_progress', 'review_logs', 'study_sessions', 'user_daily_stats', 'user_stats', 'coin_transactions', 'user_lesson_progress', 'user_block_progress', 'user_speaking_progress',
        'exercise_runs', 'user_exercise_stats', 'writing_submissions', 'speaking_attempts', 'ai_requests', 'ai_conversations', 'user_ai_lessons',
        'pronunciation_attempts', 'user_achievements', 'leaderboard_weeks', 'push_subscriptions', 'organization_members',
        'classroom_members', 'assignment_progress', 'sessions', 'reading_progress', 'exam_attempts', 'exam_part_results',
    ];

    /** Bảng giữ lại (sổ sách, bằng chứng, việc của nhân viên): chỉ để test và tài liệu đối chiếu. */
    public const BANG_GIU = [
        'consents', 'data_requests', 'subscriptions', 'orders', 'coupon_redemptions', 'audit_logs', 'content_reports',
        'support_tickets', 'support_messages', 'content_revisions', 'content_imports',
    ];

    public static function soNgayCho(): int
    {
        return max(1, (int) config('phap_ly.cho_xoa_ngay'));
    }

    /** Người học xin xoá. Trả mốc sẽ xoá hẳn (Unix). Gửi thư có đường dẫn huỷ. */
    public static function yeuCau(User $user): int
    {
        $bay = now()->getTimestamp();
        $han = now()->addDays(self::soNgayCho())->getTimestamp();

        DB::transaction(function () use ($user, $bay, $han): void {
            $user->forceFill(['status' => self::CHO_XOA, 'deletion_requested_at' => $bay])->saveQuietly();

            // Yêu cầu cũ còn treo (không nên có) thì huỷ để mỗi người chỉ có một yêu cầu đang chờ
            DataRequest::query()->where('user_id', $user->id)->where('kind', 'delete')->where('status', 'pending')->update(['status' => 'canceled']);
            DataRequest::query()->create(['user_id' => $user->id, 'kind' => 'delete', 'status' => 'pending', 'requested_at' => $bay, 'due_at' => $han]);

            DB::table('push_subscriptions')->where('user_id', $user->id)->delete();
            self::xoaPhien($user);
            self::ghiNhatKy('tai_khoan.xin_xoa', $user, $user->id, ['due_at' => $han]);
        });

        $user->notify(new XoaTaiKhoanDaNhan($han));

        return $han;
    }

    public static function duongHuy(User $user, int $han): string
    {
        // Truyền mốc dạng thời điểm: số nguyên sẽ bị hiểu là số giây tính từ bây giờ
        return URL::temporarySignedRoute('tai-khoan.huy-xoa', CarbonImmutable::createFromTimestamp($han), ['user' => $user->id]);
    }

    /** Còn yêu cầu xoá đang chờ cho người này không. */
    public static function dangCho(User $user): bool
    {
        return $user->status === self::CHO_XOA
            && DataRequest::query()->where('user_id', $user->id)->where('kind', 'delete')->where('status', 'pending')->exists();
    }

    /** Huỷ từ đường dẫn trong thư. Trả false khi không còn gì để huỷ. */
    public static function huy(User $user): bool
    {
        return DB::transaction(function () use ($user): bool {
            $user = User::query()->lockForUpdate()->find($user->id);

            if (! $user instanceof User || ! self::dangCho($user)) {
                return false;
            }

            $user->forceFill(['status' => 'active', 'deletion_requested_at' => null])->saveQuietly();
            DataRequest::query()->where('user_id', $user->id)->where('kind', 'delete')->where('status', 'pending')
                ->update(['status' => 'canceled', 'completed_at' => now()->getTimestamp()]);
            self::ghiNhatKy('tai_khoan.huy_xoa', $user, $user->id);

            return true;
        });
    }

    /**
     * Xoá hẳn các yêu cầu đã tới hạn. $thu = chỉ đếm.
     *
     * @return array{nguoi: int, loi: int, bang: array<string, int>}
     */
    public static function xoaToiHan(bool $thu = false): array
    {
        $ketQua = ['nguoi' => 0, 'loi' => 0, 'bang' => []];
        $yeuCau = DataRequest::query()->where('kind', 'delete')->where('status', 'pending')
            ->where('due_at', '<=', now()->getTimestamp())->orderBy('id')->get();

        foreach ($yeuCau as $dong) {
            $user = User::query()->find($dong->user_id);

            if (! $user instanceof User || $user->status !== self::CHO_XOA) {
                continue;
            }

            if ($thu) {
                $ketQua['nguoi']++;

                continue;
            }

            try {
                $dem = DB::transaction(function () use ($dong, $user): array {
                    $dong->update(['status' => 'processing']);
                    $dem = self::xoaDuLieu($user);
                    $dong->update(['status' => 'done', 'completed_at' => now()->getTimestamp()]);

                    return $dem;
                });

                foreach ($dem as $bang => $so) {
                    $ketQua['bang'][$bang] = ($ketQua['bang'][$bang] ?? 0) + $so;
                }
                $ketQua['nguoi']++;
                self::ghiNhatKy('tai_khoan.da_xoa', $user, null);
            } catch (Throwable $e) {
                $ketQua['loi']++;
                $dong->refresh();
                if ($dong->status !== 'pending') {
                    $dong->update(['status' => 'pending']);
                }
                Log::error('Xoá tài khoản không được, lần sau thử lại', ['user_id' => $user->id, 'loi' => $e->getMessage()]);
            }
        }

        return $ketQua;
    }

    /** @return array<string, int> số dòng đã xoá theo bảng */
    public static function xoaDuLieu(User $user): array
    {
        $dem = [];
        $id = $user->id;

        if (Schema::hasTable('ai_messages')) {
            $dem['ai_messages'] = DB::table('ai_messages')
                ->whereIn('conversation_id', DB::table('ai_conversations')->where('user_id', $id)->select('id'))->delete();
        }

        $dem = [...$dem, ...self::xoaBoVaTheRieng((int) $id)];

        // Nghe chép chính tả (G5 tuần 3): đường dẫn riêng, câu của chúng, kết quả chép của người này
        $nghe = DB::table('listening_clips')->where('owner_user_id', $id)->pluck('id');
        DB::table('listening_segments')->whereIn('clip_id', $nghe)->delete();
        DB::table('listening_progress')->whereIn('clip_id', $nghe)->delete();
        $dem['listening_progress'] = DB::table('listening_progress')->where('user_id', $id)->delete();
        $dem['listening_clips'] = DB::table('listening_clips')->whereIn('id', $nghe)->delete();
        // Phụ đề video (G5 tuần 4) dùng chung cho mọi người: giữ dòng, bỏ người đã bấm
        DB::table('video_subtitles')->where('created_by', $id)->update(['created_by' => null]);

        foreach (self::BANG_XOA as $bang) {
            if (Schema::hasTable($bang)) {
                $dem[$bang] = DB::table($bang)->where('user_id', $id)->delete();
            }
        }

        $dem['password_reset_tokens'] = DB::table('password_reset_tokens')->where('email', $user->email)->delete();

        if (Schema::hasTable('personal_access_tokens')) {
            $dem['personal_access_tokens'] = DB::table('personal_access_tokens')
                ->where('tokenable_type', $user->getMorphClass())->where('tokenable_id', $id)->delete();
        }

        DB::table('users')->where('id', $id)->update([
            'email' => 'da-xoa-'.$id.'@lernbuch.invalid',
            'name' => 'Đã xoá',
            'username' => null,
            'avatar_path' => null,
            'birth_date' => null,
            'password' => null,
            'two_factor_secret' => null,
            'two_factor_recovery_codes' => null,
            'two_factor_confirmed_at' => null,
            'remember_token' => null,
            'referral_code' => null,
            'deleted_at' => now()->getTimestamp(),
            'updated_at' => now()->getTimestamp(),
        ]);

        return array_filter($dem, fn (int $so) => $so > 0);
    }

    private static function xoaPhien(User $user): void
    {
        if (Schema::hasTable('sessions')) {
            DB::table('sessions')->where('user_id', $user->id)->delete();
        }

        if (Schema::hasTable('personal_access_tokens')) {
            DB::table('personal_access_tokens')->where('tokenable_type', $user->getMorphClass())->where('tokenable_id', $user->id)->delete();
        }
    }

    /**
     * NhatKy chỉ ghi việc của nhân viên; việc người học tự làm với tài khoản của mình ghi thẳng vào audit_logs.
     *
     * @param  array<string, mixed>  $sau
     */
    private static function ghiNhatKy(string $viec, User $user, ?int $nguoiLam, array $sau = []): void
    {
        $ip = request()->ip();

        DB::table('audit_logs')->insert([
            'actor_id' => $nguoiLam,
            'action' => $viec,
            'subject_type' => $user->getMorphClass(),
            'subject_id' => $user->id,
            'changes' => $sau === [] ? null : json_encode(['before' => [], 'after' => $sau]),
            'ip' => $ip !== null ? (@inet_pton($ip) ?: null) : null,
            'user_agent' => Str::limit((string) request()->userAgent(), 255, ''),
            'created_at' => now()->getTimestamp(),
        ]);
    }

    /**
     * Xoá hẳn bộ thẻ tự tạo, thẻ tự viết (G5 tuần 1) cùng nghĩa, câu ví dụ của chúng. Dùng khi xoá tài khoản và khi
     * NguoiHocThuSeeder đặt lại tài khoản thử. Trả về số dòng đã xoá theo bảng.
     *
     * @return array{deck_cards: int, decks: int, cards: int}
     */
    public static function xoaBoVaTheRieng(int $id): array
    {
        $decks = DB::table('decks')->where('owner_type', 'user')->where('owner_id', $id)->pluck('id');
        $dem = ['deck_cards' => DB::table('deck_cards')->whereIn('deck_id', $decks)->delete()];
        $dem['decks'] = DB::table('decks')->whereIn('id', $decks)->delete();

        $theRieng = DB::table('cards')->where('owner_user_id', $id)->pluck('id');
        DB::table('card_translations')->whereIn('card_id', $theRieng)->delete();
        DB::table('card_examples')->whereIn('card_id', $theRieng)->delete();
        DB::table('deck_cards')->whereIn('card_id', $theRieng)->delete();
        $dem['cards'] = DB::table('cards')->whereIn('id', $theRieng)->delete();

        return $dem;
    }
}
