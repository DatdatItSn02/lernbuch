<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Support\Doc\BaiDoc;
use App\Support\NoiDung;
use App\Support\TraTu;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Đo độ đầy đủ của tra chữ (giao diện L đợt 18d): chạy TraTu::timKhop trên mọi chữ của bài đọc và lời thoại đã xuất bản, in theo cấp
 * tỉ lệ chữ có nghĩa ở từng bước tìm và các chữ thiếu nhiều nhất. Chỉ đọc.
 */
class DoTraChu extends Command
{
    protected $signature = 'app:do-tra-chu {--thieu=200 : Số chữ thiếu nhiều nhất cần in}';

    protected $description = 'Đo tỉ lệ chữ trong bài đọc, lời thoại tra được nghĩa (chỉ đọc)';

    /** Cùng cách tách chữ với tachChu ở resources/js/app/components/CauBamDuoc.tsx. */
    private const CHU = "/[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*/u";

    public function handle(): int
    {
        $khach = new User;
        $nho = [];
        $theoCap = [];
        $thieu = [];

        foreach ($this->cacCau() as [$cap, $cau]) {
            preg_match_all(self::CHU, $cau, $m, PREG_OFFSET_CAPTURE);
            foreach ($m[0] as [$chu, $viTri]) {
                if (preg_match('/\p{N}/u', $chu) === 1) {
                    continue;
                }
                $dauCau = preg_match('/(^|[.!?:]["“”„»«\s–-]*)$/u', substr($cau, 0, $viTri)) === 1;
                $loai = $nho[$chu.($dauCau ? '|1' : '|0')] ??= self::loai($khach, $chu, $dauCau);
                $theoCap[$cap]['tong'] = ($theoCap[$cap]['tong'] ?? 0) + 1;
                $theoCap[$cap][$loai] = ($theoCap[$cap][$loai] ?? 0) + 1;

                if ($loai === 'thieu') {
                    $khoa = mb_strtolower($chu);
                    $thieu[$khoa] = ($thieu[$khoa] ?? 0) + 1;
                }
            }
        }

        if ($theoCap === []) {
            $this->warn('Chưa có bài đọc hay lời thoại nào đã xuất bản.');

            return self::SUCCESS;
        }

        ksort($theoCap);
        $this->line('Bước 1: đúng dạng từ; 2: bảng bất quy tắc; 3: bảng động từ; 4: cắt đuôi động từ; 5: cắt đuôi tính từ.');
        $this->line('"Trước" = bước 1 + 4 (cách tra trước đợt 18d). Tỉ lệ không kể chữ có thể là tên riêng.');
        $this->table(['Cấp', 'Chữ', 'Bước 1', '2', '3', '4', '5', 'Tên riêng', 'Thiếu', 'Trước', 'Sau'], array_map(function (int $cap, array $s): array {
            $so = fn (string $k): int => (int) ($s[$k] ?? 0);
            $mau = max(1, $so('tong') - $so('ten'));

            return [
                $cap === 0 ? '–' : (NoiDung::CAP[$cap] ?? (string) $cap), $so('tong'), $so('1'), $so('2'), $so('3'), $so('4'), $so('5'), $so('ten'), $so('thieu'),
                self::phanTram($so('1') + $so('4'), $mau), self::phanTram($mau - $so('thieu'), $mau),
            ];
        }, array_keys($theoCap), $theoCap));

        arsort($thieu);
        $in = array_slice($thieu, 0, max(0, (int) $this->option('thieu')), true);
        $this->line('Chữ thiếu nhiều nhất ('.count($in).' trên '.count($thieu).' chữ khác nhau):');
        $this->line(implode(', ', array_map(fn ($chu, int $lan) => "{$chu} {$lan}", array_keys($in), $in)));

        return self::SUCCESS;
    }

    /** '1' … '5' theo bước tìm ra, 'ten' (có thể là tên riêng), 'thieu'. */
    private static function loai(User $khach, string $chu, bool $dauCau): string
    {
        $kq = TraTu::timKhop($khach, $chu, $dauCau);

        if ($kq['khop'] !== []) {
            return (string) $kq['buoc'];
        }

        return $kq['lemma'] === null && ! $dauCau && preg_match('/^\p{Lu}/u', $chu) === 1 ? 'ten' : 'thieu';
    }

    /** @return iterable<array{int, string}> cấp (0: chưa xếp) và đoạn chữ */
    private function cacCau(): iterable
    {
        foreach (BaiDoc::thuVien()->orderBy('id')->select(['id', 'level', 'body'])->cursor() as $b) {
            foreach (BaiDoc::doan((string) $b->body) as $doan) {
                yield [(int) $b->level, $doan];
            }
        }

        $cau = DB::table('listening_segments as s')->join('listening_clips as c', 'c.id', '=', 's.clip_id')->where('c.status', 'published')
            ->whereNull('c.deleted_at')->whereNull('c.owner_user_id')->where('c.lang', NoiDung::LANG)->orderBy('s.id')->select(['c.level', 's.text']);
        foreach ($cau->cursor() as $s) {
            yield [(int) $s->level, (string) $s->text];
        }
    }

    private static function phanTram(int $tu, int $mau): string
    {
        return number_format($tu / $mau * 100, 1, ',', '.').'%';
    }
}
