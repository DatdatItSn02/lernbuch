<?php

// G5 tuần 7: đề nói (speaking_tasks), lượt nói theo đề (speaking_attempts, không giữ file ghi âm), quyền lợi speaking_daily.
// schema.sql và seed.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const QUYEN_LOI = [
        ['code' => 'speaking_daily', 'name' => 'Lượt AI chấm bài nói mỗi ngày', 'sort' => 13, 'free' => '1', 'lifetime' => '0', 'khac' => '10'],
    ];

    public function up(): void
    {
        Schema::create('speaking_tasks', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->string('lang', 8)->charset('ascii')->collation('ascii_bin')->default('de');
            $table->string('title', 160);
            $table->text('prompt')->comment('đề bài, tiếng Đức');
            $table->string('prompt_note', 1000)->nullable()->comment('giải thích đề bằng tiếng Việt');
            $table->json('points')->nullable()->comment('các ý nên nói, tối đa 6');
            $table->unsignedTinyInteger('max_seconds')->default(30)->comment('số giây nói tối đa, 10–30');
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
            $table->index(['status', 'level', 'sort'], 'ix_stasks_browse');
            $table->index('source_id', 'ix_stasks_source');
            $table->index('created_by', 'ix_stasks_created_by');
            $table->index('updated_by', 'ix_stasks_updated_by');
            $table->index('deleted_by', 'ix_stasks_deleted_by');
            $table->comment('Đề nói');
        });

        Schema::create('speaking_attempts', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->unsignedBigInteger('user_id');
            $table->unsignedBigInteger('task_id');
            $table->unsignedSmallInteger('attempt')->nullable()->comment('lượt chấm được thứ mấy của người này cho đề này');
            $table->string('provider', 12)->charset('ascii')->collation('ascii_bin')->comment('azure, browser');
            $table->string('status', 12)->charset('ascii')->collation('ascii_bin')->comment('ok, empty, error, old (đã xoá nội dung)');
            $table->text('transcript')->nullable()->comment('lời chép');
            $table->unsignedTinyInteger('overall_score')->nullable()->comment('0–100, trung bình các điểm có');
            $table->unsignedTinyInteger('pron_score')->nullable()->comment('phát âm, từ Azure');
            $table->unsignedTinyInteger('fluency_score')->nullable()->comment('trôi chảy, từ Azure');
            $table->unsignedTinyInteger('vocab_score')->nullable();
            $table->unsignedTinyInteger('grammar_score')->nullable();
            $table->json('result')->nullable()->comment('nhận xét, lỗi, lời đã sửa, ba cách trả lời, điểm từng từ');
            $table->unsignedInteger('audio_ms')->nullable()->comment('độ dài ghi âm; không lưu file');
            $table->unsignedInteger('azure_ms')->nullable()->comment('tổng âm thanh đã gửi Azure (hai lượt gọi), để tính giây của tháng');
            $table->unsignedBigInteger('ai_request_id')->nullable();
            $table->unsignedInteger('created_at');
            $table->index(['user_id', 'created_at'], 'ix_spk_user');
            $table->index(['task_id', 'user_id', 'id'], 'ix_spk_task');
            $table->index('ai_request_id', 'ix_spk_ai');
            $table->index('created_at', 'ix_spk_created');
            $table->comment('Lượt nói theo đề; không giữ file ghi âm');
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
        Schema::dropIfExists('speaking_attempts');
        Schema::dropIfExists('speaking_tasks');
    }
};
