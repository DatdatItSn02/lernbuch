<?php

// Đức–Anh đợt 3: khối khoá học người học đã xong (docs/viec-de-en-dot-3.md mục 2). Bảng theo người học như
// user_lesson_progress: không cột audit. schema.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_block_progress', function (Blueprint $table) {
            $table->unsignedBigInteger('user_id');
            $table->unsignedInteger('block_id');
            $table->unsignedSmallInteger('chapter_id')->comment('chép từ khối, để đếm theo chương');
            $table->unsignedInteger('done_at');
            $table->primary(['user_id', 'block_id']);
            $table->index('block_id', 'ix_ubp_block');
            $table->index('chapter_id', 'ix_ubp_chapter');
            $table->comment('Khối khoá học đã xong');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_block_progress');
    }
};
