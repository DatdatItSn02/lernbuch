<?php

namespace App\Filament\Resources\DeViets\Pages;

use App\Filament\Resources\DeViets\DeVietResource;
use Filament\Actions\DeleteAction;
use Filament\Resources\Pages\EditRecord;

class EditDeViet extends EditRecord
{
    protected static string $resource = DeVietResource::class;

    protected function mutateFormDataBeforeFill(array $data): array
    {
        return DeVietResource::mangThanhChu($data);
    }

    protected function mutateFormDataBeforeSave(array $data): array
    {
        return DeVietResource::chuThanhMang($data);
    }

    protected function getHeaderActions(): array
    {
        return [DeleteAction::make()];
    }
}
