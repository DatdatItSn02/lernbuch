<?php

// Đức–Anh đợt 2 (docs/viec-de-en-dot-2.md, A): khoá học theo chương. course_chapters (chương K01…K72), course_sections
// (phần: tổng quan, bài A/B/C, phát âm, văn hoá, kỹ năng, tự kiểm), course_blocks (khối: thân markdown, trỏ bài ngữ pháp,
// bộ bài, chủ đề). exercise_sets thêm context (đoạn ngữ cảnh chung) và script (lời thoại bài nghe). Chỉ thêm, không đổi
// dữ liệu. schema.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('course_chapters', function (Blueprint $table) {
            $table->smallIncrements('id');
            $table->unsignedInteger('course_id');
            $table->string('code', 16)->charset('ascii')->collation('ascii_bin')->comment('K01');
            $table->unsignedTinyInteger('level')->comment('1–6 = A1–C2');
            $table->string('sublevel', 8)->charset('ascii')->collation('ascii_bin')->nullable()->comment('A1.1');
            $table->string('title_de', 200);
            $table->string('title_en', 200)->nullable();
            $table->string('title_vi', 200)->nullable();
            $table->unsignedTinyInteger('hours')->nullable();
            $table->unsignedInteger('topic_id')->nullable()->comment('chủ đề từ vựng của chương');
            $table->unsignedSmallInteger('grammar_chapter_id')->nullable();
            $table->json('meta')->nullable()->comment('goethe, grammar, topics, theme, routes');
            $table->unsignedTinyInteger('access_tier')->default(2)->comment('0 khách, 1 Free, 2 Premium');
            $table->string('status', 20)->charset('ascii')->collation('ascii_bin')->default('draft');
            $table->unsignedSmallInteger('source_id')->nullable();
            $table->integer('sort')->default(0);
            $table->unsignedInteger('published_at')->nullable();
            $table->unsignedInteger('created_at')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedInteger('updated_at')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->unsignedInteger('deleted_at')->nullable();
            $table->unsignedBigInteger('deleted_by')->nullable();
            $table->unique(['course_id', 'code'], 'uq_course_chapters');
            $table->index(['course_id', 'status', 'level', 'sort'], 'ix_cchapters_browse');
            $table->index('topic_id', 'ix_cchapters_topic');
            $table->index('grammar_chapter_id', 'ix_cchapters_gchapter');
            $table->index('source_id', 'ix_cchapters_source');
            $table->index('created_by', 'ix_cchapters_created_by');
            $table->index('updated_by', 'ix_cchapters_updated_by');
            $table->index('deleted_by', 'ix_cchapters_deleted_by');
            $table->comment('Chương của khoá học');
        });

        Schema::create('course_sections', function (Blueprint $table) {
            $table->increments('id');
            $table->unsignedSmallInteger('chapter_id');
            $table->string('code', 16)->charset('ascii')->collation('ascii_bin')->comment('K01.S01');
            $table->string('kind', 16)->charset('ascii')->collation('ascii_bin')->comment('overview, lesson, pronunciation, culture, skills, selftest');
            $table->string('lesson_code', 8)->charset('ascii')->collation('ascii_bin')->nullable()->comment('K01A');
            $table->string('title_de', 200);
            $table->string('title_en', 200)->nullable();
            $table->text('intro')->nullable()->comment('markdown');
            $table->unsignedInteger('topic_id')->nullable();
            $table->smallInteger('sort')->default(0);
            $table->unsignedInteger('created_at')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedInteger('updated_at')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->unsignedInteger('deleted_at')->nullable();
            $table->unsignedBigInteger('deleted_by')->nullable();
            $table->unique(['chapter_id', 'code'], 'uq_course_sections');
            $table->index('topic_id', 'ix_csections_topic');
            $table->index('created_by', 'ix_csections_created_by');
            $table->index('updated_by', 'ix_csections_updated_by');
            $table->index('deleted_by', 'ix_csections_deleted_by');
            $table->comment('Phần của chương khoá học');
        });

        Schema::create('course_blocks', function (Blueprint $table) {
            $table->increments('id');
            $table->unsignedSmallInteger('chapter_id');
            $table->unsignedInteger('section_id');
            $table->string('code', 24)->charset('ascii')->collation('ascii_bin')->comment('K01.S01.B04');
            $table->string('kind', 12)->charset('ascii')->collation('ascii_bin')
                ->comment('goals, vocab, dialog, grammar, exercises, text, reading, listening, script, writing, speaking');
            $table->string('title_de', 200);
            $table->string('title_en', 200)->nullable();
            $table->text('body')->nullable()->comment('markdown');
            $table->string('visibility', 16)->charset('ascii')->collation('ascii_bin')->default('always')->comment('always, after_submit');
            $table->unsignedInteger('grammar_lesson_id')->nullable();
            $table->unsignedInteger('exercise_set_id')->nullable();
            $table->unsignedInteger('topic_id')->nullable();
            $table->json('meta')->nullable();
            $table->smallInteger('sort')->default(0);
            $table->unsignedInteger('created_at')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedInteger('updated_at')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->unsignedInteger('deleted_at')->nullable();
            $table->unsignedBigInteger('deleted_by')->nullable();
            $table->unique(['chapter_id', 'code'], 'uq_course_blocks');
            $table->index(['section_id', 'sort'], 'ix_cblocks_section');
            $table->index('exercise_set_id', 'ix_cblocks_set');
            $table->index('grammar_lesson_id', 'ix_cblocks_lesson');
            $table->index('topic_id', 'ix_cblocks_topic');
            $table->index('created_by', 'ix_cblocks_created_by');
            $table->index('updated_by', 'ix_cblocks_updated_by');
            $table->index('deleted_by', 'ix_cblocks_deleted_by');
            $table->comment('Khối nội dung của phần khoá học');
        });

        Schema::table('exercise_sets', function (Blueprint $table) {
            $table->text('context')->nullable()->after('session_size')->comment('đoạn ngữ cảnh chung của mọi câu, markdown');
            $table->text('script')->nullable()->after('context')->comment('lời thoại bài nghe, markdown');
        });
    }

    public function down(): void
    {
        Schema::table('exercise_sets', function (Blueprint $table) {
            $table->dropColumn(['context', 'script']);
        });
        Schema::dropIfExists('course_blocks');
        Schema::dropIfExists('course_sections');
        Schema::dropIfExists('course_chapters');
    }
};
