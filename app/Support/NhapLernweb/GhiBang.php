<?php

namespace App\Support\NhapLernweb;

use Illuminate\Support\Facades\DB;

/**
 * Ghi upsert theo khoá ổn định, dùng chung cho các gói app:nhap-lernweb (khoa-hoc, doc). Lớp dùng trait cần $this->bc (BaoCao)
 * và $this->bay (lúc nhập).
 */
trait GhiBang
{
    /** Bảng có cột ngày ghi khi xuất bản. */
    private const COT_NGAY = [
        'course_chapters' => 'published_at', 'grammar_lessons' => 'published_at', 'reading_texts' => 'published_at', 'reading_questions' => 'reviewed_at',
        'writing_tasks' => 'published_at', 'speaking_tasks' => 'published_at', 'speaking_sets' => 'published_at', 'speaking_sentences' => 'published_at',
        'exam_sets' => 'published_at', 'listening_clips' => 'published_at',
    ];

    /**
     * Ghi (upsert) các dòng của một bảng theo khoá duy nhất; dòng không đổi thì giữ nguyên. Có trangThai: dòng đang xuất bản
     * giữ xuất bản, còn lại theo $xuatBan, kèm published_at. Có phienBan: dòng sửa thì version + 1.
     *
     * @param  list<string>  $khoa
     * @param  list<array<string, mixed>>  $hang
     * @param  list<string>  $json  cột JSON (so sau khi giải mã)
     * @return array<string, int> khoá ghép (nối bằng \0) → id
     */
    private function ghiBang(string $bang, array $khoa, array $hang, array $json, string $muc, bool $xuatBan, bool $trangThai = false, bool $phienBan = false): array
    {
        if ($hang === []) {
            return [];
        }

        $maCua = fn (array|object $d) => implode("\0", array_map(fn (string $c) => (string) ((array) $d)[$c], $khoa));
        $cot = array_keys($hang[0]);
        // Bảng có ngày xuất bản (hay ngày duyệt với câu hỏi đọc); bộ và câu bài tập không có cột này
        $cotNgay = $trangThai ? (self::COT_NGAY[$bang] ?? null) : null;
        $them = [...($cotNgay !== null ? [$cotNgay] : []), ...($phienBan ? ['version'] : [])];
        $q = DB::table($bang);

        foreach ($khoa as $c) {
            $q->whereIn($c, array_values(array_unique(array_column($hang, $c))));
        }

        $cu = $q->get(['id', ...$cot, ...$them, 'deleted_at'])->keyBy(fn ($d) => $maCua($d));
        $ghi = [];
        $tao = $sua = $giu = 0;

        foreach ($hang as $h) {
            $d = $cu[$maCua($h)] ?? null;

            if ($trangThai) {
                $h['status'] = $xuatBan || ($d !== null && $d->status === 'published') ? 'published' : 'draft';
            }

            $giong = $d !== null && $d->deleted_at === null;

            foreach ($cot as $c) {
                if (! $giong) {
                    break;
                }

                $giong = in_array($c, $json, true)
                    ? json_decode((string) ($d->{$c} ?? 'null'), true) == json_decode((string) ($h[$c] ?? 'null'), true)
                    : ($d->{$c} === null ? null : (string) $d->{$c}) === ($h[$c] === null ? null : (string) $h[$c]);
            }

            if ($giong) {
                $giu++;

                continue;
            }

            $d === null ? $tao++ : $sua++;

            if ($cotNgay !== null) {
                $h[$cotNgay] = $h['status'] === 'published' ? ($d !== null && $d->{$cotNgay} !== null ? (int) $d->{$cotNgay} : $this->bay) : null;
            }

            if ($phienBan) {
                $h['version'] = $d !== null ? (int) $d->version + 1 : 1;
            }

            $ghi[] = [...$h, 'deleted_at' => null, 'created_at' => $this->bay, 'updated_at' => $this->bay];
        }

        if ($ghi !== []) {
            DB::table($bang)->upsert($ghi, $khoa, array_values(array_diff(array_keys($ghi[0]), [...$khoa, 'created_at'])));
        }

        $this->bc->ghiNhan($muc, $tao, $sua, $giu);

        if ($ghi === []) {
            return $cu->map(fn ($d) => (int) $d->id)->all();
        }

        $q = DB::table($bang);

        foreach ($khoa as $c) {
            $q->whereIn($c, array_values(array_unique(array_column($hang, $c))));
        }

        return $q->get(['id', ...$khoa])->keyBy(fn ($d) => $maCua($d))->map(fn ($d) => (int) $d->id)->all();
    }
}
