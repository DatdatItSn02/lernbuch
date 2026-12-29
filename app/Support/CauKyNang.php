<?php

namespace App\Support;

/**
 * Câu của phần "Một câu, sáu cách học" ở trang giới thiệu: mỗi ngày một ảnh và một câu (người dùng 29/12). Bảy câu cùng một khung
 * "Ich … eine … und einen ….", nên phần Ngữ pháp, Bài tập, Viết làm thử được y như nhau; danh từ đi với "eine" luôn là die, danh từ
 * đi với "einen" luôn là der. Ảnh là ảnh bìa có sẵn, phải thấy rõ ít nhất danh từ die.
 *
 * File đọc: public/am-thanh (docs/viec-giong-lernbuch.md mục 10). luc: lúc giọng đọc bắt đầu từng từ (ms, đo trên file đọc);
 * đổi câu thì tạo file mới, xoá file cũ và đo lại.
 */
final class CauKyNang
{
    /** @var list<array{anh: string, y: int, v: string, die: string, der: string, luc: list<int>}> */
    public const CAC = [
        ['anh' => 'k04', 'y' => 66, 'v' => 'nehme', 'die' => 'Zimtschnecke', 'der' => 'Kaffee', 'luc' => [30, 170, 360, 600, 1400, 1540, 1780]],
        ['anh' => 'ls-a2-12', 'y' => 84, 'v' => 'sehe', 'die' => 'Kirche', 'der' => 'Berg', 'luc' => [30, 170, 400, 560, 900, 1120, 1290]],
        ['anh' => 'ls-a2-01', 'y' => 66, 'v' => 'schreibe', 'die' => 'Karte', 'der' => 'Brief', 'luc' => [30, 170, 640, 800, 1130, 1360, 1530]],
        ['anh' => 'ch-36', 'y' => 40, 'v' => 'male', 'die' => 'Brücke', 'der' => 'Turm', 'luc' => [30, 170, 540, 650, 1050, 1200, 1440]],
        ['anh' => 'ls-a2-25', 'y' => 48, 'v' => 'kaufe', 'die' => 'Paprika', 'der' => 'Salat', 'luc' => [30, 170, 480, 640, 1200, 1360, 1600]],
        ['anh' => 'ls-a1-14', 'y' => 46, 'v' => 'brauche', 'die' => 'Uhr', 'der' => 'Tisch', 'luc' => [30, 170, 490, 710, 970, 1200, 1360]],
        ['anh' => 'ls-a2-08', 'y' => 60, 'v' => 'höre', 'die' => 'Gitarre', 'der' => 'Bass', 'luc' => [30, 170, 620, 800, 1360, 1520, 1690]],
    ];

    /** Số thứ tự câu của một ngày (YYYYMMDD): hai ngày liền nhau luôn khác câu, sau bảy ngày thì quay lại. */
    public static function soCua(int $ngay): int
    {
        $ngayThu = intdiv((int) gmmktime(12, 0, 0, intdiv($ngay, 100) % 100, $ngay % 100, intdiv($ngay, 10000)), 86400);

        return $ngayThu % count(self::CAC);
    }

    /** Câu trọn, đúng chữ đã đọc trong file. */
    public static function cau(int $so): string
    {
        $c = self::CAC[$so];

        return "Ich {$c['v']} eine {$c['die']} und einen {$c['der']}.";
    }

    /** Từ mẫu của phần Nói. */
    public static function mau(int $so): string
    {
        return 'die '.self::CAC[$so]['die'];
    }

    /**
     * Phần theo tiếng giao diện: nghĩa động từ, danh từ die, danh từ der, câu dịch, nhãn mẹo đọc, lời chấm mẫu của phần Nói.
     *
     * @return array{v: string, die: string, der: string, dich: string, meo: string, noi: string}
     */
    public static function chu(int $so): array
    {
        [$v, $die, $der, $dich, $meo, $noi] = match (self::CAC[$so]['die']) {
            'Kirche' => [__('nhìn thấy'), __('nhà thờ'), __('ngọn núi'), __('Tôi nhìn thấy một nhà thờ và một ngọn núi.'), __('ch như trong ich'), __('Ví dụ một lần chấm: chữ ch đọc nhẹ như trong „ich“.')],
            'Karte' => [__('viết'), __('tấm thiệp'), __('lá thư'), __('Tôi viết một tấm thiệp và một lá thư.'), __('e cuối đọc nhẹ'), __('Ví dụ một lần chấm: chữ e ở cuối đọc rất nhẹ.')],
            'Brücke' => [__('vẽ'), __('cây cầu'), __('ngọn tháp'), __('Tôi vẽ một cây cầu và một ngọn tháp.'), __('ü tròn môi'), __('Ví dụ một lần chấm: ü là đọc i mà môi tròn.')],
            'Paprika' => [__('mua'), __('quả ớt chuông'), __('cây xà lách'), __('Tôi mua một quả ớt chuông và một cây xà lách.'), 'PA-pri-ka', __('Ví dụ một lần chấm: nhấn vào âm đầu.')],
            'Uhr' => [__('cần'), __('đồng hồ'), __('cái bàn'), __('Tôi cần một cái đồng hồ và một cái bàn.'), __('h không đọc'), __('Ví dụ một lần chấm: chữ h câm, chữ u kéo dài.')],
            'Gitarre' => [__('nghe thấy'), __('đàn ghi-ta'), __('đàn bass'), __('Tôi nghe thấy một cây ghi-ta và một cây bass.'), 'Gi-TAR-re', __('Ví dụ một lần chấm: nhấn vào âm giữa.')],
            default => [__('lấy'), __('bánh cuộn quế'), __('cà phê'), __('Cho tôi một bánh cuộn quế và một cà phê.'), 'Z = ts', __('Ví dụ một lần chấm: chữ Z đọc là „ts“.')],
        };

        return ['v' => $v, 'die' => $die, 'der' => $der, 'dich' => $dich, 'meo' => $meo, 'noi' => $noi];
    }
}
