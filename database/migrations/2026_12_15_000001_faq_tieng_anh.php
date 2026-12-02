<?php

// G3 tuần 2: thêm bản tiếng Anh của Câu hỏi thường gặp (pages, slug faq.en) với 12 câu soạn sẵn. Chỉ thêm dữ liệu, không đổi
// cấu trúc; đã có faq.en thì không đụng, faq.vi giữ nguyên.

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
