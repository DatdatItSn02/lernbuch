<?php

namespace App\Filament\Resources\DeViets\Pages;

use App\Filament\Resources\DeViets\DeVietResource;
use Filament\Actions\CreateAction;
use Filament\Resources\Pages\ListRecords;

class ListDeViets extends ListRecords
{
    protected static string $resource = DeVietResource::class;

    protected function getHeaderActions(): array
    {
        return [CreateAction::make()];
    }
}
