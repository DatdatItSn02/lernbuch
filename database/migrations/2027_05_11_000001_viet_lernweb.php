<?php

// Đức–Anh đợt 5 (docs/viec-de-en-dot-5.md mục 2): bảng tiêu chí chấm theo chứng chỉ (rubrics); đề viết thêm mã nhập, kiểu
// (free, form, rewrite), dữ liệu riêng, số từ tối đa, bảng tiêu chí; bài nộp thêm điểm có nửa điểm. schema.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('rubrics', function (Blueprint $table) {
            $table->smallIncrements('id');
            $table->string('code', 24)->charset('ascii')->collation('ascii_bin')->comment('G-B1-P1');
            $table->string('skill', 10)->charset('ascii')->collation('ascii_bin')->default('write')->comment('write, speak');
            $table->string('certificate', 120);
            $table->unsignedTinyInteger('part')->nullable();
            $table->json('criteria')->comment('[{code, name, per_point?, levels: [{band, points, desc}]}], mức từ cao xuống thấp');
            $table->unsignedSmallInteger('max_points');
            $table->unsignedTinyInteger('multiplier')->default(1);
            $table->json('zero_rule')->nullable();
            $table->json('rules')->nullable()->comment('{min_words?, thresholds?}');
            $table->string('source_url', 500)->nullable();
            $table->unsignedInteger('created_at')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedInteger('updated_at')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->unsignedInteger('deleted_at')->nullable();
            $table->unsignedBigInteger('deleted_by')->nullable();
            $table->unique('code', 'uq_rubrics_code');
            $table->index('created_by', 'ix_rubrics_created_by');
            $table->index('updated_by', 'ix_rubrics_updated_by');
            $table->index('deleted_by', 'ix_rubrics_deleted_by');
            $table->comment('Bảng tiêu chí chấm theo chứng chỉ');
        });

        Schema::table('writing_tasks', function (Blueprint $table) {
            $table->string('code', 40)->charset('ascii')->collation('ascii_bin')->nullable()->after('sample')->comment('mã nhập, vd schreiben-goethe-b1-new-01');
            $table->string('kind', 10)->charset('ascii')->collation('ascii_bin')->default('free')->after('code')->comment('free, form, rewrite');
            $table->json('items')->nullable()->after('kind')->comment('form: ô biểu mẫu; rewrite: câu viết lại');
            $table->unsignedSmallInteger('max_words')->nullable()->after('items');
            $table->unsignedSmallInteger('rubric_id')->nullable()->after('max_words');
            $table->unique('code', 'uq_wtasks_code');
            $table->index('rubric_id', 'ix_wtasks_rubric');
        });

        Schema::table('writing_submissions', function (Blueprint $table) {
            $table->decimal('score_exact', 5, 1)->nullable()->after('score_max')->comment('điểm có nửa điểm; NULL thì dùng score');
        });
    }

    public function down(): void
    {
        Schema::table('writing_submissions', function (Blueprint $table) {
            $table->dropColumn('score_exact');
        });

        Schema::table('writing_tasks', function (Blueprint $table) {
            $table->dropUnique('uq_wtasks_code');
            $table->dropIndex('ix_wtasks_rubric');
            $table->dropColumn(['code', 'kind', 'items', 'max_words', 'rubric_id']);
        });

        Schema::dropIfExists('rubrics');
    }
};
