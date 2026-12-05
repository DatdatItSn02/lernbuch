<?php

namespace App\Filament\Resources\DeLuyens\Pages;

use App\Filament\Resources\DeLuyens\DeLuyenResource;
use Filament\Actions\DeleteAction;
use Filament\Resources\Pages\EditRecord;

class EditDeLuyen extends EditRecord
{
    protected static string $resource = DeLuyenResource::class;

    protected function getHeaderActions(): array
    {
        return [DeleteAction::make()];
    }
}
