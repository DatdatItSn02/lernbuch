<?php

namespace App\Support;

/**
 * Sáu chặng từ A1 đến C2 kể như một lần leo núi, dùng chung cho các trang trước khi vào app: trang giới thiệu (lộ trình),
 * trang ngữ pháp công khai và bảng giá. Mỗi chặng một đoạn của cùng dãy núi, thấp dần lên cao, và một câu tiếng Đức nói được ở chặng đó.
 * Ảnh: public/img/chang/day-nui6-*.jpg (nguồn ở design/anh-day-nui.json); giọng đọc của câu: public/am-thanh.
 */
final class Chang
{
    public const CAC = [1, 2, 3, 4, 5, 6];

    /**
     * Dãy núi cho cả sáu chặng, đi lên từ trái sang phải (người dùng 30/12): sáu ảnh khác nhau ghép thành một file bằng
     * tools/anh-chang/ghep_day_nui.py, sườn núi ảnh này nối vào ảnh kế. Bậc thứ n là ô cửa nhìn vào phần thứ n, chỗ cắt ở
     * resources/css/bac-thang.css. Đổi ảnh thì đặt tên file mới.
     */
    public const DAY_NUI = ['rong' => [800, 1600, 2304], 'ti' => [2304, 1711], 'mau' => '#686f64'];

    /** Câu tiếng Đức của từng chặng: cùng một người, từ ly cà phê đầu tiên tới lúc nghe ra điều không được nói. */
    public const CAU = [
        1 => 'Einen Kaffee, bitte!',
        2 => 'Gestern waren wir am See und haben gegrillt.',
        3 => 'Ich möchte bei Ihnen eine Ausbildung machen.',
        4 => 'Das sehe ich anders, und zwar aus zwei Gründen.',
        5 => 'Meine Arbeit untersucht, warum Menschen umziehen.',
        6 => 'Was er verschweigt, sagt mehr als jedes Wort.',
    ];

    /** Cấp này có trên thang không: cấp lạ (0, 7) thì trang không vẽ bậc. */
    public static function co(int $cap): bool
    {
        return in_array($cap, self::CAC, true);
    }

    /** Địa chỉ file ảnh dãy núi, rộng $rong px (một trong DAY_NUI['rong']). */
    public static function dayNui(int $rong): string
    {
        return asset("img/chang/day-nui6-{$rong}.jpg");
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
