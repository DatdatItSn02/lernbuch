<?php

namespace App\Filament\Resources\BanDichs\Pages;

use App\Filament\Resources\BanDichs\BanDichResource;
use App\Support\DichMay\KhoBanDich;
use Filament\Resources\Pages\CreateRecord;

/** Tạo tay một bản dịch: người tạo là người duyệt; khoá tính từ chuỗi gốc. */
class CreateBanDich extends CreateRecord
{
    protected static string $resource = BanDichResource::class;

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    protected function mutateFormDataBeforeCreate(array $data): array
    {
        $goc = (string) $data['src_text'];

        return [
            'lang' => 'en',
            'src_hash' => KhoBanDich::khoa($goc),
            'src_text' => $goc,
            'text' => trim((string) $data['text']),
            'kind' => 'tao_tay',
            'origin' => 'human',
            'reviewed_at' => now()->getTimestamp(),
            'reviewed_by' => auth()->id(),
        ];
    }
}
