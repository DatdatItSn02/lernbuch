<?php

namespace App\Support\Goi;

use App\Models\Plan;
use App\Support\Hoc\CaiDatHoc;
use App\Support\NhatKy;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Sửa quyền lợi của một gói (G4 tuần 1, trang quản trị Gói và quyền lợi). Ô của form đặt tên ql_<mã>. Kiểm từng loại: số
 * nguyên -1 đến 100000 (-1 là không giới hạn); levels là cấp 1–6; modes là chế độ học, phải có flashcard; offline là bool.
 * Chỉ dòng có đổi mới ghi (updated_by) và có nhật ký plan.entitlement.
 */
final class SuaGoi
{
    public const SO_TOI_DA = 100000;

    public const TIEN_TO = 'ql_';

    /** @return array<string, string> mã → kiểu (int, list, bool), theo sort */
    public static function cacMa(): array
    {
        /** @var array<string, string> */
        return DB::table('entitlements')->orderBy('sort')->orderBy('code')->pluck('value_type', 'code')->map(fn ($v) => (string) $v)->all();
    }

    /**
     * Giá trị hiện tại của gói cho form (ql_<mã>).
     *
     * @return array<string, mixed>
     */
    public static function choForm(Plan $goi): array
    {
        $dang = DB::table('plan_entitlements')->where('plan_id', $goi->id)->pluck('value', 'entitlement_code');
        $ra = [];

        foreach (self::cacMa() as $ma => $kieu) {
            $v = isset($dang[$ma]) ? json_decode((string) $dang[$ma], true) : null;
            $ra[self::TIEN_TO.$ma] = match ($kieu) {
                'list' => is_array($v) ? array_values(array_map(fn ($x) => is_int($x) ? (string) $x : $x, $v)) : [],
                'bool' => $v === true,
                default => is_int($v) ? $v : 0,
            };
        }

        return $ra;
    }

    /**
     * Kiểm và lưu. Trả số dòng đã đổi.
     *
     * @param  array<string, mixed>  $duLieu  ô ql_<mã> của form
     *
     * @throws ValidationException
     */
    public static function luu(Plan $goi, array $duLieu, int $nguoiSua): int
    {
        $moi = [];
        $loi = [];

        foreach (self::cacMa() as $ma => $kieu) {
            $o = self::TIEN_TO.$ma;

            if (! array_key_exists($o, $duLieu)) {
                continue;
            }

            $v = $duLieu[$o];

            if ($kieu === 'bool') {
                $moi[$ma] = (bool) $v;
            } elseif ($kieu === 'list') {
                $ds = array_values(array_unique(array_map('strval', is_array($v) ? $v : [])));

                if ($ma === 'levels') {
                    $so = array_map('intval', array_filter($ds, fn ($x) => preg_match('/^[1-6]$/', $x) === 1));
                    sort($so);

                    if (count($so) !== count($ds)) {
                        $loi[$o] = 'Cấp chỉ từ A1 đến C2.';
                    }

                    $moi[$ma] = $so;
                } elseif ($ma === 'modes') {
                    $hop = array_values(array_filter(CaiDatHoc::CHE_DO, fn ($m) => in_array($m, $ds, true)));

                    if (count($hop) !== count($ds)) {
                        $loi[$o] = 'Có chế độ học không có thật.';
                    } elseif (! in_array('flashcard', $hop, true)) {
                        $loi[$o] = 'Gói nào cũng phải có chế độ Thẻ lật (flashcard).';
                    }

                    $moi[$ma] = $hop;
                } else {
                    $moi[$ma] = $ds;
                }
            } else {
                if (! is_numeric($v) || (int) $v != $v || (int) $v < -1 || (int) $v > self::SO_TOI_DA) {
                    $loi[$o] = 'Số nguyên từ -1 (không giới hạn) đến '.self::SO_TOI_DA.'.';

                    continue;
                }

                $moi[$ma] = (int) $v;
            }
        }

        if ($loi !== []) {
            throw ValidationException::withMessages($loi);
        }

        $cu = DB::table('plan_entitlements')->where('plan_id', $goi->id)->pluck('value', 'entitlement_code')->map(fn ($v) => json_decode((string) $v, true))->all();
        $bay = now()->getTimestamp();
        $doi = 0;

        foreach ($moi as $ma => $v) {
            if (array_key_exists($ma, $cu) && $cu[$ma] === $v) {
                continue;
            }

            DB::table('plan_entitlements')->upsert(
                [['plan_id' => $goi->id, 'entitlement_code' => $ma, 'value' => json_encode($v), 'updated_at' => $bay, 'updated_by' => $nguoiSua]],
                ['plan_id', 'entitlement_code'],
                ['value', 'updated_at', 'updated_by'],
            );
            NhatKy::ghi('plan.entitlement', $goi, [$ma => $cu[$ma] ?? null], [$ma => $v]);
            $doi++;
        }

        return $doi;
    }
}
