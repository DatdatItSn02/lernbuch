<?php

// Đức–Anh đợt 7b (docs/viec-de-en-dot-7b.md mục 2): bài nghe kiểu tts đọc lời thoại bằng giọng có sẵn của máy người học.
// Chỉ đổi chú thích của cột kind; schema.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement("ALTER TABLE listening_clips MODIFY kind VARCHAR(10) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT 'file, youtube, tts'");
    }

    public function down(): void
    {
        DB::statement("ALTER TABLE listening_clips MODIFY kind VARCHAR(10) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT 'file, youtube'");
    }
};
