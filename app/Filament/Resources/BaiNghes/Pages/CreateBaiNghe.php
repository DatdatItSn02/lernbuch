<?php

namespace App\Filament\Resources\BaiNghes\Pages;

use App\Filament\Resources\BaiNghes\BaiNgheResource;
use App\Models\ListeningClip;
use Filament\Resources\Pages\CreateRecord;
use Illuminate\Database\Eloquent\Model;

class CreateBaiNghe extends CreateRecord
{
    use LuuBaiNghe;

    protected static string $resource = BaiNgheResource::class;

    protected function getHeaderActions(): array
    {
        return [$this->nutTaiSubtitle(), $this->nutAiChep()];
    }

    /** @param  array<string, mixed>  $data */
    protected function handleRecordCreation(array $data): Model
    {
        [$cot, $loiThoai] = $this->tachDuLieu($data);

        return $this->luu(new ListeningClip, $cot, $loiThoai, null);
    }
}
