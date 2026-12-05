<?php

// G5 tuần 9: lộ trình học. Module (path_modules), nội dung gắn vào module (path_items), nhánh người học tự chọn
// (user_courses.track). schema.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('path_modules', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->string('lang', 8)->charset('ascii')->collation('ascii_bin')->default('de');
            $table->string('code', 16)->charset('ascii')->collation('ascii_bin')->comment('mã module, vd A1-M01');
            $table->unsignedTinyInteger('level')->comment('0–6 = A0–C2');
            $table->string('title_en', 160);
            $table->string('title_vi', 160)->nullable();
            $table->string('summary_en', 500)->nullable();
            $table->string('summary_vi', 500)->nullable();
            $table->json('tracks')->comment('các nhánh có module này: general, daily, work, academic, exam');
            $table->string('status', 20)->charset('ascii')->collation('ascii_bin')->default('draft')->comment('draft, published, archived');
            $table->integer('sort')->default(0);
            $table->unsignedInteger('reviewed_at')->nullable()->comment('lúc được duyệt (lần xuất bản gần nhất)');
            $table->unsignedBigInteger('reviewed_by')->nullable();
            $table->unsignedInteger('published_at')->nullable();
            $table->unsignedInteger('created_at')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedInteger('updated_at')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->unsignedInteger('deleted_at')->nullable();
            $table->unsignedBigInteger('deleted_by')->nullable();
            $table->unique(['lang', 'code'], 'uq_pmodules_code');
            $table->index(['status', 'level', 'sort'], 'ix_pmodules_browse');
            $table->index('reviewed_by', 'ix_pmodules_reviewed_by');
            $table->index('created_by', 'ix_pmodules_created_by');
            $table->index('updated_by', 'ix_pmodules_updated_by');
            $table->index('deleted_by', 'ix_pmodules_deleted_by');
            $table->comment('Module của lộ trình học');
        });

        Schema::create('path_items', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->unsignedBigInteger('module_id');
            $table->smallInteger('sort')->default(0);
            $table->string('kind', 10)->charset('ascii')->collation('ascii_bin')->comment('grammar, topic, read, listen, write, speak, exam');
            $table->unsignedBigInteger('content_id')->comment('mã bài ngữ pháp, chủ đề nhỏ, bài đọc, bài nghe, đề viết, đề nói hoặc đề luyện, theo kind');
            $table->unsignedInteger('created_at')->nullable();
            $table->unsignedInteger('updated_at')->nullable();
            $table->unique(['module_id', 'kind', 'content_id'], 'uq_pitems');
            $table->index(['module_id', 'sort'], 'ix_pitems_module');
            $table->index('content_id', 'ix_pitems_content');
            $table->comment('Nội dung gắn vào module của lộ trình');
        });

        Schema::table('user_courses', function (Blueprint $table) {
            $table->string('track', 10)->charset('ascii')->collation('ascii_bin')->nullable()->after('last_studied_at')
                ->comment('nhánh lộ trình người học tự chọn: general, daily, work, academic, exam; NULL = theo goal');
        });
    }

    public function down(): void
    {
        Schema::table('user_courses', function (Blueprint $table) {
            $table->dropColumn('track');
        });
        Schema::dropIfExists('path_items');
        Schema::dropIfExists('path_modules');
    }
};
