<?php

namespace App\Support;

use Illuminate\Http\Request;

/**
 * Giao diện của website. Từ đợt 9 của giao diện L (docs/viec-giao-dien-l-dot-9.md) chỉ còn một giao diện là L: không còn
 * công tắc trong settings, cookie xem thử, trang quản trị hay lệnh đổi giao diện. Thẻ <html> vẫn mang data-skin="l" vì app học
 * đọc nó (lib/giaoDien.ts) cho tới khi gỡ xong các nhánh giao diện cũ trong code app (đợt 9, bước 9c).
 */
final class GiaoDien
{
    public const L = 'l';

    /** Giao diện chung của website: luôn là L. */
    public static function chung(): string
    {
        return self::L;
    }

    /** Giao diện của một request: luôn là L (giữ chữ ký để các trang Blade không phải đổi). */
    public static function cuaRequest(Request $request): string
    {
        return self::L;
    }

    /** Màu thanh trình duyệt (thẻ meta theme-color, theme_color của manifest): màu chữ xanh mực. */
    public static function mauThanh(string $ma = self::L): string
    {
        return '#161a25';
    }

    /** Màu nền lúc app đã cài đang mở (background_color của manifest): màu giấy bản sáng. */
    public static function mauNen(string $ma = self::L): string
    {
        return '#faf6f1';
    }
}
