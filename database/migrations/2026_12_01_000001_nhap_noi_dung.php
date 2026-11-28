<?php

// G2 tuần 4: nhập nội dung trong trang quản trị (kiểm tra, chạy thử, duyệt, nhập, xuất bản, hoàn tác). Lượt nhập có thêm
// nguồn, mã băm file, người duyệt, người xuất bản, người hoàn tác; bảng mới ghi từng mục của lượt nhập (sẽ làm gì, khác gì,
// bản trước để hoàn tác). Chỉ thêm, không bỏ cột nào. schema.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('content_imports', function (Blueprint $table) {
            $table->string('kind', 20)->charset('ascii')->collation('ascii_bin')
                ->comment('json_v1 (file lernbuch-import); lượt cũ: cards, exercises, grammar, verbs, lernbuch_db')->change();
            $table->string('status', 20)->charset('ascii')->collation('ascii_bin')->default('queued')
                ->comment('invalid, checked, approved, importing, imported, publishing, published, undoing, undone, failed; lượt cũ: queued, running, done')->change();
            $table->unsignedSmallInteger('source_id')->nullable();
            $table->char('file_hash', 64)->charset('ascii')->collation('ascii_bin')->nullable()->comment('sha256 của file');
            $table->json('meta')->nullable()->comment('nguồn, generated_by, cảnh báo, chữ còn thiếu audio');
            $table->unsignedBigInteger('reviewed_by')->nullable();
            $table->unsignedInteger('reviewed_at')->nullable();
            $table->unsignedInteger('imported_at')->nullable();
            $table->unsignedBigInteger('published_by')->nullable();
            $table->unsignedInteger('published_at')->nullable();
            $table->unsignedBigInteger('undone_by')->nullable();
            $table->unsignedInteger('undone_at')->nullable();
            $table->unsignedInteger('updated_at')->nullable();
            $table->index('source_id', 'ix_imports_source');
            $table->index('reviewed_by', 'ix_imports_reviewed_by');
            $table->index('published_by', 'ix_imports_published_by');
            $table->index('undone_by', 'ix_imports_undone_by');
        });

        Schema::create('content_import_items', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('import_id');
            $table->string('kind', 12)->charset('ascii')->collation('ascii_bin')->comment('topic, card, chapter, grammar, set, exercise, verb');
            $table->string('item_key', 160)->charset('utf8mb4')->collation('utf8mb4_bin')->comment('khoá của mục trong file');
            $table->unsignedInteger('position')->default(0)->comment('thứ tự trong file');
            $table->string('action', 10)->charset('ascii')->collation('ascii_bin')->comment('create, update, same');
            $table->boolean('selected')->default(true)->comment('người duyệt bỏ chọn thì 0');
            $table->unsignedBigInteger('target_id')->nullable()->comment('dòng ở bảng đích');
            $table->json('data')->comment('goc: mục trong file; dong: dòng sẽ ghi; con: phần con');
            $table->json('diff')->nullable()->comment('[{field, old, new}] khi update');
            $table->json('before')->nullable()->comment('bản trước khi áp dụng, để hoàn tác');
            $table->string('state', 10)->charset('ascii')->collation('ascii_bin')->default('pending')
                ->comment('pending, drafted, applied, reverted, skipped');
            $table->unsignedInteger('created_at')->nullable();
            $table->unsignedInteger('updated_at')->nullable();
            $table->unique(['import_id', 'kind', 'item_key'], 'uq_import_items');
            $table->index(['target_id', 'kind'], 'ix_import_items_target');
            $table->comment('Từng mục của một lượt nhập: sẽ làm gì, khác gì, bản trước để hoàn tác');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('content_import_items');

        Schema::table('content_imports', function (Blueprint $table) {
            $table->dropIndex('ix_imports_source');
            $table->dropIndex('ix_imports_reviewed_by');
            $table->dropIndex('ix_imports_published_by');
            $table->dropIndex('ix_imports_undone_by');
            $table->dropColumn(['source_id', 'file_hash', 'meta', 'reviewed_by', 'reviewed_at', 'imported_at', 'published_by', 'published_at', 'undone_by', 'undone_at', 'updated_at']);
            $table->string('kind', 20)->charset('ascii')->collation('ascii_bin')->comment('cards, exercises, grammar, verbs, lernbuch_db')->change();
            $table->string('status', 20)->charset('ascii')->collation('ascii_bin')->default('queued')->comment('queued, running, done, failed')->change();
        });
    }
};
