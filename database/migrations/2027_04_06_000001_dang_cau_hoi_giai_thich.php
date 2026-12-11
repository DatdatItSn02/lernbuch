<?php

// Việc từ, nghe, đọc (docs/viec-tu-nghe-doc.md mục 1): reading_questions thêm type (choice, tfn, order, gap) và items;
// dòng cũ thành choice nhờ giá trị mặc định. Ghi lời giải thích mẫu (card_translations.note) cho hai thẻ hệ thống nếu có:
// chỉ ghi khi dòng nghĩa tiếng đó có và note đang trống. Không đổi dữ liệu người học. schema.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Lời giải thích mẫu: mặt trước thẻ => [tiếng => lời]. */
    public const MAU = [
        'aufstehen' => [
            'vi' => 'Động từ tách: "auf" (lên) + "stehen" (đứng). Khi chia, "auf" ra cuối câu: Ich stehe um 7 Uhr auf. Khác "aufwachen" là thức giấc, chưa chắc đã ra khỏi giường.',
            'en' => 'Separable verb: "auf" (up) + "stehen" (stand). The prefix goes to the end: Ich stehe um 7 Uhr auf. "aufwachen" only means to wake up, not to get out of bed.',
        ],
        'der Tisch' => [
            'vi' => 'Bàn nói chung. Bàn làm việc là "der Schreibtisch", bàn ăn là "der Esstisch". "am Tisch sitzen" là ngồi ở bàn, "auf dem Tisch" là ở trên mặt bàn.',
            'en' => 'Any table. A desk is "der Schreibtisch", a dining table "der Esstisch". "am Tisch sitzen" is to sit at the table, "auf dem Tisch" is on top of it.',
        ],
    ];

    public function up(): void
    {
        Schema::table('reading_questions', function (Blueprint $table) {
            $table->string('type', 10)->charset('ascii')->collation('ascii_bin')->default('choice')->after('kind')
                ->comment('choice (chọn đáp án), tfn (đúng, sai, không có), order (sắp xếp câu), gap (điền từ)');
            $table->json('items')->nullable()->after('distractors')->comment('order: các câu theo đúng thứ tự; gap: đáp án khác cũng nhận');
        });

        self::ghiMau();
    }

    /** Ghi lời mẫu cho thẻ hệ thống đã xuất bản; trả số dòng đã ghi. */
    public static function ghiMau(): int
    {
        $so = 0;
        $bay = time();

        foreach (self::MAU as $front => $loi) {
            $id = DB::table('cards')->whereNull('owner_user_id')->whereNull('deleted_at')->where('status', 'published')
                ->where('front', $front)->orderBy('id')->value('id');

            if ($id === null) {
                continue;
            }

            foreach ($loi as $tieng => $chu) {
                $so += DB::table('card_translations')->where('card_id', $id)->where('lang', $tieng)
                    ->where(fn ($q) => $q->whereNull('note')->orWhere('note', ''))
                    ->update(['note' => $chu, 'updated_at' => $bay]);
            }
        }

        return $so;
    }

    public function down(): void
    {
        // Không xoá lời mẫu: cột note có từ trước, lời có thể đã được sửa tay
        Schema::table('reading_questions', fn (Blueprint $table) => $table->dropColumn(['type', 'items']));
    }
};
