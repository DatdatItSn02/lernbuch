<?php

// Lộ trình học đợt 1b (docs/viec-lo-trinh-hoc-dot-1b.md mục 2): quản trị chọn chương mở hay khoá với gói dưới bậc access_tier.
// Chỉ thêm cột, không đổi dữ liệu (null = luật cũ theo quyền lợi levels). schema.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('course_chapters', function (Blueprint $table) {
            $table->unsignedTinyInteger('free_access')->nullable()->after('access_tier')
                ->comment('gói dưới bậc access_tier: null theo quyền lợi levels của gói, 1 mở, 0 khoá');
        });
    }

    public function down(): void
    {
        Schema::table('course_chapters', function (Blueprint $table) {
            $table->dropColumn('free_access');
        });
    }
};
