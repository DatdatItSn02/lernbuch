<?php

namespace App\Support\NhapLernweb;

use RuntimeException;

/**
 * Nhập dữ liệu Lernweb Đức–Anh của người dùng (docs/lo-trinh-de-en.md). Mỗi gói một lớp; đợt sau thêm gói vào GOI.
 * Lỗi tham số hay không đọc được nguồn: RuntimeException (lệnh trả mã 2).
 */
final class NhapLernweb
{
    /** @var array<string, class-string<GoiTuVung|GoiTuChuDe|GoiCumTu|GoiTuVi|GoiKhoaHoc|GoiDoc|GoiViet|GoiNoi|GoiNghe|GoiBoSung|GoiBanDich>> */
    public const GOI = ['tu-vung' => GoiTuVung::class,
        // Đức–Anh đợt 10: từ theo chủ đề của Wortschatz V6
        'tu-chu-de' => GoiTuChuDe::class,
        // Đức–Anh đợt 11: câu giao tiếp, động từ, mẫu giới từ (đọc thẻ từ đã nhập, chạy sau tu-vung và tu-chu-de)
        'cum-tu' => GoiCumTu::class,
        // Hoàn thiện A1, A2 chặng 3: nghĩa Việt, câu ví dụ, mẹo giống từ của thẻ từ (file trong mã nguồn, chạy sau tu-vung)
        'tu-vi' => GoiTuVi::class,
        'khoa-hoc' => GoiKhoaHoc::class, 'doc' => GoiDoc::class, 'viet' => GoiViet::class, 'noi' => GoiNoi::class,
        // Đức–Anh đợt 7a: đọc khối khoá học trong database (chạy sau khoa-hoc)
        'nghe' => GoiNghe::class,
        // docs/viec-giai-thich.md đợt 3: bài mở đầu, bài đọc nhanh, hội thoại đời thường (file trong mã nguồn)
        'bo-sung' => GoiBoSung::class,
        // docs/viec-moi-tieng.md bước 5: bản dịch của nội dung soạn bằng tiếng Anh (file trong mã nguồn)
        'ban-dich' => GoiBanDich::class,
    ];

    /** @param  array{ghi: bool, ban_nhap: bool, nguon_ma: string|null}  $tuyChon */
    public static function chay(string $goi, string $thuMuc, array $tuyChon): BaoCao
    {
        $lop = self::GOI[$goi] ?? throw new RuntimeException("Không có gói \"{$goi}\". Các gói: ".implode(', ', array_keys(self::GOI)).'.');

        return (new $lop($thuMuc, $tuyChon))->chay();
    }

    /** Thư mục raw_v7 của gói Lộ trình: nhận thư mục gói (có raw_v7/) hoặc chính raw_v7/. */
    public static function thuMucRaw(string $thuMuc): string
    {
        $thuMuc = rtrim($thuMuc, '/\\');

        foreach ([$thuMuc.DIRECTORY_SEPARATOR.'raw_v7', $thuMuc] as $d) {
            if (is_file($d.DIRECTORY_SEPARATOR.'vocabulary_forms.json') && is_dir($d.DIRECTORY_SEPARATOR.'chapters')) {
                return $d;
            }
        }

        throw new RuntimeException("Không thấy raw_v7/vocabulary_forms.json và raw_v7/chapters/ trong \"{$thuMuc}\".");
    }

    /** Thư mục raw_v7/wortschatz (Đức–Anh đợt 10) khi có đủ forms.jsonl, senses.jsonl, meta.json; không thì null. */
    public static function thuMucWortschatz(string $raw): ?string
    {
        $d = rtrim($raw, '/\\').DIRECTORY_SEPARATOR.'wortschatz';

        foreach (['forms.jsonl', 'senses.jsonl', 'meta.json'] as $tep) {
            if (! is_file($d.DIRECTORY_SEPARATOR.$tep)) {
                return null;
            }
        }

        return $d;
    }

    /** schema_version trong wortschatz/meta.json ("?" khi không đọc được). */
    public static function phienBanWortschatz(string $thuMuc): string
    {
        $meta = json_decode((string) @file_get_contents($thuMuc.DIRECTORY_SEPARATOR.'meta.json'), true);

        return is_array($meta) && is_scalar($meta['schema_version'] ?? null) ? (string) $meta['schema_version'] : '?';
    }

    /**
     * Đọc file JSONL từng dòng, bỏ dòng trắng, không nạp cả file. Khoá là số dòng (từ 1).
     *
     * @return \Generator<int, array<string, mixed>|null> null khi dòng không đọc được
     */
    public static function docJsonl(string $tep): \Generator
    {
        $f = fopen($tep, 'rb') ?: throw new RuntimeException("Không mở được {$tep}.");
        $so = 0;

        try {
            while (($dong = fgets($f)) !== false) {
                $so++;

                if ($so === 1) {
                    $dong = (string) preg_replace('/^\xEF\xBB\xBF/', '', $dong);
                }

                if (trim($dong) === '') {
                    continue;
                }

                $d = json_decode($dong, true);
                yield $so => is_array($d) ? $d : null;
            }
        } finally {
            fclose($f);
        }
    }

    /**
     * Đọc một mảng JSON lớn in thụt từng bản ghi (" {" … " }" hoặc " },"), mỗi lần một bản ghi, không nạp cả file.
     *
     * @return \Generator<int, array<string, mixed>|null> null khi bản ghi không đọc được (vị trí giữ nguyên)
     */
    public static function docTungBanGhi(string $tep): \Generator
    {
        $f = fopen($tep, 'rb') ?: throw new RuntimeException("Không mở được {$tep}.");
        $gom = null;
        $dau = true;

        try {
            while (($dong = fgets($f)) !== false) {
                if ($dau) {
                    $dong = (string) preg_replace('/^\xEF\xBB\xBF/', '', $dong);
                    $dau = false;
                }

                $gon = rtrim($dong, "\r\n");

                if ($gom === null) {
                    if ($gon === ' {') {
                        $gom = "{\n";
                    }

                    continue;
                }

                if ($gon === ' }' || $gon === ' },') {
                    $d = json_decode($gom.'}', true);
                    yield is_array($d) ? $d : null;
                    $gom = null;

                    continue;
                }

                $gom .= $gon."\n";
            }
        } finally {
            fclose($f);
        }

        if ($gom !== null) {
            yield null;
        }
    }
}
