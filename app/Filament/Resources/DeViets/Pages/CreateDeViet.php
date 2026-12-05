<?php

namespace App\Filament\Resources\DeViets\Pages;

use App\Filament\Resources\DeViets\DeVietResource;
use Filament\Resources\Pages\CreateRecord;

class CreateDeViet extends CreateRecord
{
    protected static string $resource = DeVietResource::class;

    protected function mutateFormDataBeforeCreate(array $data): array
    {
        return DeVietResource::chuThanhMang($data);
    }
}
