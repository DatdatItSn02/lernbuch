<?php

namespace App\Console\Commands;

use App\Support\De\DeThi;
use Illuminate\Console\Command;
use RuntimeException;

/** Nhập đề thi thử tự soạn (database/data/de-thi/*.json) thành đề luyện; docs/viec-de-thi-a1.md, docs/nhap-noi-dung.md. */
class NhapDeThi extends Command
{
    protected $signature = 'app:nhap-de-thi
        {ma? : mã đề, vd goethe-a1-01 (trống: mọi đề)}
        {--thu-muc= : thư mục chứa file đề (mặc định database/data/de-thi)}
        {--ghi : ghi vào database (không có thì chỉ kiểm)}
        {--xuat-ban : ghi rồi xuất bản luôn (không có thì ghi nháp)}';

    protected $description = 'Nhập đề thi thử tự soạn: kiểm, --ghi để ghi nháp, thêm --xuat-ban để người học thấy';

    public function handle(): int
    {
        $thuMuc = rtrim((string) ($this->option('thu-muc') ?: database_path('data/de-thi')), '/');
        $ma = (string) $this->argument('ma');

        if ($ma !== '' && preg_match('/^[a-z0-9-]+$/', $ma) !== 1) {
            $this->error("Mã đề \"{$ma}\" sai mẫu.");

            return 2;
        }

        $tep = $ma !== '' ? array_filter(["{$thuMuc}/{$ma}.json"], 'is_file') : (glob("{$thuMuc}/*.json") ?: []);

        try {
            $bc = (new DeThi)->chay(array_values($tep), (bool) $this->option('ghi'), (bool) $this->option('xuat-ban'));
        } catch (RuntimeException $e) {
            $this->error($e->getMessage());

            return 2;
        }

        $this->line("Đề: {$bc->thuMuc}");
        $this->line('Đọc được: '.implode(' · ', array_map(fn ($k, $n) => "{$k} {$n}", array_keys($bc->so), $bc->so)));

        foreach ($bc->canhBao as $c) {
            $this->warn("Cảnh báo: {$c}");
        }

        if ($bc->coLoi()) {
            $this->error(count($bc->loi).' lỗi. Không ghi gì vào database.');

            foreach ($bc->loi as $l) {
                $this->line("  - {$l}");
            }

            return self::FAILURE;
        }

        if (! $bc->daGhiVao) {
            $this->info('Kiểm xong, chưa ghi gì. Thêm --ghi để ghi nháp, --ghi --xuat-ban để xuất bản.');

            return self::SUCCESS;
        }

        $this->info($this->option('xuat-ban') ? 'Đã ghi và xuất bản:' : 'Đã ghi (nháp; mục đang xuất bản giữ nguyên trạng thái):');

        foreach ($bc->ghi as $k => $g) {
            $this->line("  {$k}: mới {$g['tao']}, sửa {$g['sua']}, giữ nguyên {$g['giu']}");
        }

        return self::SUCCESS;
    }
}
