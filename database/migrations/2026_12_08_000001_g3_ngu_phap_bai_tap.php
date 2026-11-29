<?php

// G3 tuần 1: nền dữ liệu của gói rà soát 29/11. Bài ngữ pháp có vai trò (bài chính, tra cứu, giao tiếp), nhóm con, tên Đức,
// tên Việt, tên Anh tách riêng; chương có nhóm con; bộ bài có tên Anh, chỉ hiện cho người học qua một tiếng, cỡ phiên;
// bảng liên kết bài ngữ pháp với bài khác và với chủ đề từ vựng. Chỉ thêm, không đổi tên, không bỏ cột. schema.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('grammar_chapters', function (Blueprint $table) {
            $table->json('subgroups')->nullable()->comment('nhóm con [{code, name_vi, name_en}], thứ tự mảng là thứ tự hiện');
        });

        Schema::table('grammar_lessons', function (Blueprint $table) {
            $table->string('role', 16)->charset('ascii')->collation('ascii_bin')->default('core')
                ->comment('core bài chính, reference tra cứu và ôn tổng hợp, functional giao tiếp');
            $table->string('subgroup', 16)->charset('ascii')->collation('ascii_bin')->nullable()->comment('mã nhóm con trong subgroups của chương');
            $table->string('title_de', 200)->nullable()->comment('tên tiếng Đức; NULL = bài chỉ có tên Việt');
            $table->string('title_vi', 200)->nullable();
            $table->string('title_en', 200)->nullable();
        });

        Schema::table('exercise_sets', function (Blueprint $table) {
            $table->string('title_en', 200)->nullable();
            $table->string('group_name_en', 160)->nullable();
            $table->string('needs_base_lang', 8)->charset('ascii')->collation('ascii_bin')->nullable()
                ->comment('chỉ hiện cho người học qua tiếng này (vd bộ dịch Việt → Đức); NULL = mọi người');
            $table->unsignedTinyInteger('session_size')->nullable()->comment('số câu mỗi phiên ngắn; NULL = làm cả bộ');
        });

        Schema::create('grammar_lesson_links', function (Blueprint $table) {
            $table->increments('id');
            $table->unsignedInteger('lesson_id');
            $table->string('kind', 16)->charset('ascii')->collation('ascii_bin')->comment('topic, prerequisite, related, practice');
            $table->unsignedInteger('target_lesson_id')->nullable();
            $table->unsignedInteger('target_topic_id')->nullable();
            $table->smallInteger('sort')->default(0);
            $table->unsignedInteger('created_at')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedInteger('updated_at')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->unsignedInteger('deleted_at')->nullable();
            $table->unsignedBigInteger('deleted_by')->nullable();
            $table->index(['lesson_id', 'kind', 'sort'], 'ix_glinks_lesson');
            $table->index('target_lesson_id', 'ix_glinks_target_lesson');
            $table->index('target_topic_id', 'ix_glinks_target_topic');
            $table->index('created_by', 'ix_glinks_created_by');
            $table->index('updated_by', 'ix_glinks_updated_by');
            $table->index('deleted_by', 'ix_glinks_deleted_by');
            $table->comment('Liên kết của bài ngữ pháp: chủ đề từ vựng liên quan, bài cần học trước, bài liên quan');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('grammar_lesson_links');

        Schema::table('exercise_sets', function (Blueprint $table) {
            $table->dropColumn(['title_en', 'group_name_en', 'needs_base_lang', 'session_size']);
        });

        Schema::table('grammar_lessons', function (Blueprint $table) {
            $table->dropColumn(['role', 'subgroup', 'title_de', 'title_vi', 'title_en']);
        });

        Schema::table('grammar_chapters', function (Blueprint $table) {
            $table->dropColumn('subgroups');
        });
    }
};
