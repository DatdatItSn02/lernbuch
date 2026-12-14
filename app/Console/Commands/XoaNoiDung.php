<?php

namespace App\Console\Commands;

use App\Support\NhapNoiDung\XoaNoiDung as BoXoa;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Process;
use Throwable;

/**
 * Xoá sạch kho nội dung, dữ liệu học trỏ tới nội dung và audio (đọc từ, bài nghe) để nhập lại từ đầu; giữ ảnh mỗi ngày.
 * Không có --ghi thì chỉ đếm. --ghi cần --xac-nhan=xoa-het; trước khi xoá sao lưu database ra storage/app/sao-luu/giu
 * (không bị dọn theo lịch giữ 7 bản) và nén thư mục audio bài nghe vào cùng chỗ; một bước hỏng thì dừng, chưa xoá gì.
 */
class XoaNoiDung extends Command
{
    protected $signature = 'app:xoa-noi-dung
        {--ghi : xoá thật (không có thì chỉ đếm)}
        {--xac-nhan= : bắt buộc khi --ghi, đúng chữ xoa-het}';

    protected $description = 'Xoá sạch nội dung, dữ liệu học trỏ tới nội dung và audio để nhập lại từ đầu (giữ ảnh mỗi ngày)';

    /** Thư mục audio bài nghe lớn hơn chừng này thì không nén (gói Free 1 GB): dừng, chưa xoá gì. */
    public const NGHE_TOI_DA_BYTE = 200 * 1048576;

    public function handle(): int
    {
        $ghi = (bool) $this->option('ghi');

        if ($ghi && $this->option('xac-nhan') !== BoXoa::XAC_NHAN) {
            $this->error('✘ Thiếu --xac-nhan='.BoXoa::XAC_NHAN.'. Không xoá gì.');

            return self::FAILURE;
        }

        $truoc = BoXoa::dem();
        $audio = BoXoa::demAudio();
        $this->inSoLieu($truoc, $audio);

        if (! $ghi) {
            $this->info('Chỉ đếm: không xoá gì.');

            return self::SUCCESS;
        }

        $giu = SaoLuu::thuMuc().'/giu';
        $moc = now()->format('YmdHis');
        $tepDb = $giu.'/'.$moc.'-truoc-xoa-noi-dung.sql.gz';

        if ($this->call('app:sao-luu', ['--ra' => $tepDb]) !== self::SUCCESS || ! is_file($tepDb) || (int) filesize($tepDb) === 0) {
            $this->error('✘ Sao lưu database hỏng. Không xoá gì.');

            return self::FAILURE;
        }

        $nghe = $audio[BoXoa::THU_MUC_NGHE] ?? null;

        if ($nghe !== null && $nghe['xoa'] && $nghe['tep'] > 0) {
            if ($nghe['byte'] > self::NGHE_TOI_DA_BYTE) {
                $this->error(sprintf('✘ Audio bài nghe %.1f MB, quá %d MB để nén giữ lại. Không xoá gì.', $nghe['byte'] / 1048576, self::NGHE_TOI_DA_BYTE / 1048576));

                return self::FAILURE;
            }

            $tepNghe = $giu.'/'.$moc.'-audio-nghe.tar.gz';

            try {
                $ok = Process::timeout(600)->run(['tar', 'czf', $tepNghe, '-C', BoXoa::thuMucAudio(), BoXoa::THU_MUC_NGHE])->successful();
            } catch (Throwable) {
                $ok = false;
            }

            if (! $ok || ! is_file($tepNghe)) {
                @unlink($tepNghe);
                $this->error('✘ Không nén được audio bài nghe. Database đã sao lưu, chưa xoá gì.');

                return self::FAILURE;
            }

            $this->line(sprintf('Đã nén audio bài nghe ra %s (%.1f MB)', basename($tepNghe), (int) filesize($tepNghe) / 1048576));
        }

        $da = BoXoa::xoaBang();
        $this->line(sprintf('Đã xoá %s dòng ở %d bảng (một transaction).', number_format(array_sum($da), 0, ',', '.'), count(array_filter($da))));

        $daAudio = BoXoa::xoaAudio();
        $this->line(sprintf('Đã xoá %d thư mục audio, %s file.', $daAudio['thu_muc'], number_format($daAudio['tep'], 0, ',', '.')));

        BoXoa::quenBoNho();

        $sau = BoXoa::dem();
        $con = array_filter($sau);

        if ($con !== []) {
            $this->error('✘ Còn dòng sau khi xoá: '.implode(', ', array_map(fn ($b, $n) => "$b $n", array_keys($con), $con)));

            return self::FAILURE;
        }

        $this->info('✔ Đã xoá hết. Sao lưu trước khi xoá: '.basename($tepDb).' (thư mục storage/app/sao-luu/giu).');

        return self::SUCCESS;
    }

    /**
     * @param  array<string, int>  $so
     * @param  array<string, array{tep: int, byte: int, xoa: bool}>  $audio
     */
    private function inSoLieu(array $so, array $audio): void
    {
        $n = fn (int $x) => number_format($x, 0, ',', '.');

        $this->line('== Nội dung (sẽ xoá hết dòng)');
        foreach (BoXoa::NOI_DUNG as $b) {
            $this->line(sprintf('  %-28s %s', $b, $n($so[$b])));
        }

        $rieng = BoXoa::demCuaNguoiHoc();
        $this->line(sprintf('  trong đó thẻ riêng của người học %s, bài nghe riêng %s', $n($rieng['the_rieng']), $n($rieng['bai_nghe_rieng'])));

        $this->line('== Dữ liệu học (sẽ xoá hết dòng)');
        foreach (BoXoa::HOC as $b) {
            $this->line(sprintf('  %-28s %s', $b, $n($so[$b])));
        }
        $this->line(sprintf('  %-28s %s (đặt về trống)', 'user_courses.current_topic_id', $n($so['user_courses.current_topic_id'])));

        $ng = BoXoa::nguoi();
        $this->line(sprintf('== Người có dữ liệu học: %s trên %s tài khoản; tài khoản thử %s, nhân viên %s, khác %s (khác hoạt động trong 30 ngày: %s)',
            $n($ng['co_du_lieu']), $n($ng['tong_tai_khoan']), $n($ng['thu']), $n($ng['nhan_vien']), $n($ng['khac']), $n($ng['khac_30_ngay'])));

        $this->line('== Audio ('.(is_dir(BoXoa::thuMucAudio()) ? 'có thư mục audio' : 'không có thư mục audio').')');
        foreach ($audio as $ten => $a) {
            $this->line(sprintf('  %-28s %s file, %.1f MB, %s', $ten, $n($a['tep']), $a['byte'] / 1048576, $a['xoa'] ? 'sẽ xoá' : 'giữ'));
        }

        $this->line(sprintf('Tổng: %s dòng.', $n(array_sum($so))));
    }
}
