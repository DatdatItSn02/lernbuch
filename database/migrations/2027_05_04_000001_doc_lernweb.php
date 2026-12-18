<?php

// Đức–Anh đợt 4 (docs/viec-de-en-dot-4.md mục 2): bài đọc Lernweb. reading_texts thêm mã nhập, mục tiêu, thời lượng, bảng từ;
// reading_questions thêm mã nhập, extra (dữ liệu riêng của dạng match, open, ghi chú câu "nicht"); evidence nới 300 → 700.
// schema.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('reading_texts', function (Blueprint $table) {
            $table->string('code', 40)->charset('ascii')->collation('ascii_bin')->nullable()->after('source_url')->comment('mã nhập, vd lesen-a1-01');
            $table->string('objective', 200)->nullable()->after('code')->comment('mục tiêu của bài, tiếng Anh');
            $table->unsignedTinyInteger('minutes')->nullable()->after('objective')->comment('thời lượng gợi ý, phút');
            $table->json('glossary')->nullable()->after('minutes')->comment('bảng từ của bài: [{de, en, def?, focus?}]');
            $table->unique('code', 'uq_rtexts_code');
        });

        Schema::table('reading_questions', function (Blueprint $table) {
            $table->string('evidence', 700)->nullable()->comment('câu trong bài chứng minh đáp án')->change();
            $table->string('code', 40)->charset('ascii')->collation('ascii_bin')->nullable()->after('evidence')->comment('mã nhập, vd a1-01.r03');
            $table->json('extra')->nullable()->after('code')->comment('match: pairs, ev; open: sample_de, sample_en, criteria; order: ev; tfn: note; choice: opt_lang');
            $table->unique(['text_id', 'code'], 'uq_rquestions_code');
        });
    }

    public function down(): void
    {
        Schema::table('reading_questions', function (Blueprint $table) {
            $table->dropUnique('uq_rquestions_code');
            $table->dropColumn(['code', 'extra']);
            $table->string('evidence', 300)->nullable()->comment('câu trong bài chứng minh đáp án')->change();
        });

        Schema::table('reading_texts', function (Blueprint $table) {
            $table->dropUnique('uq_rtexts_code');
            $table->dropColumn(['code', 'objective', 'minutes', 'glossary']);
        });
    }
};
