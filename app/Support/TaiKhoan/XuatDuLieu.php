<?php

namespace App\Support\TaiKhoan;

use App\Models\DataRequest;
use App\Models\User;
use App\Support\Doc\BaiDoc;
use App\Support\Nghe\BaiNghe;
use App\Support\Nghe\LoiThoai;
use App\Support\Nghe\RutTu;
use App\Support\NoiDung;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Tải dữ liệu của tôi (G3 tuần 8): một file JSON viết dần từng bảng, đọc theo lô để không nạp cả review_logs vào bộ nhớ.
 * Không có id nội bộ, mật khẩu, mã 2FA, địa chỉ IP, endpoint push.
 */
final class XuatDuLieu
{
    public const DANG = 'lernbuch-export-1';

    public const LO = 1000;

    /** Bảng lọc theo user_id; giá trị là các cột bỏ đi (ngoài user_id). */
    public const BANG = [
        'user_settings' => [],
        'user_courses' => [],
        'card_progress' => [],
        'review_logs' => [],
        'study_sessions' => [],
        'user_daily_stats' => [],
        'user_stats' => [],
        'coin_transactions' => [],
        'user_achievements' => [],
        'user_card_notes' => [],
        'search_history' => [],
        'user_lesson_progress' => [],
        'user_block_progress' => [],
        'user_speaking_progress' => [],
        'exercise_runs' => [],
        'user_exercise_stats' => [],
        'writing_submissions' => [],
        'speaking_attempts' => [],
        'exam_attempts' => [],
        'exam_part_results' => [],
        'user_ai_lessons' => [],
        'pronunciation_attempts' => [],
        'consents' => ['ip'],
        'login_events' => ['ip'],
        'user_devices' => ['last_ip'],
        'content_reports' => [],
        'subscriptions' => [],
        'orders' => [],
    ];

    /** Cột của users được đưa ra. */
    public const COT_NGUOI = ['public_id', 'email', 'name', 'username', 'ui_locale', 'timezone', 'birth_date', 'status', 'created_at', 'last_login_at'];

    public static function tenFile(): string
    {
        return 'lernbuch-du-lieu-'.now()->format('Ymd').'.json';
    }

    public static function tai(User $user): StreamedResponse
    {
        $bay = now()->getTimestamp();
        DataRequest::query()->create(['user_id' => $user->id, 'kind' => 'export', 'status' => 'done', 'requested_at' => $bay, 'completed_at' => $bay]);

        return response()->streamDownload(function () use ($user, $bay): void {
            self::viet($user, $bay, function (string $chu): void {
                echo $chu;
            });
        }, self::tenFile(), ['Content-Type' => 'application/json']);
    }

    /** Viết cả file qua $ra (dùng chung cho tải về và test). */
    public static function viet(User $user, int $bay, callable $ra): void
    {
        $ma = fn (mixed $v) => json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
        $nguoi = DB::table('users')->where('id', $user->id)->first(self::COT_NGUOI);

        $ra('{"format":'.$ma(self::DANG).',"exported_at":'.$bay.',"user":'.$ma($nguoi));

        foreach (self::BANG as $bang => $bo) {
            if (! Schema::hasTable($bang)) {
                continue;
            }

            $ra(','.$ma($bang).':[');
            $dau = true;

            foreach (DB::table($bang)->where('user_id', $user->id)->orderBy(self::cotXep($bang))->lazy(self::LO) as $dong) {
                $mang = array_diff_key((array) $dong, array_flip(['user_id', ...$bo]));
                $ra(($dau ? '' : ',').$ma($mang));
                $dau = false;
            }

            $ra(']');
        }

        $ra(',"ai_conversations":[');
        $dau = true;
        foreach (DB::table('ai_conversations')->where('user_id', $user->id)->orderBy('id')->lazy(self::LO) as $cuoc) {
            $mang = array_diff_key((array) $cuoc, array_flip(['user_id']));
            $mang['messages'] = DB::table('ai_messages')->where('conversation_id', $cuoc->id)->orderBy('id')
                ->get(['role', 'content', 'corrections', 'created_at'])->all();
            $ra(($dau ? '' : ',').$ma($mang));
            $dau = false;
        }
        $ra(']');

        $ra(',"support_tickets":[');
        $dau = true;
        foreach (DB::table('support_tickets')->where('user_id', $user->id)->orderBy('id')->lazy(self::LO) as $ve) {
            $mang = array_diff_key((array) $ve, array_flip(['user_id', 'assigned_to', 'created_by', 'updated_by', 'deleted_by']));
            $mang['messages'] = DB::table('support_messages')->where('ticket_id', $ve->id)->orderBy('id')
                ->get(['is_staff', 'body', 'created_at'])->all();
            $ra(($dau ? '' : ',').$ma($mang));
            $dau = false;
        }
        $ra(']');

        $decks = DB::table('decks')->where('owner_type', 'user')->where('owner_id', $user->id)->orderBy('id')->get(['id', 'lang', 'name', 'description', 'visibility', 'created_at']);
        $ra(',"decks":'.$ma($decks->map(function (object $bo): array {
            $mang = (array) $bo;
            $mang['card_ids'] = DB::table('deck_cards')->where('deck_id', $bo->id)->orderBy('sort')->pluck('card_id')->all();

            return $mang;
        })->all()));

        // Thẻ tự viết (G5 tuần 1), kể cả thẻ đã xoá chưa dọn hẳn thì không đưa
        $theRieng = DB::table('cards')->where('owner_user_id', $user->id)->whereNull('deleted_at')->orderBy('id')
            ->get(['id', 'front', 'article', 'forms', 'note', 'created_at', 'extra']);
        $nghia = NoiDung::nghia($theRieng->pluck('id')->map(fn ($v) => (int) $v)->all());
        $viDu = DB::table('card_examples')->whereIn('card_id', $theRieng->pluck('id'))->where('sort', 0)->get(['card_id', 'sentence', 'translations'])->keyBy('card_id');
        $ra(',"own_cards":'.$ma($theRieng->map(fn (object $t): array => [
            ...array_diff_key((array) $t, ['extra' => true]),
            // G5 tuần 4: thẻ AI rút từ bài nghe, chưa sửa
            ...(RutTu::laThe($t->extra) ? ['origin' => 'ai'] : []),
            'meanings' => (object) ($nghia[(int) $t->id] ?? []),
            'example' => isset($viDu[$t->id]) ? ['sentence' => (string) $viDu[$t->id]->sentence, 'translations' => json_decode((string) $viDu[$t->id]->translations, true)] : null,
        ])->all()));

        // Nghe chép chính tả (G5 tuần 3)
        $nghe = DB::table('listening_clips')->where('owner_user_id', $user->id)->whereNull('deleted_at')->orderBy('id')->get(['id', 'title', 'video_id', 'timed', 'created_at']);
        $ra(',"listening_links":'.$ma($nghe->map(fn (object $b): array => [
            'title' => (string) $b->title, 'video_id' => $b->video_id, 'created_at' => (int) $b->created_at,
            'transcript' => LoiThoai::xuat(BaiNghe::cacCau((int) $b->id), (bool) $b->timed),
        ])->all()));
        $tenBai = BaiNghe::xemDuoc($user)->pluck('title', 'id');
        $ra(',"listening_progress":'.$ma(DB::table('listening_progress')->where('user_id', $user->id)->groupBy('clip_id')->orderBy('clip_id')
            ->get(['clip_id', DB::raw('COUNT(*) AS tried'), DB::raw('SUM(passed) AS passed')])
            ->map(fn (object $p): array => ['clip_id' => (int) $p->clip_id, 'title' => $tenBai[$p->clip_id] ?? null, 'tried' => (int) $p->tried, 'passed' => (int) $p->passed])->all()));

        // G5 tuần 5: bài đọc đã đọc và điểm câu hỏi đọc hiểu
        $tenDoc = BaiDoc::thuVien()->pluck('title', 'id');
        $ra(',"reading_progress":'.$ma(DB::table('reading_progress')->where('user_id', $user->id)->orderBy('text_id')
            ->get(['text_id', 'read_at', 'quiz_correct', 'quiz_total', 'quiz_at'])
            ->map(fn (object $p): array => ['text_id' => (int) $p->text_id, 'title' => $tenDoc[$p->text_id] ?? null, 'read_at' => $p->read_at,
                'quiz_correct' => $p->quiz_correct, 'quiz_total' => $p->quiz_total, 'quiz_at' => $p->quiz_at])->all()));

        $ra(',"social_accounts":'.$ma(DB::table('social_accounts')->where('user_id', $user->id)->orderBy('id')->get(['provider', 'email', 'created_at'])->all()));
        $ra(',"push_devices":'.DB::table('push_subscriptions')->where('user_id', $user->id)->count());
        $ra('}');
    }

    /** lazy() cần một cột xếp ổn định: id nếu bảng có, không thì cột đầu của khoá chính. */
    private static function cotXep(string $bang): string
    {
        return Schema::hasColumn($bang, 'id') ? 'id' : match ($bang) {
            'user_daily_stats' => 'day_start',
            'user_settings', 'user_stats' => 'user_id',
            'user_courses' => 'course_id',
            'user_lesson_progress' => 'lesson_id',
            'user_block_progress' => 'block_id',
            'user_speaking_progress' => 'item_id',
            'user_exercise_stats' => 'exercise_id',
            'user_achievements' => 'achievement_id',
            default => 'card_id',
        };
    }
}
