<?php

namespace App\Console\Commands;

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use App\Support\TaiKhoan\XoaTaiKhoan;
use Illuminate\Console\Command;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Dọn dữ liệu học của tài khoản khách xem thử (trước khi mở beta, sau khi đo tải): xoá theo XoaTaiKhoan::BANG_XOA,
 * kèm bộ thẻ riêng và tin nhắn AI; giữ dòng users để chế độ xem thử vẫn dùng được. --thu chỉ đếm, không xoá.
 * Từ 24/12/2026 khách đủ tính năng tạo được thẻ tự viết và bài nghe riêng: dọn cả hai như XoaTaiKhoan::xoaDuLieu
 * (tests/Feature/DonKhachTest.php canh: sau khi dọn không bảng nào có cột người học còn dòng của khách, trừ bảng giữ).
 */
class DonKhach extends Command
{
    /** Bảng có cột người học mà lệnh này xoá bằng truy vấn riêng, ngoài XoaTaiKhoan::BANG_XOA (test canh danh sách này). */
    public const BANG_RIENG = ['cards', 'listening_clips', 'listening_progress'];

    protected $signature = 'app:don-khach {--thu : Chỉ đếm số dòng sẽ xoá}';

    protected $description = 'Xoá dữ liệu học của tài khoản khách xem thử, giữ tài khoản';

    public function handle(): int
    {
        $khach = User::withTrashed()->where('email', KhachXemThu::EMAIL)->first();

        if ($khach === null) {
            $this->error('Không thấy tài khoản khách xem thử ('.KhachXemThu::EMAIL.'): không dọn gì.');

            return self::FAILURE;
        }

        $thu = (bool) $this->option('thu');
        $dem = [];

        DB::transaction(function () use ($khach, $thu, &$dem): void {
            foreach ($this->bang($khach->id) as $ten => $q) {
                $dem[$ten] = $thu ? $q->count() : $q->delete();
            }
        });

        foreach ($dem as $ten => $so) {
            if ($so > 0) {
                $this->line(sprintf('%-28s %d', $ten, $so));
            }
        }

        $tong = array_sum($dem);
        $this->info(($thu ? 'Thử (chưa xoá): ' : 'Đã xoá: ').$tong.' dòng của tài khoản khách #'.$khach->id.'.');

        return self::SUCCESS;
    }

    /**
     * Truy vấn theo thứ tự xoá: bảng con trước bảng cha.
     *
     * @return array<string, Builder>
     */
    private function bang(int $id): array
    {
        $q = [];

        if (Schema::hasTable('ai_messages')) {
            $q['ai_messages'] = DB::table('ai_messages')->whereIn('conversation_id', DB::table('ai_conversations')->where('user_id', $id)->select('id'));
        }

        $decks = DB::table('decks')->where('owner_type', 'user')->where('owner_id', $id)->select('id');
        $q['deck_cards'] = DB::table('deck_cards')->whereIn('deck_id', $decks);
        $q['decks'] = DB::table('decks')->where('owner_type', 'user')->where('owner_id', $id);

        // Thẻ tự viết: nghĩa, câu ví dụ, chỗ trong bộ thẻ (của ai cũng vậy), rồi tới thẻ
        $the = DB::table('cards')->where('owner_user_id', $id)->select('id');
        $q['card_translations'] = DB::table('card_translations')->whereIn('card_id', $the);
        $q['card_examples'] = DB::table('card_examples')->whereIn('card_id', $the);
        $q['deck_cards (thẻ tự viết)'] = DB::table('deck_cards')->whereIn('card_id', $the)->whereNotIn('deck_id', $decks);
        $q['cards'] = DB::table('cards')->where('owner_user_id', $id);

        // Bài nghe riêng: câu, kết quả chép trên bài đó, kết quả chép của khách ở bài khác, rồi tới bài
        $nghe = DB::table('listening_clips')->where('owner_user_id', $id)->select('id');
        $q['listening_segments'] = DB::table('listening_segments')->whereIn('clip_id', $nghe);
        $q['listening_progress (bài riêng)'] = DB::table('listening_progress')->whereIn('clip_id', $nghe);
        $q['listening_progress'] = DB::table('listening_progress')->where('user_id', $id)->whereNotIn('clip_id', $nghe);
        $q['listening_clips'] = DB::table('listening_clips')->where('owner_user_id', $id);

        foreach (XoaTaiKhoan::BANG_XOA as $bang) {
            if (Schema::hasTable($bang)) {
                $q[$bang] = DB::table($bang)->where('user_id', $id);
            }
        }

        return $q;
    }
}
