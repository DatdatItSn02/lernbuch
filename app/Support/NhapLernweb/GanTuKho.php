<?php

namespace App\Support\NhapLernweb;

use App\Support\Doc\TuKho;

/** Gắn từ khó được tô trong bài (App\Support\Doc\TuKho) vào cột glossary lúc nhập bài đọc; lớp dùng trait cần $this->bc (BaoCao). */
trait GanTuKho
{
    /** @param  array{bai: array<string, list<array<int, mixed>>>, them: array<string, list<array{de: string, en: string}>>}  $du */
    private function ganTuKho(array $du, string $ma, string $than, ?string $bangTu): ?string
    {
        $r = TuKho::gan($du, $ma, $than, json_decode((string) $bangTu, true) ?: []);
        $this->bc->dem('tu_kho', $r['to']);
        $this->bc->dem('tu_kho_them', $r['them']);

        if ($r['lech'] > 0) {
            $this->bc->canhBao[] = "{$ma}: {$r['lech']} từ khó không khớp bảng từ hay chữ trong bài, không tô.";
        }

        return $r['bang'] === [] ? null : json_encode($r['bang'], JSON_UNESCAPED_UNICODE);
    }
}
