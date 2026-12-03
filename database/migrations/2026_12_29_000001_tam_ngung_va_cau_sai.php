<?php

// G3 tuần 5: tạm ngưng một thẻ (card_progress.suspended_at) và bỏ một câu khỏi sổ tay câu sai (user_exercise_stats.dismissed_at).
// Chỉ thêm cột. schema.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('card_progress', function (Blueprint $table) {
            $table->unsignedInteger('suspended_at')->nullable()->after('difficulty')->comment('khác NULL = đang tạm ngưng');
        });

        Schema::table('user_exercise_stats', function (Blueprint $table) {
            $table->unsignedInteger('dismissed_at')->nullable()->after('last_at')->comment('người học bấm Đã hiểu; về NULL khi lại sai');
        });
    }

    public function down(): void
    {
        Schema::table('card_progress', fn (Blueprint $table) => $table->dropColumn('suspended_at'));
        Schema::table('user_exercise_stats', fn (Blueprint $table) => $table->dropColumn('dismissed_at'));
    }
};
