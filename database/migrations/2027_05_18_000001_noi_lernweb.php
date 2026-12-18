<?php

// Đức–Anh đợt 6 (docs/viec-de-en-dot-6.md mục 2): câu đọc theo, bộ đề nói và phần, tiến độ đọc theo và bộ đề; đề nói thêm
// kiểu dài (mã nhập, thời lượng gợi ý, số từ tối thiểu, bài mẫu, bảng tiêu chí, bộ đề); lượt phát âm thêm câu đọc theo.
// schema.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('speaking_sentences', function (Blueprint $table) {
            $table->increments('id');
            $table->string('code', 24)->charset('ascii')->collation('ascii_bin')->comment('LW-REP-A1-001-01');
            $table->string('lang', 8)->charset('ascii')->collation('ascii_bin')->default('de');
            $table->unsignedTinyInteger('level')->comment('1–6 = A1–C2');
            $table->string('group_key', 40)->charset('ascii')->collation('ascii_bin')->comment('cấp và chủ đề, vd a1-daily-life');
            $table->string('topic', 60)->comment('tên chủ đề, tiếng Anh');
            $table->string('grammar', 60)->nullable();
            $table->string('family', 16)->charset('ascii')->collation('ascii_bin')->nullable();
            $table->string('text', 300)->comment('câu tiếng Đức');
            $table->string('meaning_en', 400);
            $table->string('audio_path', 160)->charset('ascii')->collation('ascii_bin')->nullable()->comment('file giọng đọc, để trống tới khi người dùng chọn giọng');
            $table->unsignedTinyInteger('access_tier')->default(2);
            $table->string('status', 20)->charset('ascii')->collation('ascii_bin')->default('draft');
            $table->unsignedSmallInteger('source_id')->nullable();
            $table->integer('sort')->default(0);
            self::cotChung($table);
            $table->unique('code', 'uq_ssent_code');
            $table->index(['status', 'group_key', 'sort'], 'ix_ssent_group');
            $table->index('source_id', 'ix_ssent_source');
            self::chiMucAudit($table, 'ssent');
            $table->comment('Câu đọc theo');
        });

        Schema::create('speaking_sets', function (Blueprint $table) {
            $table->increments('id');
            $table->string('code', 24)->charset('ascii')->collation('ascii_bin')->comment('lw-sp-goe-a1-01');
            $table->string('lang', 8)->charset('ascii')->collation('ascii_bin')->default('de');
            $table->string('title', 160);
            $table->string('certificate', 120);
            $table->unsignedTinyInteger('level')->nullable()->comment('1–6 = A1–C2');
            $table->json('meta')->nullable()->comment('{prep_minutes, exam_minutes, mode, format}');
            $table->unsignedTinyInteger('access_tier')->default(2);
            $table->string('status', 20)->charset('ascii')->collation('ascii_bin')->default('draft');
            $table->unsignedSmallInteger('source_id')->nullable();
            $table->integer('sort')->default(0);
            self::cotChung($table);
            $table->unique('code', 'uq_ssets_code');
            $table->index(['status', 'level', 'sort'], 'ix_ssets_browse');
            $table->index('source_id', 'ix_ssets_source');
            self::chiMucAudit($table, 'ssets');
            $table->comment('Bộ đề nói');
        });

        Schema::create('speaking_parts', function (Blueprint $table) {
            $table->increments('id');
            $table->unsignedInteger('set_id');
            $table->unsignedTinyInteger('part');
            $table->string('type', 24)->charset('ascii')->collation('ascii_bin')->comment('self_introduction, presentation, discussion…');
            $table->string('title', 160);
            $table->text('instructions');
            $table->unsignedTinyInteger('target_minutes')->nullable();
            $table->json('content')->comment('khối đề: [{k, l, …}]');
            $table->json('sample')->nullable()->comment('khối bài mẫu');
            $table->unsignedInteger('created_at')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedInteger('updated_at')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->unsignedInteger('deleted_at')->nullable();
            $table->unsignedBigInteger('deleted_by')->nullable();
            $table->unique(['set_id', 'part'], 'uq_sparts');
            self::chiMucAudit($table, 'sparts');
            $table->comment('Phần của bộ đề nói');
        });

        Schema::create('user_speaking_progress', function (Blueprint $table) {
            $table->unsignedBigInteger('user_id');
            $table->string('kind', 8)->charset('ascii')->collation('ascii_bin')->comment('sentence, part');
            $table->unsignedBigInteger('item_id');
            $table->unsignedSmallInteger('attempts')->default(0);
            $table->unsignedTinyInteger('best')->nullable()->comment('câu: phần trăm từ khớp cao nhất');
            $table->unsignedInteger('done_at')->nullable()->comment('câu: lần đầu đạt; phần: lúc đánh dấu');
            $table->unsignedInteger('updated_at');
            $table->primary(['user_id', 'kind', 'item_id']);
            $table->index(['item_id', 'kind'], 'ix_usp_item');
            $table->comment('Tiến độ đọc theo và bộ đề nói');
        });

        Schema::table('speaking_tasks', function (Blueprint $table) {
            $table->string('code', 40)->charset('ascii')->collation('ascii_bin')->nullable()->after('max_seconds')->comment('mã nhập, vd sprechen-lw-sp-goe-a1-01-long-01');
            $table->string('kind', 8)->charset('ascii')->collation('ascii_bin')->default('short')->after('code')->comment('short, long');
            $table->unsignedSmallInteger('min_seconds')->nullable()->after('kind')->comment('đề dài: thời lượng gợi ý');
            $table->unsignedSmallInteger('long_seconds')->nullable()->after('min_seconds');
            $table->unsignedSmallInteger('min_words')->nullable()->after('long_seconds')->comment('đề dài: số từ tối thiểu của bản chép');
            $table->text('sample')->nullable()->after('min_words')->comment('bài nói mẫu, tiếng Đức');
            $table->unsignedSmallInteger('rubric_id')->nullable()->after('sample');
            $table->unsignedInteger('set_id')->nullable()->after('rubric_id')->comment('bộ đề nói cùng chủ đề');
            $table->unique('code', 'uq_stasks_code');
            $table->index('rubric_id', 'ix_stasks_rubric');
            $table->index('set_id', 'ix_stasks_set');
        });

        Schema::table('pronunciation_attempts', function (Blueprint $table) {
            $table->unsignedBigInteger('sentence_id')->nullable()->after('example_id')->comment('câu đọc theo');
            $table->index('sentence_id', 'ix_pron_sentence');
        });
    }

    public function down(): void
    {
        Schema::table('pronunciation_attempts', function (Blueprint $table) {
            $table->dropIndex('ix_pron_sentence');
            $table->dropColumn('sentence_id');
        });

        Schema::table('speaking_tasks', function (Blueprint $table) {
            $table->dropUnique('uq_stasks_code');
            $table->dropIndex('ix_stasks_rubric');
            $table->dropIndex('ix_stasks_set');
            $table->dropColumn(['code', 'kind', 'min_seconds', 'long_seconds', 'min_words', 'sample', 'rubric_id', 'set_id']);
        });

        Schema::dropIfExists('user_speaking_progress');
        Schema::dropIfExists('speaking_parts');
        Schema::dropIfExists('speaking_sets');
        Schema::dropIfExists('speaking_sentences');
    }

    private static function cotChung(Blueprint $table): void
    {
        $table->unsignedInteger('published_at')->nullable();
        $table->unsignedInteger('created_at')->nullable();
        $table->unsignedBigInteger('created_by')->nullable();
        $table->unsignedInteger('updated_at')->nullable();
        $table->unsignedBigInteger('updated_by')->nullable();
        $table->unsignedInteger('deleted_at')->nullable();
        $table->unsignedBigInteger('deleted_by')->nullable();
    }

    private static function chiMucAudit(Blueprint $table, string $ten): void
    {
        $table->index('created_by', "ix_{$ten}_created_by");
        $table->index('updated_by', "ix_{$ten}_updated_by");
        $table->index('deleted_by', "ix_{$ten}_deleted_by");
    }
};
