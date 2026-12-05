<?php

// G5 tuần 8: câu hỏi nghe hiểu (listening_questions), đề luyện (exam_sets, exam_parts), lượt làm đề (exam_attempts)
// và kết quả từng phần (exam_part_results). Chỉ thêm bảng; schema.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('listening_questions', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->unsignedBigInteger('clip_id');
            $table->smallInteger('sort')->default(0);
            $table->string('kind', 10)->charset('ascii')->collation('ascii_bin')->comment('main (ý chính), detail (chi tiết)');
            $table->string('question', 300);
            $table->string('answer', 200)->comment('đáp án đúng');
            $table->json('distractors')->comment('1 đến 3 lựa chọn sai');
            $table->string('evidence', 300)->nullable()->comment('câu trong lời thoại chứng minh đáp án');
            $table->string('origin', 10)->charset('ascii')->collation('ascii_bin')->default('manual')->comment('manual, ai');
            $table->string('status', 20)->charset('ascii')->collation('ascii_bin')->default('draft')->comment('draft, published, archived');
            $table->unsignedInteger('reviewed_at')->nullable();
            $table->unsignedBigInteger('reviewed_by')->nullable();
            $table->unsignedInteger('created_at')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedInteger('updated_at')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->unsignedInteger('deleted_at')->nullable();
            $table->unsignedBigInteger('deleted_by')->nullable();
            $table->index(['clip_id', 'status', 'sort'], 'ix_lquestions_clip');
            $table->index('reviewed_by', 'ix_lquestions_reviewed_by');
            $table->index('created_by', 'ix_lquestions_created_by');
            $table->index('updated_by', 'ix_lquestions_updated_by');
            $table->index('deleted_by', 'ix_lquestions_deleted_by');
            $table->comment('Câu hỏi nghe hiểu trắc nghiệm');
        });

        Schema::create('exam_sets', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->string('lang', 8)->charset('ascii')->collation('ascii_bin')->default('de');
            $table->string('title', 160);
            $table->string('intro', 1000)->nullable()->comment('giới thiệu đề, tiếng Việt');
            $table->unsignedTinyInteger('level')->nullable()->comment('1–6 = A1–C2');
            $table->unsignedSmallInteger('minutes')->default(60)->comment('thời gian làm đề, phút');
            $table->unsignedTinyInteger('pass_percent')->default(60)->comment('từ bao nhiêu phần trăm thì đạt');
            $table->unsignedTinyInteger('access_tier')->default(2)->comment('như grammar_lessons; chưa áp');
            $table->string('status', 20)->charset('ascii')->collation('ascii_bin')->default('draft')->comment('draft, published, archived');
            $table->integer('sort')->default(0);
            $table->unsignedInteger('published_at')->nullable();
            $table->unsignedInteger('created_at')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedInteger('updated_at')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->unsignedInteger('deleted_at')->nullable();
            $table->unsignedBigInteger('deleted_by')->nullable();
            $table->index(['status', 'level', 'sort'], 'ix_esets_browse');
            $table->index('created_by', 'ix_esets_created_by');
            $table->index('updated_by', 'ix_esets_updated_by');
            $table->index('deleted_by', 'ix_esets_deleted_by');
            $table->comment('Đề luyện');
        });

        Schema::create('exam_parts', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->unsignedBigInteger('set_id');
            $table->smallInteger('sort')->default(0);
            $table->string('skill', 10)->charset('ascii')->collation('ascii_bin')->comment('read, listen, write, speak');
            $table->unsignedBigInteger('content_id')->comment('mã bài đọc, bài nghe, đề viết hoặc đề nói, theo skill');
            $table->unsignedSmallInteger('points')->default(25)->comment('điểm tối đa của phần');
            $table->string('title', 160)->nullable()->comment('tên phần; trống thì lấy tên nội dung');
            $table->unsignedInteger('created_at')->nullable();
            $table->unsignedInteger('updated_at')->nullable();
            $table->index(['set_id', 'sort'], 'ix_eparts_set');
            $table->index('content_id', 'ix_eparts_content');
            $table->comment('Phần của đề luyện');
        });

        Schema::create('exam_attempts', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->unsignedBigInteger('user_id');
            $table->unsignedBigInteger('set_id');
            $table->string('status', 10)->charset('ascii')->collation('ascii_bin')->comment('doing, done');
            $table->unsignedInteger('started_at');
            $table->unsignedInteger('deadline_at');
            $table->unsignedInteger('finished_at')->nullable();
            $table->unsignedSmallInteger('score')->nullable();
            $table->unsignedSmallInteger('score_max')->nullable();
            $table->unsignedTinyInteger('percent')->nullable();
            $table->boolean('passed')->nullable();
            $table->unsignedInteger('created_at');
            $table->index(['user_id', 'set_id', 'id'], 'ix_eattempts_user');
            $table->index('set_id', 'ix_eattempts_set');
            $table->comment('Lượt làm đề luyện');
        });

        Schema::create('exam_part_results', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->unsignedBigInteger('attempt_id');
            $table->unsignedBigInteger('part_id');
            $table->unsignedBigInteger('user_id');
            $table->string('skill', 10)->charset('ascii')->collation('ascii_bin');
            $table->unsignedSmallInteger('points')->comment('điểm tối đa lúc nộp');
            $table->unsignedSmallInteger('score');
            $table->json('detail')->nullable()->comment('đọc, nghe: correct, total; viết: submission_id; nói: attempt_id');
            $table->unsignedInteger('created_at');
            $table->unique(['attempt_id', 'part_id'], 'uq_epresults');
            $table->index('part_id', 'ix_epresults_part');
            $table->index('user_id', 'ix_epresults_user');
            $table->comment('Kết quả từng phần của một lượt làm đề');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('exam_part_results');
        Schema::dropIfExists('exam_attempts');
        Schema::dropIfExists('exam_parts');
        Schema::dropIfExists('exam_sets');
        Schema::dropIfExists('listening_questions');
    }
};
