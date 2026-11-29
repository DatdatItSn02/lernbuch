<?php

namespace App\Filament\Resources\NguPhaps\Pages;

use App\Filament\Resources\NguPhaps\NguPhapResource;
use App\Models\GrammarChapter;
use Filament\Resources\Pages\EditRecord;

class EditNguPhap extends EditRecord
{
    protected static string $resource = NguPhapResource::class;

    /**
     * Nhóm con phải thuộc chương đang chọn: đổi sang chương khác (ô nhóm con ẩn, không gửi) thì nhóm con cũ về NULL.
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    protected function mutateFormDataBeforeSave(array $data): array
    {
        $nhom = $data['subgroup'] ?? null;
        $data['subgroup'] = is_string($nhom) && array_key_exists($nhom, GrammarChapter::luaChonNhomCon($data['chapter_id'] ?? null)) ? $nhom : null;

        return $data;
    }
}
