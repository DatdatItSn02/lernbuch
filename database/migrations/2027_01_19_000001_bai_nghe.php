<?php

// G5 tuần 3: Nghe, chép chính tả. Ba bảng mới (bài nghe, câu của lời thoại, kết quả từng câu) và quyền lợi dictation_links
// (gói free 3, các gói khác không giới hạn; G4 đặt lại số). Chỉ thêm; schema.sql và seed.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('listening_clips', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->string('lang', 8)->charset('ascii')->collation('ascii_bin')->default('de');
            $table->unsignedBigInteger('owner_user_id')->nullable()->comment('NULL: bài của thư viện; có giá trị: đường dẫn riêng của người đó');
            $table->string('kind', 10)->charset('ascii')->collation('ascii_bin')->comment('file, youtube');
            $table->string('video_id', 11)->charset('ascii')->collation('ascii_bin')->nullable()->comment('mã video YouTube');
            $table->string('audio_path', 255)->nullable()->comment('đường dẫn trong ổ nghe');
            $table->unsignedInteger('audio_bytes')->nullable();
            $table->string('title', 120);
            $table->unsignedTinyInteger('level')->nullable()->comment('1–6 = A1–C2');
            $table->boolean('timed')->default(0)->comment('1 = lời thoại có mốc thời gian');
            $table->unsignedSmallInteger('segment_count')->default(0);
            $table->string('status', 20)->charset('ascii')->collation('ascii_bin')->default('draft')->comment('draft, published, archived; đường dẫn riêng luôn published');
            $table->unsignedSmallInteger('source_id')->nullable()->comment('bài thư viện muốn xuất bản phải có');
            $table->integer('sort')->default(0);
            $table->unsignedInteger('created_at')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedInteger('updated_at')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->unsignedInteger('published_at')->nullable();
            $table->unsignedInteger('deleted_at')->nullable();
            $table->unsignedBigInteger('deleted_by')->nullable();
            $table->index(['owner_user_id', 'deleted_at'], 'ix_lclips_owner');
            $table->index(['status', 'level', 'sort'], 'ix_lclips_browse');
            $table->index('source_id', 'ix_lclips_source');
            $table->index('created_by', 'ix_lclips_created_by');
            $table->index('updated_by', 'ix_lclips_updated_by');
            $table->index('deleted_by', 'ix_lclips_deleted_by');
            $table->comment('Bài nghe chép chính tả');
        });

        Schema::create('listening_segments', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->unsignedBigInteger('clip_id');
            $table->unsignedSmallInteger('sort');
            $table->unsignedInteger('start_ms')->nullable();
            $table->unsignedInteger('end_ms')->nullable()->comment('NULL: tới hết');
            $table->string('text', 400);
            $table->unique(['clip_id', 'sort'], 'uq_lsegments_sort');
            $table->comment('Câu của lời thoại bài nghe');
        });

        Schema::create('listening_progress', function (Blueprint $table) {
            $table->unsignedBigInteger('user_id');
            $table->unsignedBigInteger('segment_id');
            $table->unsignedBigInteger('clip_id');
            $table->unsignedSmallInteger('attempts')->default(0);
            $table->boolean('passed')->default(0);
            $table->unsignedTinyInteger('score')->default(0)->comment('0–100');
            $table->unsignedInteger('updated_at')->nullable();
            $table->primary(['user_id', 'segment_id']);
            $table->index(['user_id', 'clip_id'], 'ix_lprogress_user_clip');
            $table->index('clip_id', 'ix_lprogress_clip');
            $table->index('segment_id', 'ix_lprogress_segment');
            $table->comment('Kết quả chép chính tả gần nhất của từng người cho từng câu');
        });

        // Quyền lợi mới; máy chưa có gói (database mới, seed chạy sau) thì seed.sql lo phần gói
        $bay = time();
        DB::table('entitlements')->insertOrIgnore([
            'code' => 'dictation_links', 'name' => 'Đường dẫn nghe riêng', 'value_type' => 'int', 'default_value' => '0',
            'description' => '-1 = không giới hạn', 'sort' => 9, 'created_at' => $bay,
        ]);

        foreach (DB::table('plans')->get(['id', 'code']) as $goi) {
            DB::table('plan_entitlements')->insertOrIgnore([
                'plan_id' => $goi->id, 'entitlement_code' => 'dictation_links', 'value' => $goi->code === 'free' ? '3' : '-1', 'updated_at' => $bay,
            ]);
        }
    }

    public function down(): void
    {
        DB::table('plan_entitlements')->where('entitlement_code', 'dictation_links')->delete();
        DB::table('entitlements')->where('code', 'dictation_links')->delete();
        Schema::dropIfExists('listening_progress');
        Schema::dropIfExists('listening_segments');
        Schema::dropIfExists('listening_clips');
    }
};
