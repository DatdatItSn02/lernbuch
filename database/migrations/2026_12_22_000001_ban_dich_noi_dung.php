<?php

// G3 tuần 3: bản dịch (máy hoặc người) của các chuỗi nội dung chỉ có tiếng Việt (đoạn bài ngữ pháp, giải thích bài tập,
// tên bộ, ghi chú thẻ…). Một dòng cho một chuỗi gốc khác nhau, khoá bằng mã băm của chuỗi gốc: chuỗi trùng chỉ dịch một lần,
// sửa chuỗi gốc thì bản dịch cũ tự hết hiệu lực. Chỉ thêm bảng; schema.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('content_translations', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->string('lang', 8)->charset('ascii')->collation('ascii_bin')->comment('tiếng đích, vd en');
            $table->char('src_hash', 64)->charset('ascii')->collation('ascii_bin')->comment('sha256 của chuỗi gốc đã chuẩn hoá (NFC, bỏ khoảng trắng hai đầu)');
            $table->text('src_text')->comment('chuỗi gốc nguyên văn, cho người duyệt');
            $table->text('text')->comment('bản dịch');
            $table->string('kind', 30)->charset('ascii')->collation('ascii_bin')->comment('chỗ gặp chuỗi lần đầu: grammar_text, ex_explanation, card_note…');
            $table->string('ref', 160)->nullable()->comment('slug bài, slug bộ hoặc card_key gặp lần đầu');
            $table->string('origin', 10)->charset('ascii')->collation('ascii_bin')->default('machine')->comment('machine, human');
            $table->string('model', 60)->charset('ascii')->collation('ascii_bin')->nullable()->comment('model đã dịch');
            $table->unsignedInteger('reviewed_at')->nullable()->comment('NULL = chưa duyệt');
            $table->unsignedBigInteger('reviewed_by')->nullable();
            $table->unsignedInteger('created_at')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedInteger('updated_at')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->unique(['lang', 'src_hash'], 'uq_ctr_hash');
            $table->index(['lang', 'reviewed_at'], 'ix_ctr_review');
            $table->index('kind', 'ix_ctr_kind');
            $table->index('reviewed_by', 'ix_ctr_reviewed_by');
            $table->index('created_by', 'ix_ctr_created_by');
            $table->index('updated_by', 'ix_ctr_updated_by');
            $table->comment('Bản dịch của chuỗi nội dung chỉ có tiếng Việt, khoá theo chuỗi gốc; chưa duyệt thì hiện kèm nhãn');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('content_translations');
    }
};
