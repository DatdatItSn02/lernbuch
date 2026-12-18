<?php

// Đức–Anh đợt 8 (docs/viec-de-en-dot-8.md mục 2): đề luyện theo chứng chỉ (mã nhập, chứng chỉ, quy đổi điểm); bộ đề nói nối
// bảng điểm kỳ thi; tiến độ nói có tự chấm. schema.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('exam_sets', function (Blueprint $table) {
            $table->string('code', 40)->charset('ascii')->collation('ascii_bin')->nullable()->after('pass_percent')->comment('mã nhập, vd schreiben-goethe-a1-mock-01');
            $table->string('certificate', 120)->nullable()->after('code');
            $table->json('scoring')->nullable()->after('certificate')->comment('{raw_max, scaled_max, factor, pass_points}; trống thì dùng pass_percent');
            $table->unique('code', 'uq_esets_code');
        });

        Schema::table('speaking_sets', function (Blueprint $table) {
            $table->unsignedSmallInteger('rubric_id')->nullable()->after('meta')->comment('bảng điểm kỳ thi, rubrics skill speak_exam');
            $table->index('rubric_id', 'ix_ssets_rubric');
        });

        Schema::table('user_speaking_progress', function (Blueprint $table) {
            $table->json('rating')->nullable()->after('best')->comment('tự chấm: mã tiêu chí → bậc, 0 là mức cao nhất');
            $table->decimal('score', 5, 1)->nullable()->after('rating');
        });
    }

    public function down(): void
    {
        Schema::table('user_speaking_progress', function (Blueprint $table) {
            $table->dropColumn(['rating', 'score']);
        });

        Schema::table('speaking_sets', function (Blueprint $table) {
            $table->dropIndex('ix_ssets_rubric');
            $table->dropColumn('rubric_id');
        });

        Schema::table('exam_sets', function (Blueprint $table) {
            $table->dropUnique('uq_esets_code');
            $table->dropColumn(['code', 'certificate', 'scoring']);
        });
    }
};
