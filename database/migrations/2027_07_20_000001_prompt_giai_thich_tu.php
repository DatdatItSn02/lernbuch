<?php

// Lời nhắc "Giải thích từ" bản 2 (người dùng 01/01/2027: bỏ phần thêm ví dụ): AI thôi viết câu ví dụ và chỉ nói về chính từ tiếng Đức đó
// (App\Support\Ai\PromptBan2). seed.sql chỉ thêm dòng chưa có nên database đã nạp phải nâng ở đây; database mới thì seed ghi thẳng chữ bản 2.
// Ai đã sửa lời nhắc này ở trang quản trị thì giữ bản của người đó. Lời giải thích đã lưu không đổi. Cách làm: docs/viec-giai-thich-chung.md.

use App\Support\Ai\PromptBan2;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        PromptBan2::nangCap();
    }

    public function down(): void
    {
        // Chỉ thêm bản mới và tắt bản cũ: muốn quay lại thì bấm "Dùng bản này" ở trang Prompt
    }
};
