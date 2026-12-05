<?php

namespace App\Filament\Resources\DeNois\Pages;

use App\Filament\Resources\DeNois\DeNoiResource;
use Filament\Actions\DeleteAction;
use Filament\Resources\Pages\EditRecord;

class EditDeNoi extends EditRecord
{
    protected static string $resource = DeNoiResource::class;

    protected function mutateFormDataBeforeFill(array $data): array
    {
        return DeNoiResource::mangThanhChu($data);
    }

    protected function mutateFormDataBeforeSave(array $data): array
    {
        return DeNoiResource::chuThanhMang($data);
    }

    protected function getHeaderActions(): array
    {
        return [DeleteAction::make()];
    }
}
