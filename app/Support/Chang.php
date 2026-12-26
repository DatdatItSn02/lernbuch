<?php

namespace App\Support;

/**
 * Sáu chặng từ A1 đến C2 kể như một lần leo núi, dùng chung cho các trang trước khi vào app: trang giới thiệu (lộ trình),
 * trang ngữ pháp công khai và bảng giá. Mỗi chặng một ảnh, từ thung lũng lên đỉnh, và một câu tiếng Đức nói được ở chặng đó.
 * Ảnh: public/img/chang (nguồn ở design/anh-chang.json) và ảnh bìa dinh-nui; giọng đọc của câu: public/am-thanh.
 */
final class Chang
{
    public const CAC = [1, 2, 3, 4, 5, 6];

    /** cấp => [ảnh nhỏ, rộng, ảnh lớn, rộng, điểm giữ x, y, màu nền lúc chờ ảnh] */
    private const ANH = [
        1 => ['img/chang/0-800.jpg', 800, 'img/chang/0-1600.jpg', 1600, 60, 62, '#626a60'],
        2 => ['img/chang/1-800.jpg', 800, 'img/chang/1-1600.jpg', 1600, 36, 62, '#71562a'],
        3 => ['img/chang/2-800.jpg', 800, 'img/chang/2-1600.jpg', 1600, 56, 60, '#6f7262'],
        4 => ['img/chang/3-800.jpg', 800, 'img/chang/3-1600.jpg', 1600, 45, 66, '#6a7784'],
        5 => ['img/chang/4-800.jpg', 800, 'img/chang/4-1600.jpg', 1600, 24, 50, '#a692a3'],
        6 => ['anh/bia/dinh-nui-600.jpg', 600, 'anh/bia/dinh-nui-1200.jpg', 1200, 30, 34, '#645f54'],
    ];

    /** Câu tiếng Đức của từng chặng: cùng một người, từ ly cà phê đầu tiên tới lúc nghe ra điều không được nói. */
    public const CAU = [
        1 => 'Einen Kaffee, bitte!',
        2 => 'Gestern waren wir am See und haben gegrillt.',
        3 => 'Ich möchte bei Ihnen eine Ausbildung machen.',
        4 => 'Das sehe ich anders, und zwar aus zwei Gründen.',
        5 => 'Meine Arbeit untersucht, warum Menschen umziehen.',
        6 => 'Was er verschweigt, sagt mehr als jedes Wort.',
    ];

    /** @return array{nho: string, lon: string, rongNho: int, rongLon: int, x: int, y: int, mau: string}|null */
    public static function anh(int $cap): ?array
    {
        $a = self::ANH[$cap] ?? null;

        return $a === null ? null : ['nho' => asset($a[0]), 'rongNho' => $a[1], 'lon' => asset($a[2]), 'rongLon' => $a[3], 'x' => $a[4], 'y' => $a[5], 'mau' => $a[6]];
    }

    /** Việc làm được ở chặng này; chuỗi rỗng khi ngoài thang. */
    public static function viec(int $cap): string
    {
        return match ($cap) {
            1 => __('Chào hỏi, gọi món'),
            2 => __('Kể chuyện hằng ngày'),
            3 => __('Đi làm, đi học nghề'),
            4 => __('Tranh luận, viết thư dài'),
            5 => __('Học đại học'),
            6 => __('Nghe ra cả điều không nói'),
            default => '',
        };
    }

    /** Nghĩa của câu tiếng Đức ở chặng này. */
    public static function dich(int $cap): string
    {
        return match ($cap) {
            1 => __('Cho tôi một cà phê!'),
            2 => __('Hôm qua bọn mình ra hồ và nướng đồ ăn.'),
            3 => __('Tôi muốn học nghề ở chỗ anh chị.'),
            4 => __('Tôi nghĩ khác, vì hai lý do.'),
            5 => __('Luận văn của tôi tìm hiểu vì sao người ta chuyển nhà.'),
            6 => __('Điều anh ấy không nói ra còn nhiều hơn mọi lời nói.'),
            default => '',
        };
    }

    /**
     * Địa chỉ file đọc sẵn của một câu trong public/am-thanh, tên theo chữ như bộ giọng Lernbuch (AmThanh::hash); null khi chưa có file,
     * trang bỏ nút nghe. Đổi chữ thì tạo lại file: docs/viec-giong-lernbuch.md mục 10.
     */
    public static function amThanh(string $chu): ?string
    {
        $tep = 'am-thanh/'.AmThanh::hash(AmThanh::GIONG_CHINH, $chu).'.mp3';

        return is_file(public_path($tep)) ? asset($tep) : null;
    }
}
