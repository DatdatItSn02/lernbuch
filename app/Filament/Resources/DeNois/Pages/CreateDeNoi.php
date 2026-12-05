<?php

namespace App\Filament\Resources\DeNois\Pages;

use App\Filament\Resources\DeNois\DeNoiResource;
use Filament\Resources\Pages\CreateRecord;

class CreateDeNoi extends CreateRecord
{
    protected static string $resource = DeNoiResource::class;

    protected function mutateFormDataBeforeCreate(array $data): array
    {
        return DeNoiResource::chuThanhMang($data);
    }
}
