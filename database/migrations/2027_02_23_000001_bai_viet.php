<?php

// G5 tuần 6: đề viết (writing_tasks), 5 cột cho bài viết theo đề trong writing_submissions (kind exam_writing), quyền lợi
// writing_daily. schema.sql và seed.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const QUYEN_LOI = [
        ['code' => 'writing_daily', 'name' => 'Lượt AI chấm bài viết mỗi ngày', 'sort' => 12, 'free' => '1', 'lifetime' => '0', 'khac' => '10'],
    ];

    private const COT = ['task_id', 'attempt', 'score', 'score_max', 'word_count'];

    public function up(): void
    {
        Schema::create('writing_tasks', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->string('lang', 8)->charset('ascii')->collation('ascii_bin')->default('de');
            $table->string('title', 160);
            $table->text('prompt')->comment('đề bài, tiếng Đức');
            $table->string('prompt_note', 1000)->nullable()->comment('giải thích đề bằng tiếng Việt');
            $table->json('points')->nullable()->comment('các ý bài viết cần có, tối đa 6');
            $table->unsignedSmallInteger('min_words')->default(30)->comment('số từ gợi ý');
            $table->json('criteria')->comment('bảng tiêu chí: [{code, name, max, desc}], 1 đến 6');
            $table->text('sample')->nullable()->comment('bài mẫu, tiếng Đức');
            $table->unsignedTinyInteger('level')->nullable()->comment('1–6 = A1–C2');
            $table->unsignedTinyInteger('access_tier')->default(2)->comment('như grammar_lessons; chưa áp');
            $table->string('status', 20)->charset('ascii')->collation('ascii_bin')->default('draft')->comment('draft, published, archived');
            $table->unsignedSmallInteger('source_id')->nullable()->comment('muốn xuất bản phải có');
            $table->integer('sort')->default(0);
            $table->unsignedInteger('published_at')->nullable();
            $table->unsignedInteger('created_at')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedInteger('updated_at')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->unsignedInteger('deleted_at')->nullable();
            $table->unsignedBigInteger('deleted_by')->nullable();
            $table->index(['status', 'level', 'sort'], 'ix_wtasks_browse');
            $table->index('source_id', 'ix_wtasks_source');
            $table->index('created_by', 'ix_wtasks_created_by');
            $table->index('updated_by', 'ix_wtasks_updated_by');
            $table->index('deleted_by', 'ix_wtasks_deleted_by');
            $table->comment('Đề viết');
        });

        Schema::table('writing_submissions', function (Blueprint $table) {
            $table->after('created_at', function (Blueprint $table) {
                $table->unsignedBigInteger('task_id')->nullable()->comment('đề viết (kind exam_writing)');
                $table->unsignedSmallInteger('attempt')->nullable()->comment('lần nộp thứ mấy của người này cho đề này');
                $table->unsignedSmallInteger('score')->nullable();
                $table->unsignedSmallInteger('score_max')->nullable();
                $table->unsignedSmallInteger('word_count')->nullable();
            });
            $table->index(['task_id', 'user_id', 'id'], 'ix_writing_task');
        });

        // Quyền lợi mới; máy chưa có gói (database mới, seed chạy sau) thì seed.sql lo phần gói
        $bay = time();

        foreach (self::QUYEN_LOI as $q) {
            DB::table('entitlements')->insertOrIgnore([
                'code' => $q['code'], 'name' => $q['name'], 'value_type' => 'int', 'default_value' => '0',
                'description' => '-1 = không giới hạn', 'sort' => $q['sort'], 'created_at' => $bay,
            ]);

            foreach (DB::table('plans')->get(['id', 'code']) as $goi) {
                DB::table('plan_entitlements')->insertOrIgnore([
                    'plan_id' => $goi->id, 'entitlement_code' => $q['code'], 'value' => $q[$goi->code] ?? $q['khac'], 'updated_at' => $bay,
                ]);
            }
        }
    }

    public function down(): void
    {
        $ma = array_column(self::QUYEN_LOI, 'code');
        DB::table('plan_entitlements')->whereIn('entitlement_code', $ma)->delete();
        DB::table('entitlements')->whereIn('code', $ma)->delete();

        Schema::table('writing_submissions', function (Blueprint $table) {
            $table->dropIndex('ix_writing_task');
            $table->dropColumn(self::COT);
        });
        Schema::dropIfExists('writing_tasks');
    }
};
