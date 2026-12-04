<?php

namespace App\Filament\Resources\BaiNghes\Pages;

use App\Models\ListeningClip;
use App\Support\Nghe\BaiNghe;
use App\Support\Nghe\YouTube;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/** Phần chung của trang tạo và sửa bài nghe: tách ô ảo (link, lời thoại), ghi câu, dung lượng file, xoá file cũ. */
trait LuuBaiNghe
{
    /**
     * @param  array<string, mixed>  $data
     * @return array{0: array<string, mixed>, 1: string}  cột của bài, lời thoại
     */
    private function tachDuLieu(array $data): array
    {
        $loiThoai = (string) ($data['transcript'] ?? '');
        $kieu = (string) ($data['kind'] ?? 'file');
        $data['video_id'] = $kieu === 'youtube' && filled($data['video_url'] ?? null) ? YouTube::ma((string) $data['video_url']) : null;

        if ($kieu !== 'file') {
            $data['audio_path'] = null;
        }

        unset($data['transcript'], $data['video_url']);

        return [$data, $loiThoai];
    }

    /** @param  array<string, mixed>  $cot */
    private function luu(ListeningClip $bai, array $cot, string $loiThoai, ?string $fileCu): ListeningClip
    {
        DB::transaction(function () use ($bai, $cot, $loiThoai): void {
            $file = $cot['audio_path'] ?? null;
            $cot['audio_bytes'] = filled($file) && Storage::disk(BaiNghe::O)->exists((string) $file) ? Storage::disk(BaiNghe::O)->size((string) $file) : null;
            $bai->fill($cot)->save();
            BaiNghe::ghiLoiThoai($bai->id, $loiThoai);
        });

        if (filled($fileCu) && $fileCu !== $bai->audio_path) {
            Storage::disk(BaiNghe::O)->delete((string) $fileCu);
        }

        return $bai->refresh();
    }
}
