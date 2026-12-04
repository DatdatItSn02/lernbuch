<?php

// G5 tuần 4: phụ đề video đã lấy về (Supadata, và AI chép ở phần C), dùng chung cho mọi người, cũng là sổ đếm lượt.
// Hai quyền lợi mới: subtitle_fetches (lượt tải subtitle mỗi ngày) và transcribe_daily (lượt AI chép lời thoại mỗi ngày).
// Chỉ thêm; schema.sql và seed.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const QUYEN_LOI = [
        ['code' => 'subtitle_fetches', 'name' => 'Lượt tải subtitle mỗi ngày', 'sort' => 10, 'free' => '2', 'lifetime' => '10', 'khac' => '10'],
        ['code' => 'transcribe_daily', 'name' => 'Lượt AI chép lời thoại mỗi ngày', 'sort' => 11, 'free' => '1', 'lifetime' => '0', 'khac' => '5'],
    ];

    public function up(): void
    {
        Schema::create('video_subtitles', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->string('video_id', 11)->charset('ascii')->collation('ascii_bin')->comment('mã video YouTube');
            $table->string('lang', 8)->charset('ascii')->collation('ascii_bin')->comment('ngôn ngữ đã xin');
            $table->string('provider', 20)->charset('ascii')->collation('ascii_bin')->default('supadata')->comment('supadata (phụ đề có sẵn), gemini (AI chép)');
            $table->string('status', 12)->charset('ascii')->collation('ascii_bin')->comment('ok, none (không có phụ đề), video (không xem được), long (quá dài), pending (chờ AI chép), error');
            $table->string('got_lang', 8)->charset('ascii')->collation('ascii_bin')->nullable()->comment('ngôn ngữ nhận được');
            $table->json('cues')->nullable()->comment('[[start_ms, end_ms hoặc null, "chữ"], …]; chỉ khi status = ok');
            $table->unsignedSmallInteger('cue_count')->default(0);
            $table->unsignedTinyInteger('credits')->default(0)->comment('lượt đã tốn ở Supadata');
            $table->unsignedTinyInteger('attempts')->default(0)->comment('số lần AI đã thử chép');
            $table->unsignedInteger('created_at')->comment('lúc gọi nhà cung cấp gần nhất');
            $table->unsignedBigInteger('created_by')->nullable()->comment('người bấm; NULL khi tài khoản đã xoá');
            $table->unsignedInteger('expires_at')->nullable()->comment('NULL: giữ mãi');
            $table->unique(['video_id', 'lang', 'provider'], 'uq_vsubs_video');
            $table->index('created_at', 'ix_vsubs_created');
            $table->index(['created_by', 'created_at'], 'ix_vsubs_created_by');
            $table->comment('Phụ đề video đã lấy về, dùng chung; cũng là sổ đếm lượt');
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
        Schema::dropIfExists('video_subtitles');
    }
};
