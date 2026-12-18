<?php

// Đức–Anh đợt 7a (docs/viec-de-en-dot-7a.md mục 2): bài nghe dựng từ hội thoại và lời thoại của khoá học (mã nhập, giọng đã tạo
// file), câu có người nói và bản dịch, bộ bài tập và khối khoá học trỏ bài nghe. schema.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('listening_clips', function (Blueprint $table) {
            $table->string('code', 24)->charset('ascii')->collation('ascii_bin')->nullable()->after('lang')->comment('mã nhập: mã khối khoá học');
            $table->string('voice', 80)->charset('ascii')->collation('ascii_bin')->nullable()->after('audio_bytes')->comment('giọng đã tạo file');
            $table->unique('code', 'uq_lclips_code');
        });

        Schema::table('listening_segments', function (Blueprint $table) {
            $table->string('speaker', 60)->nullable()->after('text');
            $table->string('translation', 400)->nullable()->after('speaker');
        });

        Schema::table('exercise_sets', function (Blueprint $table) {
            $table->unsignedBigInteger('clip_id')->nullable()->after('script')->comment('bài nghe của bộ');
            $table->index('clip_id', 'ix_exsets_clip');
        });

        Schema::table('course_blocks', function (Blueprint $table) {
            $table->unsignedBigInteger('clip_id')->nullable()->after('topic_id');
            $table->index('clip_id', 'ix_cblocks_clip');
        });
    }

    public function down(): void
    {
        Schema::table('course_blocks', function (Blueprint $table) {
            $table->dropIndex('ix_cblocks_clip');
            $table->dropColumn('clip_id');
        });

        Schema::table('exercise_sets', function (Blueprint $table) {
            $table->dropIndex('ix_exsets_clip');
            $table->dropColumn('clip_id');
        });

        Schema::table('listening_segments', function (Blueprint $table) {
            $table->dropColumn(['speaker', 'translation']);
        });

        Schema::table('listening_clips', function (Blueprint $table) {
            $table->dropUnique('uq_lclips_code');
            $table->dropColumn(['code', 'voice']);
        });
    }
};
