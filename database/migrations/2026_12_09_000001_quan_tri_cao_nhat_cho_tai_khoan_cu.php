<?php

// Tài khoản quản trị tạo bằng app:create-admin của bản đầu (G0) chỉ có is_staff, chưa có vai trò: vào được /admin nhưng
// không thấy mục nào. Gán vai trò Quản trị cao nhất cho các tài khoản đó, chỉ khi chưa ai giữ vai trò này.
// Chỉ sửa dữ liệu, không đổi cấu trúc; database mới (chưa có nhân viên) thì không làm gì.

use App\Support\QuanTri\VaiTroCaoNhat;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        $so = VaiTroCaoNhat::ganChoTaiKhoanCu();

        if (! app()->runningUnitTests()) {
            echo "  Quản trị cao nhất: đã gán cho {$so} tài khoản nhân viên chưa có vai trò.\n";
        }
    }

    public function down(): void
    {
        // Giữ nguyên: vai trò có thể đã được sửa tay ở trang Nhân viên
    }
};
