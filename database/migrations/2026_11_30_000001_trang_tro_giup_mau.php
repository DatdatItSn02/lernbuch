<?php

// G2 tuần 3: thêm trang Câu hỏi thường gặp (pages, slug faq.vi) với 12 câu soạn sẵn. Chỉ thêm dữ liệu, không đổi cấu trúc;
// đã có faq.vi thì không đụng.

use App\Support\HoTro\TroGiup;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        TroGiup::napMau();
    }

    public function down(): void
    {
        // Giữ nguyên: trang có thể đã được quản trị sửa
    }
};
