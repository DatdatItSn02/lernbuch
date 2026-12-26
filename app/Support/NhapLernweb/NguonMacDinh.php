<?php

namespace App\Support\NhapLernweb;

use App\Support\Doc\BaiDoc;
use Illuminate\Support\Facades\DB;

/**
 * Nguồn mặc định của dữ liệu Lernweb (Đức–Anh đợt 1, docs/lo-trinh-de-en.md quyết định 3): người dùng quyết định 17/12/2026
 * xuất bản dữ liệu nhập, nên lệnh tự tạo nguồn "được phép" khi chưa có. Dòng đã có (kể cả người dùng đã sửa) không ghi đè.
 */
final class NguonMacDinh
{
    public const GHI_CHU = 'Tạo tự động bởi app:nhap-lernweb; người dùng quyết định xuất bản 17/12/2026.';

    /** @var array<string, array{name: string, license: string, commercial_use: string, attribution: string|null, url: string|null}> */
    public const DS = [
        'lernweb-kurs' => [
            'name' => 'Lernweb Deutsch A1–C2', 'license' => 'tự soạn', 'commercial_use' => 'allowed', 'attribution' => null, 'url' => null,
        ],
        'lernweb-lesen' => [
            'name' => 'Lernweb Lesen A1–B2', 'license' => 'tự soạn', 'commercial_use' => 'allowed', 'attribution' => null, 'url' => null,
        ],
        'lernweb-schreiben' => [
            'name' => 'Lernweb Schreiben A1–C2', 'license' => 'tự soạn', 'commercial_use' => 'allowed', 'attribution' => null, 'url' => null,
        ],
        'lernweb-sprechen' => [
            'name' => 'Lernweb Sprechen A1–C2', 'license' => 'tự soạn', 'commercial_use' => 'allowed', 'attribution' => null, 'url' => null,
        ],
        // Đức–Anh đợt 10: từ theo chủ đề của Wortschatz V6 (người dùng 20/12: tự soạn, được phép)
        'lernweb-wortschatz' => [
            'name' => 'Lernweb Wortschatz nach Themen', 'license' => 'tự soạn', 'commercial_use' => 'allowed', 'attribution' => null, 'url' => null,
        ],
        // Đức–Anh đợt 11: file Phrase (câu giao tiếp, động từ, mẫu giới từ)
        'lernweb-phrasen' => [
            'name' => 'Lernweb Phrasen, Verben, Präpositionen', 'license' => 'tự soạn', 'commercial_use' => 'allowed', 'attribution' => null, 'url' => null,
        ],
        // Đợt 20 (docs/viec-de-thi-a1.md): đề thi thử tự soạn, nhập bằng app:nhap-de-thi
        'lernbuch-de-thi' => [
            'name' => 'Lernbuch Übungstests', 'license' => 'tự soạn (AI soạn, người duyệt)', 'commercial_use' => 'allowed', 'attribution' => null, 'url' => null,
        ],
        // Hoàn thiện A1, A2 chặng 3: nghĩa Việt, câu ví dụ, mẹo giống từ lấy từ bộ thẻ từ người dùng tự soạn (gói tu-vi, 26/12/2026)
        'lernbuch-tu-vi' => [
            'name' => 'Lernbuch từ vựng Đức–Việt', 'license' => 'tự soạn', 'commercial_use' => 'allowed', 'attribution' => null, 'url' => null,
        ],
        'wiktionary-de' => [
            'name' => 'German Wiktionary (Kaikki, Wiktextract), ipa-dict', 'license' => 'CC BY-SA 4.0', 'commercial_use' => 'allowed',
            'attribution' => 'Pronunciations (IPA) and word data: German Wiktionary contributors, CC BY-SA 4.0, via Kaikki.org (Wiktextract). Additional pronunciations: ipa-dict (MIT).',
            'url' => 'https://de.wiktionary.org/',
        ],
    ];

    /**
     * Tìm nguồn theo mã; chưa có và được ghi thì tạo (mã trong DS), đã xoá mềm thì khôi phục.
     *
     * @return array{id: int|null, code: string, commercial_use: string, tao_moi: bool}|null null khi mã lạ không có trong database
     */
    public static function bao(string $ma, bool $ghi): ?array
    {
        $d = DB::table('content_sources')->where('code', $ma)->first(['id', 'commercial_use', 'deleted_at']);

        if ($d !== null && $d->deleted_at === null) {
            return ['id' => (int) $d->id, 'code' => $ma, 'commercial_use' => (string) $d->commercial_use, 'tao_moi' => false];
        }

        $mau = self::DS[$ma] ?? null;

        if ($mau === null) {
            return $d !== null ? ['id' => (int) $d->id, 'code' => $ma, 'commercial_use' => (string) $d->commercial_use, 'tao_moi' => false] : null;
        }

        if (! $ghi) {
            return ['id' => $d !== null ? (int) $d->id : null, 'code' => $ma, 'commercial_use' => $mau['commercial_use'], 'tao_moi' => true];
        }

        $bay = time();

        if ($d !== null) {
            DB::table('content_sources')->where('id', $d->id)->update(['deleted_at' => null, 'deleted_by' => null, 'updated_at' => $bay]);

            return ['id' => (int) $d->id, 'code' => $ma, 'commercial_use' => (string) $d->commercial_use, 'tao_moi' => true];
        }

        $id = (int) DB::table('content_sources')->insertGetId([
            'code' => $ma, ...$mau, 'notes' => self::GHI_CHU, 'created_at' => $bay, 'updated_at' => $bay,
        ]);

        return ['id' => $id, 'code' => $ma, 'commercial_use' => $mau['commercial_use'], 'tao_moi' => true];
    }

    public static function duocXuatBan(string $quyen): bool
    {
        return in_array($quyen, BaiDoc::QUYEN_DUOC, true);
    }
}
