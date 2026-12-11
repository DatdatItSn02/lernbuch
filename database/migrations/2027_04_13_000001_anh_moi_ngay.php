<?php

// Giao diện L, đợt 3: ảnh mỗi ngày. Kho ảnh (daily_photos), từ vựng trên ảnh (daily_photo_words, lưu chữ của chính nó,
// không lưu mã thẻ), lịch và lịch sử (daily_photo_days, ngày là số YYYYMMDD). Chỉ thêm bảng. schema.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('daily_photos', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->string('code', 40)->charset('ascii')->collation('ascii_bin')->nullable()->comment('mã của ảnh nạp từ file; ảnh tải tay để NULL');
            $table->string('title_vi', 160);
            $table->string('title_en', 160)->nullable();
            $table->string('place', 160)->nullable();
            $table->string('alt_vi', 300)->nullable()->comment('mô tả ảnh cho trình đọc màn hình');
            $table->string('alt_en', 300)->nullable();
            $table->string('file', 80)->charset('ascii')->collation('ascii_bin')->nullable()->comment('tên gốc, không có đuôi cỡ và đuôi file; NULL = chưa có ảnh');
            $table->boolean('has_sizes')->default(false)->comment('1 = có đủ ba cỡ; 0 = chỉ một file gốc');
            $table->unsignedSmallInteger('width')->nullable();
            $table->unsignedSmallInteger('height')->nullable();
            $table->unsignedInteger('bytes')->default(0)->comment('tổng các file');
            $table->unsignedTinyInteger('focus_x')->default(50)->comment('điểm giữ khi cắt, 0 đến 100');
            $table->unsignedTinyInteger('focus_y')->default(50);
            $table->string('source_note', 500)->nullable()->comment('ghi chú nguồn, chỉ quản trị thấy');
            $table->string('status', 10)->charset('ascii')->collation('ascii_bin')->default('draft')->comment('draft, active, off');
            $table->unsignedInteger('created_at')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedInteger('updated_at')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->unsignedInteger('deleted_at')->nullable();
            $table->unsignedBigInteger('deleted_by')->nullable();
            $table->unique('code', 'uq_dphotos_code');
            $table->index('status', 'ix_dphotos_status');
            $table->index('created_by', 'ix_dphotos_created_by');
            $table->index('updated_by', 'ix_dphotos_updated_by');
            $table->index('deleted_by', 'ix_dphotos_deleted_by');
            $table->comment('Ảnh mỗi ngày: kho ảnh');
        });

        Schema::create('daily_photo_words', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->unsignedBigInteger('photo_id');
            $table->unsignedTinyInteger('sort')->default(0);
            $table->string('front', 120)->comment('chữ tiếng Đức, có mạo từ');
            $table->string('meaning_vi', 160);
            $table->string('meaning_en', 160)->nullable();
            $table->unsignedTinyInteger('x')->default(50)->comment('vị trí nhãn, phần trăm của ảnh');
            $table->unsignedTinyInteger('y')->default(50);
            $table->boolean('is_main')->default(false);
            $table->unsignedInteger('created_at')->nullable();
            $table->unsignedInteger('updated_at')->nullable();
            $table->index(['photo_id', 'sort'], 'ix_dpwords_photo');
            $table->comment('Ảnh mỗi ngày: từ vựng trên ảnh');
        });

        Schema::create('daily_photo_days', function (Blueprint $table) {
            $table->unsignedInteger('day')->primary()->comment('YYYYMMDD, nhãn lịch, không theo múi giờ');
            $table->unsignedBigInteger('photo_id');
            $table->boolean('pinned')->default(false);
            $table->unsignedInteger('created_at')->nullable();
            $table->unsignedInteger('updated_at')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->index(['photo_id', 'day'], 'ix_dpdays_photo');
            $table->index('updated_by', 'ix_dpdays_updated_by');
            $table->comment('Ảnh mỗi ngày: lịch và lịch sử');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('daily_photo_days');
        Schema::dropIfExists('daily_photo_words');
        Schema::dropIfExists('daily_photos');
    }
};
