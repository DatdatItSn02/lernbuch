<?php

// Giao diện L, đợt 10 (docs/viec-giao-dien-l-dot-10.md mục 1.2): tên huy hiệu theo leo núi thay cho trồng cây.
// Chỉ đổi dữ liệu (name_vi, và mô tả của mastered_100); database/sql/seed.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /** @var array<string, array{string, string}> mã → [tên mới, tên cũ] */
    private const TEN = [
        'first_session' => ['Bước đầu tiên', 'Gieo hạt'],
        'streak_7' => ['Một tuần trên đường', 'Một tuần tưới cây'],
        'streak_30' => ['Một tháng không nghỉ', 'Vườn xanh'],
        'streak_100' => ['Trăm ngày leo núi', 'Cây cổ thụ'],
        'mastered_100' => ['Trăm từ lên đỉnh', 'Mùa gặt đầu'],
        'seen_100' => ['Trăm bước đầu', 'Trăm hạt giống'],
        'seen_500' => ['Năm trăm bước', 'Luống đầy'],
        'seen_1000' => ['Nghìn bước chân', 'Nghìn mầm xanh'],
        'goal_7' => ['Bảy ngày tới đích', 'Bảy ngày đủ nước'],
        'exercises_100' => ['Vững bước', 'Tay làm vườn'],
    ];

    private const MO_TA = ['100 thẻ lên tới Đỉnh núi', '100 thẻ đạt mức Thành thạo'];

    public function up(): void
    {
        $this->doi(0);
    }

    public function down(): void
    {
        $this->doi(1);
    }

    private function doi(int $i): void
    {
        $bay = now()->getTimestamp();

        foreach (self::TEN as $ma => $ten) {
            DB::table('achievements')->where('code', $ma)->update(['name_vi' => $ten[$i], 'updated_at' => $bay]);
        }

        DB::table('achievements')->where('code', 'mastered_100')->update(['description_vi' => self::MO_TA[$i]]);
    }
};
