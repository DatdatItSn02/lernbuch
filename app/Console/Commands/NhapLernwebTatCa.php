<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use RuntimeException;
use Symfony\Component\Console\Input\ArrayInput;
use Symfony\Component\Console\Output\BufferedOutput;

/**
 * Nhập đủ các gói Lernweb Đức–Anh một lần theo thứ tự và tự kiểm số lượng (docs/viec-de-en-dot-9.md).
 * Không có tham số vị trí để workflow dien-tap nhận được.
 */
class NhapLernwebTatCa extends Command
{
    protected $signature = 'app:nhap-lernweb-tat-ca
        {--ghi : ghi vào database (không có thì chỉ chạy thử)}
        {--ban-nhap : ghi nháp thay vì xuất bản}
        {--kiem : so số đọc được với config lernweb.mong_doi}
        {--khong-doi : (cùng --ghi) mọi mục ghi phải 0 tạo, 0 sửa}
        {--bo-qua-thieu : gói thiếu file không làm lệnh thất bại}
        {--chi= : chỉ chạy một gói}
        {--goc= : thư mục gốc (mặc định LERNWEB_GOC hoặc ~/lernbuch/shared/lernweb)}';

    protected $description = 'Nhập đủ các gói Lernweb Đức–Anh theo thứ tự, tự kiểm số lượng';

    /** Thứ tự cố định và thư mục con của từng gói (gói tu-vi, bo-sung, ban-dich đọc file trong mã nguồn, gói nghe đọc database: nhận thư mục gốc). */
    public const GOI = ['tu-vung' => 'lo-trinh', 'tu-chu-de' => 'lo-trinh', 'cum-tu' => 'lo-trinh', 'tu-vi' => null, 'khoa-hoc' => 'lo-trinh', 'doc' => 'lesen', 'viet' => 'schreiben', 'noi' => 'sprechen', 'nghe' => null, 'bo-sung' => null, 'ban-dich' => null];

    public function handle(): int
    {
        $goc = rtrim($this->thuMucGoc(), '/');
        $ds = array_keys(self::GOI);

        if (is_string($chi = $this->option('chi')) && $chi !== '') {
            if (! array_key_exists($chi, self::GOI)) {
                $this->error("Không có gói \"{$chi}\". Các gói: ".implode(', ', $ds).'.');

                return 2;
            }
            $ds = [$chi];
        }

        $ghi = (bool) $this->option('ghi');
        $mongDoi = (array) config('lernweb.mong_doi', []);
        $ketQua = [];
        $lech = [];

        $this->line("Thư mục gốc: {$goc}");

        foreach ($ds as $goi) {
            $con = self::GOI[$goi];
            $thuMuc = $con !== null && is_dir("{$goc}/{$con}") ? "{$goc}/{$con}" : $goc;
            $tep = tempnam(sys_get_temp_dir(), 'lw');
            $thamSo = ['goi' => $goi, 'nguon' => $thuMuc, '--json' => $tep];

            if ($ghi) {
                $thamSo['--ghi'] = true;
            }
            if ($this->option('ban-nhap')) {
                $thamSo['--ban-nhap'] = true;
            }

            $this->newLine();
            $this->line("== {$goi} ==");
            $ra = new BufferedOutput;
            // Chạy thẳng lệnh con với output riêng (Artisan::call lồng nhau ghi đè output của lần gọi ngoài)
            $con = $this->getApplication()?->find('app:nhap-lernweb') ?? throw new RuntimeException('Không thấy lệnh app:nhap-lernweb.');
            $vao = new ArrayInput($thamSo);
            $vao->setInteractive(false);
            $ma = $con->run($vao, $ra);
            $chu = $ra->fetch();
            $this->output->write($chu);

            $bc = json_decode((string) @file_get_contents($tep), true);
            @unlink($tep);
            $bc = is_array($bc) && $bc !== [] ? $bc : null;

            $kq = match (true) {
                $ma === 0 => 'xong',
                $ma === 2 && $goi === 'nghe' && ! $ghi && str_contains($chu, 'khoa-hoc') => 'chờ khoa-hoc',
                $ma === 2 && $goi === 'tu-vi' && ! $ghi && str_contains($chu, 'tu-vung') => 'chờ tu-vung',
                $ma === 2 => 'thiếu',
                default => 'lỗi',
            };
            $ketQua[$goi] = ['kq' => $kq, 'bc' => $bc];

            if ($kq === 'xong' && $bc !== null) {
                if ($this->option('kiem')) {
                    array_push($lech, ...self::lechSo($goi, (array) ($bc['so'] ?? []), (array) ($mongDoi[$goi] ?? [])));
                }
                if ($ghi && $this->option('khong-doi')) {
                    foreach ((array) ($bc['ghi'] ?? []) as $muc => $g) {
                        if (($g['tao'] ?? 0) > 0 || ($g['sua'] ?? 0) > 0) {
                            $lech[] = "✘ {$goi}.{$muc}: tạo {$g['tao']}, sửa {$g['sua']}";
                        }
                    }
                }
            }

            gc_collect_cycles();
        }

        return $this->tomTat($ketQua, $lech);
    }

    /**
     * Các dòng lệch giữa số đọc được và số mong đợi.
     *
     * @param  array<string, int>  $so
     * @param  array<string, int>  $mong
     * @return list<string>
     */
    public static function lechSo(string $goi, array $so, array $mong): array
    {
        $lech = [];

        foreach ($mong as $muc => $n) {
            if (str_starts_with($muc, 'tong:')) {
                $tien = substr($muc, 5);
                $co = array_filter($so, fn ($k) => str_starts_with((string) $k, $tien), ARRAY_FILTER_USE_KEY);
                $doc = $co === [] ? null : array_sum($co);
            } else {
                $doc = $so[$muc] ?? null;
            }

            if ($doc === null) {
                $lech[] = "✘ {$goi}.{$muc}: mong đợi {$n}, báo cáo không có mục này";
            } elseif ($doc !== $n) {
                $lech[] = "✘ {$goi}.{$muc}: mong đợi {$n}, đọc được {$doc}";
            }
        }

        return $lech;
    }

    /**
     * @param  array<string, array{kq: string, bc: array<string, mixed>|null}>  $ketQua
     * @param  list<string>  $lech
     */
    private function tomTat(array $ketQua, array $lech): int
    {
        $this->newLine();
        $this->line('== Tóm tắt ==');
        $dong = [];

        foreach ($ketQua as $goi => $r) {
            $bc = $r['bc'] ?? [];
            $g = (array) ($bc['ghi'] ?? []);
            $cong = fn (string $k) => array_sum(array_map(fn ($x) => (int) ($x[$k] ?? 0), $g));
            $nhap = array_filter((array) ($bc['canh_bao'] ?? []), fn ($c) => str_contains((string) $c, 'nháp'));
            $dong[] = [$goi, $r['kq'], count((array) ($bc['loi'] ?? [])), count((array) ($bc['canh_bao'] ?? [])),
                $cong('tao'), $cong('sua'), $cong('giu'), $nhap === [] ? '' : 'có ghi nháp'];
        }

        $this->table(['Gói', 'Kết quả', 'Lỗi', 'Cảnh báo', 'Tạo', 'Sửa', 'Giữ', 'Nháp'], $dong);

        foreach ($lech as $l) {
            $this->line($l);
        }

        $loi = array_keys(array_filter($ketQua, fn ($r) => $r['kq'] === 'lỗi'));
        $thieu = array_keys(array_filter($ketQua, fn ($r) => $r['kq'] === 'thiếu'));

        if ($thieu !== []) {
            $this->line('Gói thiếu file hoặc chưa đủ điều kiện: '.implode(', ', $thieu));
        }

        $hong = $loi !== [] || $lech !== [] || ($thieu !== [] && ! $this->option('bo-qua-thieu'));

        if ($hong) {
            $this->line('✘ Chưa đạt'.($loi !== [] ? ': gói lỗi '.implode(', ', $loi) : ''));

            return self::FAILURE;
        }

        $this->line(count($ketQua) === count(self::GOI) && $thieu === []
            ? '✔ Đủ các gói'.($this->option('kiem') ? ', số lượng khớp' : '')
            : '✔ Đạt với các gói đã chạy');

        return self::SUCCESS;
    }

    private function thuMucGoc(): string
    {
        foreach ([$this->option('goc'), config('lernweb.goc')] as $g) {
            if (is_string($g) && $g !== '') {
                return $g;
            }
        }

        $home = $_SERVER['HOME'] ?? getenv('HOME') ?: '';

        return "{$home}/lernbuch/shared/lernweb";
    }
}
