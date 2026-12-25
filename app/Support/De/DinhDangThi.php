<?php

namespace App\Support\De;

use stdClass;

/**
 * Định dạng dùng trong chế độ thi (đề thi thử đợt 26): các phần của đề gom thành phần thi (Hören, Lesen, Schreiben, Sprechen),
 * số phút từng phần thi và số lần nghe từng Teil của Hören. Chỉ là định dạng của kỳ thi (trang "Weitere Informationen" và dòng
 * "einmal / zweimal" ở tờ Kandidatenblätter của bộ đề mẫu chính thức trên goethe.de, xem 25/12/2026), không có nội dung đề nào.
 */
final class DinhDangThi
{
    /** Số lần nghe khi đề không thuộc họ nào dưới đây, hay họ đó không có Teil thứ k. */
    public const LAN_NGHE_MAC_DINH = 2;

    /**
     * Phút từng phần thi và số lần nghe từng Teil của Hören, theo họ đề (mã dt-<họ>-NN).
     *
     * @var array<string, array{minutes: array<string, int>, plays: list<int>}>
     */
    private const HO = [
        'goethe-a1' => ['minutes' => ['listen' => 20, 'read' => 25, 'write' => 20, 'speak' => 15], 'plays' => [2, 1, 2]],
        'goethe-a2' => ['minutes' => ['read' => 30, 'listen' => 30, 'write' => 30, 'speak' => 15], 'plays' => [2, 1, 1, 2]],
        'goethe-b1' => ['minutes' => ['read' => 65, 'listen' => 40, 'write' => 60, 'speak' => 30], 'plays' => [2, 1, 1, 2]],
    ];

    /**
     * @param  list<array{id: int, skill: string}>  $phan  các phần của đề theo thứ tự (DeLuyen::cacPhan)
     * @return array{modules: list<array{skill: string, minutes: int|null, parts: list<int>}>, plays: array<int, int>|stdClass}
     */
    public static function cua(stdClass $de, array $phan): array
    {
        $moDun = [];

        // Các phần liền nhau cùng kỹ năng là một phần thi
        foreach ($phan as $p) {
            $cuoi = count($moDun) - 1;

            if ($cuoi >= 0 && $moDun[$cuoi]['skill'] === $p['skill']) {
                $moDun[$cuoi]['parts'][] = (int) $p['id'];
            } else {
                $moDun[] = ['skill' => (string) $p['skill'], 'minutes' => null, 'parts' => [(int) $p['id']]];
            }
        }

        $ho = self::HO[self::ho($de)] ?? null;
        $phut = (int) ($de->minutes ?? 0);

        if (count($moDun) === 1) {
            $moDun[0]['minutes'] = $phut;
        } elseif ($ho !== null) {
            $theoBang = array_map(fn (array $m) => $ho['minutes'][$m['skill']] ?? null, $moDun);
            $kyNang = array_column($moDun, 'skill');

            // Chỉ dùng bảng khi mỗi kỹ năng là đúng một phần thi và tổng bảng khớp số phút của đề; không thì cả đề một đồng hồ
            if (! in_array(null, $theoBang, true) && count(array_unique($kyNang)) === count($kyNang) && array_sum($theoBang) === $phut) {
                foreach ($theoBang as $i => $so) {
                    $moDun[$i]['minutes'] = $so;
                }
            }
        }

        $lan = [];
        $k = 0;

        foreach ($phan as $p) {
            if ($p['skill'] === 'listen') {
                $lan[(int) $p['id']] = $ho['plays'][$k] ?? self::LAN_NGHE_MAC_DINH;
                $k++;
            }
        }

        return ['modules' => $moDun, 'plays' => $lan === [] ? new stdClass : $lan];
    }

    /** Họ đề từ mã: dt-goethe-a1-01 → goethe-a1, dt-goethe-b1-03-h → goethe-b1; mã khác thì chuỗi rỗng. */
    public static function ho(stdClass $de): string
    {
        return preg_match('/^dt-(.+)-\d{2}(?:-[lhsp])?$/', (string) ($de->code ?? ''), $m) === 1 ? $m[1] : '';
    }
}
