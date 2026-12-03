<?php

// G3 tuần 9: Sổ lỗi (thay Sentry). Mỗi loại lỗi một dòng (khoá theo fingerprint), đếm số lần; lỗi máy chủ, lệnh và lỗi của app.
// Chỉ thêm bảng; schema.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('error_events', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->char('fingerprint', 40)->charset('ascii')->collation('ascii_bin')->comment('sha1 nhận dạng một loại lỗi');
            $table->string('source', 10)->charset('ascii')->collation('ascii_bin')->comment('server | command | client');
            $table->string('class', 191)->nullable()->comment('lớp ngoại lệ (máy chủ) hoặc error | promise | react (app)');
            $table->string('message', 500);
            $table->string('location', 255)->nullable()->comment('file:dòng (máy chủ) hoặc đường dẫn trong app');
            $table->text('stack')->nullable()->comment('lần gần nhất, tối đa 8000 ký tự');
            $table->json('context')->nullable()->comment('method, path, route, user_id, ua: không có IP, không có nội dung nhập');
            $table->string('build', 40)->charset('ascii')->collation('ascii_bin')->nullable()->comment('mã bản build lúc ghi lần gần nhất');
            $table->unsignedInteger('count')->default(1);
            $table->unsignedInteger('first_seen_at');
            $table->unsignedInteger('last_seen_at');
            $table->unsignedInteger('notified_at')->nullable()->comment('đã có trong thư tóm tắt');
            $table->unsignedInteger('resolved_at')->nullable();
            $table->unsignedBigInteger('resolved_by')->nullable();
            $table->unique('fingerprint', 'uq_error_fingerprint');
            $table->index(['resolved_at', 'last_seen_at'], 'ix_error_open');
            $table->index('resolved_by', 'ix_error_resolved_by');
            $table->comment('Sổ lỗi: mỗi loại lỗi một dòng, đếm số lần');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('error_events');
    }
};
