<?php

// Ảnh mỗi ngày, bộ ảnh 26/12/2026: nhãn từ được đứng cạnh vật khi đứng ngay trên thì che mất vật (mặt trời, ngôi nhà nhỏ). x, y là
// tâm của vật (trang giới thiệu phóng cận ảnh tại đó); label_x, label_y là chỗ đứng của mép nhãn gần vật, phần còn lại của nhãn toả ra
// xa vật nên nhãn dài hay ảnh nhỏ cũng không che vật. NULL thì nhãn đứng ngay trên vật.
// Chỉ thêm cột và đổi chú thích của cột x, không đổi dữ liệu. schema.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('daily_photo_words', function (Blueprint $table) {
            $table->unsignedTinyInteger('label_x')->nullable()->after('y')->comment('mép nhãn gần vật, phần trăm của ảnh; NULL = nhãn đứng ngay trên vật');
            $table->unsignedTinyInteger('label_y')->nullable()->after('label_x');
        });
        DB::statement("ALTER TABLE daily_photo_words MODIFY x TINYINT UNSIGNED NOT NULL DEFAULT 50 COMMENT 'tâm của vật, phần trăm của ảnh'");
    }

    public function down(): void
    {
        DB::statement("ALTER TABLE daily_photo_words MODIFY x TINYINT UNSIGNED NOT NULL DEFAULT 50 COMMENT 'vị trí nhãn, phần trăm của ảnh'");
        Schema::table('daily_photo_words', function (Blueprint $table) {
            $table->dropColumn(['label_x', 'label_y']);
        });
    }
};
