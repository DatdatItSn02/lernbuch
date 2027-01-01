<?php

namespace App\Console\Commands;

use App\Support\NhapLernweb\BaoCao;
use App\Support\NhapLernweb\NhapLernweb as BoNhap;
use Illuminate\Console\Command;
use Illuminate\Database\QueryException;
use RuntimeException;

/** Nhập dữ liệu Lernweb Đức–Anh (docs/lo-trinh-de-en.md, docs/nhap-noi-dung.md mục "Nhập dữ liệu Lernweb (Đức–Anh)"). */
class NhapLernweb extends Command
{
    protected $signature = 'app:nhap-lernweb
        {goi : gói dữ liệu: tu-vung, tu-chu-de (từ theo chủ đề, cần raw_v7/wortschatz/), cum-tu (câu giao tiếp, động từ, mẫu giới từ: raw_v7/phrase/), tu-vi (nghĩa Việt, câu ví dụ, mẹo giống từ: file trong mã nguồn, thư mục không dùng), khoa-hoc, doc, viet, noi, nghe (nghe đọc khối khoá học trong database, thư mục không dùng), bo-sung (bài mở đầu, bài đọc nhanh, hội thoại đời thường: file trong mã nguồn, thư mục không dùng), ban-dich (bản dịch của nội dung tiếng Anh: file trong mã nguồn, thư mục không dùng)}
        {nguon : thư mục gói Lộ trình (có raw_v7/) hoặc chính raw_v7/}
        {--ghi : ghi vào database (không có thì chỉ chạy thử, in báo cáo)}
        {--ban-nhap : ghi nháp thay vì xuất bản}
        {--nguon-ma= : mã nguồn khác nguồn mặc định (dòng đã có ở Quản trị → Nguồn)}
        {--json= : ghi thêm báo cáo dạng JSON ra file này}';

    protected $description = 'Nhập dữ liệu Lernweb Đức–Anh: chạy thử, --ghi để ghi (mặc định xuất bản, tự tạo nguồn mặc định)';

    private const TEN = [
        'the' => 'Thẻ', 'chu_de_tang_1' => 'Chủ đề: cấp', 'chu_de_tang_2' => 'Chủ đề: chương, gói từ thêm', 'chu_de_tang_3' => 'Chủ đề: bài',
        // Gói khoa-hoc (Đức–Anh đợt 2)
        'khoa_hoc' => 'Khoá học', 'chuong_ngu_phap' => 'Chương ngữ pháp', 'chuong' => 'Chương khoá học', 'bai_ngu_phap' => 'Bài ngữ pháp',
        'phan' => 'Phần', 'bo' => 'Bộ bài', 'cau' => 'Câu bài tập', 'cau_an' => 'Câu ẩn theo file sửa', 'khoi' => 'Khối',
        // Gói doc (Đức–Anh đợt 4)
        'bai_doc' => 'Bài đọc', 'cau_hoi_doc' => 'Câu hỏi đọc',
        // Gói viet (Đức–Anh đợt 5)
        'bang_tieu_chi' => 'Bảng tiêu chí', 'de_viet' => 'Đề viết', 'bo_dich' => 'Bộ dịch', 'cau_dich' => 'Câu dịch',
        // Gói noi (Đức–Anh đợt 6)
        // Đức–Anh đợt 8
        'de_luyen' => 'Đề luyện', 'phan_de_luyen' => 'Phần của đề luyện', 'bang_thi_noi' => 'Bảng điểm thi nói',
        // Gói nghe (Đức–Anh đợt 7a)
        'bai_nghe' => 'Bài nghe (nháp tới khi có âm thanh)', 'cau_nghe' => 'Câu bài nghe', 'noi_khoi' => 'Khối nối bài nghe', 'noi_bo' => 'Bộ câu hỏi nối bài nghe',
        // Gói tu-chu-de (Đức–Anh đợt 10) dùng lại the, chu_de_tang_1…3
        // Gói cum-tu (Đức–Anh đợt 11)
        'the_cau' => 'Thẻ câu giao tiếp', 'chu_de_tang_1_cau' => 'Chủ đề câu: nhóm', 'chu_de_tang_2_cau' => 'Chủ đề câu: vừa', 'chu_de_tang_3_cau' => 'Chủ đề câu: nhỏ',
        'the_mau' => 'Thẻ mẫu giới từ', 'chu_de_tang_1_mau' => 'Chủ đề mẫu: nhóm', 'chu_de_tang_2_mau' => 'Chủ đề mẫu: loại từ', 'chu_de_tang_3_mau' => 'Chủ đề mẫu: cấp',
        'dong_tu' => 'Động từ', 'the_co_mau' => 'Thẻ từ nhận mẫu giới từ',
        // Gói tu-vi (hoàn thiện A1, A2 chặng 3)
        'nghia_vi' => 'Nghĩa tiếng Việt', 'vi_du_vi' => 'Câu ví dụ có bản dịch tiếng Việt', 'vi_du_co_san' => 'Câu đang có nhận bản tiếng Việt', 'meo_giong' => 'Mẹo giống từ',
        // Gói ban-dich (docs/viec-moi-tieng.md)
        'ban_dich_vi' => 'Bản dịch tiếng Việt của nội dung tiếng Anh',
        'bo_de_noi' => 'Bộ đề nói', 'phan_noi' => 'Phần của bộ đề nói', 'de_noi_dai' => 'Đề nói dài', 'cau_doc_theo' => 'Câu đọc theo',
    ];

    public function handle(): int
    {
        $nguonMa = $this->option('nguon-ma');

        try {
            $bc = BoNhap::chay((string) $this->argument('goi'), (string) $this->argument('nguon'), [
                'ghi' => (bool) $this->option('ghi'), 'ban_nhap' => (bool) $this->option('ban-nhap'),
                'nguon_ma' => is_string($nguonMa) && $nguonMa !== '' ? $nguonMa : null,
            ]);
        } catch (QueryException $e) {
            $this->error(NhapLernbuch::loiDatabase($e));
            $this->line('Phần đã ghi trước lỗi vẫn giữ; sửa lỗi rồi chạy lại (chạy lại không nhân đôi).');

            return 3;
        } catch (RuntimeException $e) {
            $this->error($e->getMessage());

            return 2;
        }

        $this->inBaoCao($bc);

        if (is_string($json = $this->option('json')) && $json !== '') {
            file_put_contents($json, json_encode($bc->toArray(), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)."\n");
        }

        return $bc->coLoi() ? self::FAILURE : self::SUCCESS;
    }

    private function inBaoCao(BaoCao $bc): void
    {
        $so = fn (int $n) => number_format($n, 0, ',', '.');
        $this->line("Gói {$bc->goi}: {$bc->thuMuc}");

        if ($bc->goi !== 'tu-vung') {
            // Gói khoa-hoc: in mọi số đếm theo tên
            $this->line('Đọc được: '.implode(' · ', array_map(fn ($k, $n) => "{$k} ".$so($n), array_keys($bc->so), $bc->so)));
        } else {
            $this->inSoTuVung($bc, $so);
        }

        $this->inPhanChung($bc, $so);
    }

    /** @param  callable(int): string  $so */
    private function inSoTuVung(BaoCao $bc, callable $so): void
    {
        $this->line('Bản ghi đọc được: '.$so($bc->so['doc'] ?? 0).', chủ đề nhỏ: '.$so($bc->so['chu_de_nho'] ?? 0));
        $cap = array_filter($bc->so, fn ($k) => str_starts_with((string) $k, 'cap '), ARRAY_FILTER_USE_KEY);
        ksort($cap);
        $this->line('  theo cấp: '.implode(' · ', array_map(fn ($k, $n) => substr($k, 4).' '.$so($n), array_keys($cap), $cap)));
        // Bản Wortschatz V6 (đợt 10): câu ví dụ, IPA, ghi chú, số nhiều
        $khac = array_diff_key($bc->so, $cap, ['doc' => 0, 'chu_de_nho' => 0]);

        if ($khac !== []) {
            $this->line('  khác: '.implode(' · ', array_map(fn ($k, $n) => "{$k} ".$so($n), array_keys($khac), $khac)));
        }
    }

    /** @param  callable(int): string  $so */
    private function inPhanChung(BaoCao $bc, callable $so): void
    {
        foreach ($bc->nguon as $n) {
            $this->line("Nguồn: {$n}");
        }

        $canhBao = array_count_values($bc->canhBao);
        foreach (array_slice($canhBao, 0, 30, true) as $c => $n) {
            $this->warn('Cảnh báo: '.$c.($n > 1 ? " (×{$n})" : ''));
        }

        if (count($canhBao) > 30) {
            $this->line('  … và '.(count($canhBao) - 30).' cảnh báo nữa (xem đủ bằng --json).');
        }

        if ($bc->coLoi()) {
            $this->error('Lỗi dữ liệu: '.$so(count($bc->loi)).'. Không ghi gì vào database.');

            foreach (array_slice($bc->loi, 0, 50) as $l) {
                $this->line("  - {$l}");
            }

            if (count($bc->loi) > 50) {
                $this->line('  … và '.$so(count($bc->loi) - 50).' lỗi nữa (xem đủ bằng --json).');
            }

            return;
        }

        if (! $bc->daGhiVao) {
            $this->info('Chạy thử xong, chưa ghi gì. Thêm --ghi để ghi vào database.');

            return;
        }

        $this->info('Đã ghi vào database:');

        foreach ($bc->ghi as $k => $g) {
            $this->line('  '.(self::TEN[$k] ?? $k).': mới '.$so($g['tao']).', sửa '.$so($g['sua']).', giữ nguyên '.$so($g['giu']));
        }
    }
}
