<?php

// G4 tuần 1: gói của nội dung. Thêm access_tier cho bài nghe thư viện và module lộ trình; bốn cột access_tier của G5 nay đã áp
// (sửa chú thích). Không đổi dữ liệu. schema.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const BANG_G5 = ['reading_texts', 'writing_tasks', 'speaking_tasks', 'exam_sets'];

    public function up(): void
    {
        Schema::table('listening_clips', function (Blueprint $table) {
            $table->unsignedTinyInteger('access_tier')->default(2)->after('level')->comment('như grammar_lessons; chỉ tính với bài thư viện');
        });
        Schema::table('path_modules', function (Blueprint $table) {
            $table->unsignedTinyInteger('access_tier')->default(2)->after('level')->comment('như grammar_lessons');
        });

        foreach (self::BANG_G5 as $bang) {
            Schema::table($bang, function (Blueprint $table) {
                $table->unsignedTinyInteger('access_tier')->default(2)->comment('như grammar_lessons')->change();
            });
        }
    }

    public function down(): void
    {
        foreach (self::BANG_G5 as $bang) {
            Schema::table($bang, function (Blueprint $table) {
                $table->unsignedTinyInteger('access_tier')->default(2)->comment('như grammar_lessons; chưa áp')->change();
            });
        }

        Schema::table('path_modules', fn (Blueprint $table) => $table->dropColumn('access_tier'));
        Schema::table('listening_clips', fn (Blueprint $table) => $table->dropColumn('access_tier'));
    }
};
