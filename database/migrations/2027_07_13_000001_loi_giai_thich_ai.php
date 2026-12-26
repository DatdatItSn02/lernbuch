<?php

// Lời giải thích từ do AI viết, lưu dùng chung (người dùng 26/12/2026: bấm một lần thì lưu lại, lần sau không tốn token, người khác cũng
// xem được). Một dòng cho một thẻ và một tiếng giao diện. Không ghi người học nào đã bấm: created_by, updated_by chỉ là nhân viên sửa.
// Chỉ thêm bảng; schema.sql đã sửa theo. Chi tiết: docs/viec-giai-thich-chung.md.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('card_ai_explanations', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->unsignedBigInteger('card_id');
            $table->string('lang', 8)->charset('ascii')->collation('ascii_bin')->comment('tiếng của lời giải thích: tiếng giao diện của người đã hỏi (vi, en)');
            $table->json('content')->comment('{meaning, usage, examples: [{de, vi}], common_mistakes: [chuỗi]}: khuôn word của KhuonAi');
            $table->char('src_hash', 64)->charset('ascii')->collation('ascii_bin')->comment('sha256 của từ và nghĩa đã gửi AI: thẻ đổi từ hay nghĩa thì bản chưa duyệt hết hiệu lực');
            $table->char('cache_hash', 64)->charset('ascii')->collation('ascii_bin')->nullable()->comment('mục ai_cache của câu trả lời này, xoá cùng khi xoá dòng');
            $table->unsignedInteger('prompt_id')->nullable();
            $table->string('model', 60)->charset('ascii')->collation('ascii_bin')->nullable()->comment('model đã viết');
            $table->unsignedInteger('reviewed_at')->nullable()->comment('NULL = chưa duyệt (app ghi rõ AI viết, có thể sai)');
            $table->unsignedBigInteger('reviewed_by')->nullable();
            $table->unsignedInteger('created_at')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedInteger('updated_at')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->unique(['card_id', 'lang'], 'uq_cae_card');
            $table->index('reviewed_at', 'ix_cae_review');
            $table->index('prompt_id', 'ix_cae_prompt');
            $table->index('reviewed_by', 'ix_cae_reviewed_by');
            $table->index('created_by', 'ix_cae_created_by');
            $table->index('updated_by', 'ix_cae_updated_by');
            $table->comment('Lời giải thích từ do AI viết, lưu một lần cho mọi người; chưa duyệt thì hiện kèm lời nhắc AI có thể sai');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('card_ai_explanations');
    }
};
