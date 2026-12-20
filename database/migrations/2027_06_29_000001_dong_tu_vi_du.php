<?php

// Đức–Anh đợt 11 (docs/viec-de-en-dot-11.md mục 2): câu ví dụ, ghi chú ngữ pháp và mẫu giới từ của động từ (gói cum-tu).
// Chỉ thêm cột, không đổi dữ liệu. schema.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('verbs', function (Blueprint $table) {
            $table->json('extra')->nullable()->after('conjugation')->comment('câu ví dụ, ghi chú ngữ pháp, mẫu giới từ');
        });
    }

    public function down(): void
    {
        Schema::table('verbs', function (Blueprint $table) {
            $table->dropColumn('extra');
        });
    }
};
