<?php

namespace App\Filament\Resources\AnhNgays\Pages;

use App\Filament\Resources\AnhNgays\AnhNgayResource;
use App\Models\DailyPhoto;
use App\Models\DailyPhotoWord;
use App\Support\AnhNgay\KhoAnhNgay;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;

/** Lưu ảnh mỗi ngày từ form: cột của ảnh, các từ (thay hết theo thứ tự), file mới tải lên (qua KhoAnhNgay, rồi xoá file tạm). */
trait LuuAnhNgay
{
    /**
     * @param  array<string, mixed>  $data
     * @return array{0: array<string, mixed>, 1: list<array<string, mixed>>, 2: string|null}
     */
    private function tachDuLieu(array $data): array
    {
        $tu = array_values(array_filter((array) ($data['tu'] ?? []), 'is_array'));
        $anh = $data['anh'] ?? null;
        $anh = is_array($anh) ? (array_values($anh)[0] ?? null) : $anh;
        unset($data['tu'], $data['anh']);

        return [$data, $tu, filled($anh) ? (string) $anh : null];
    }

    /**
     * @param  array<string, mixed>  $cot
     * @param  list<array<string, mixed>>  $tu
     */
    private function luu(DailyPhoto $anh, array $cot, array $tu, ?string $tam): DailyPhoto
    {
        // Bật ảnh: kiểm bề rộng của ảnh mới tải (hoặc ảnh đang có) trước khi ghi gì
        if (($cot['status'] ?? null) === 'active') {
            $rong = $anh->file !== null ? $anh->width : null;

            if ($tam !== null) {
                $tt = @getimagesizefromstring((string) Storage::disk('local')->get($tam));
                $rong = $tt !== false ? (int) $tt[0] : null;
            }

            $thieu = AnhNgayResource::conThieu($rong, $cot['alt_vi'] ?? null, count($tu));

            if ($thieu !== []) {
                if ($tam !== null) {
                    Storage::disk('local')->delete($tam);
                }

                throw ValidationException::withMessages(['data.status' => 'Chưa bật được: '.implode('; ', $thieu).'.']);
            }
        }

        try {
            DB::transaction(function () use ($anh, $cot, $tu, $tam): void {
                $anh->fill($cot)->save();
                DailyPhotoWord::query()->where('photo_id', $anh->id)->delete();
                $daCoChinh = false;

                foreach ($tu as $i => $w) {
                    $chinh = ! $daCoChinh && ! empty($w['is_main']);
                    $daCoChinh = $daCoChinh || $chinh;
                    // Chỗ nhãn: có đủ cả hai số mới tính
                    $coNhan = filled($w['label_x'] ?? null) && filled($w['label_y'] ?? null);
                    DailyPhotoWord::query()->create([
                        'photo_id' => $anh->id, 'sort' => $i, 'front' => trim((string) $w['front']), 'meaning_vi' => trim((string) $w['meaning_vi']),
                        'meaning_en' => filled($w['meaning_en'] ?? null) ? trim((string) $w['meaning_en']) : null,
                        'x' => (int) ($w['x'] ?? 50), 'y' => (int) ($w['y'] ?? 50),
                        'label_x' => $coNhan ? (int) $w['label_x'] : null, 'label_y' => $coNhan ? (int) $w['label_y'] : null, 'is_main' => $chinh,
                    ]);
                }

                if ($tam !== null) {
                    KhoAnhNgay::nhan($anh, (string) Storage::disk('local')->get($tam));
                }
            });
        } catch (InvalidArgumentException $e) {
            throw ValidationException::withMessages(['data.anh' => $e->getMessage()]);
        } finally {
            if ($tam !== null) {
                Storage::disk('local')->delete($tam);
            }
        }

        return $anh->refresh();
    }
}
