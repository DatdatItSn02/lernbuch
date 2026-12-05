<?php

// G5 tuần 5: bài đọc (reading_texts), câu hỏi đọc hiểu (reading_questions), tiến độ đọc (reading_progress). Chỉ thêm bảng;
// schema.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reading_texts', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->string('lang', 8)->charset('ascii')->collation('ascii_bin')->default('de');
            $table->string('kind', 10)->charset('ascii')->collation('ascii_bin')->comment('story (truyện), news (tin viết lại)');
            $table->string('title', 160);
            $table->string('intro', 300)->nullable()->comment('dòng dẫn, tiếng Đức');
            $table->text('body')->comment('các đoạn cách nhau một dòng trống');
            $table->unsignedSmallInteger('word_count')->default(0);
            $table->unsignedTinyInteger('level')->nullable()->comment('1–6 = A1–C2');
            $table->unsignedTinyInteger('access_tier')->default(2)->comment('như grammar_lessons; chưa áp');
            $table->string('status', 20)->charset('ascii')->collation('ascii_bin')->default('draft')->comment('draft, published, archived');
            $table->unsignedSmallInteger('source_id')->nullable()->comment('muốn xuất bản phải có');
            $table->string('source_url', 500)->nullable()->comment('link bài gốc; tin muốn xuất bản phải có');
            $table->integer('sort')->default(0);
            $table->unsignedInteger('published_at')->nullable();
            $table->unsignedInteger('created_at')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedInteger('updated_at')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->unsignedInteger('deleted_at')->nullable();
            $table->unsignedBigInteger('deleted_by')->nullable();
            $table->index(['status', 'level', 'sort'], 'ix_rtexts_browse');
            $table->index('source_id', 'ix_rtexts_source');
            $table->index('created_by', 'ix_rtexts_created_by');
            $table->index('updated_by', 'ix_rtexts_updated_by');
            $table->index('deleted_by', 'ix_rtexts_deleted_by');
            $table->comment('Bài đọc');
        });

        Schema::create('reading_questions', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->unsignedBigInteger('text_id');
            $table->smallInteger('sort')->default(0);
            $table->string('kind', 10)->charset('ascii')->collation('ascii_bin')->comment('main (ý chính), detail (chi tiết)');
            $table->string('question', 300);
            $table->string('answer', 200)->comment('đáp án đúng');
            $table->json('distractors')->comment('1 đến 3 lựa chọn sai');
            $table->string('evidence', 300)->nullable()->comment('câu trong bài chứng minh đáp án');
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
            $table->index(['text_id', 'status', 'sort'], 'ix_rquestions_text');
            $table->index('reviewed_by', 'ix_rquestions_reviewed_by');
            $table->index('created_by', 'ix_rquestions_created_by');
            $table->index('updated_by', 'ix_rquestions_updated_by');
            $table->index('deleted_by', 'ix_rquestions_deleted_by');
            $table->comment('Câu hỏi đọc hiểu trắc nghiệm');
        });

        Schema::create('reading_progress', function (Blueprint $table) {
            $table->unsignedBigInteger('user_id');
            $table->unsignedBigInteger('text_id');
            $table->unsignedInteger('read_at')->nullable();
            $table->unsignedTinyInteger('quiz_correct')->nullable();
            $table->unsignedTinyInteger('quiz_total')->nullable();
            $table->unsignedInteger('quiz_at')->nullable();
            $table->unsignedInteger('updated_at')->nullable();
            $table->primary(['user_id', 'text_id']);
            $table->index('text_id', 'ix_rprogress_text');
            $table->comment('Đã đọc và điểm câu hỏi gần nhất của từng người cho từng bài đọc');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reading_progress');
        Schema::dropIfExists('reading_questions');
        Schema::dropIfExists('reading_texts');
    }
};
