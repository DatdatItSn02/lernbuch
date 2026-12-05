<?php

namespace App\Filament\Resources\LoTrinhs\Pages;

use App\Filament\Resources\LoTrinhs\LoTrinhResource;
use Filament\Actions\DeleteAction;
use Filament\Resources\Pages\EditRecord;

class EditLoTrinh extends EditRecord
{
    protected static string $resource = LoTrinhResource::class;

    protected function getHeaderActions(): array
    {
        return [DeleteAction::make()];
    }
}
