<?php

namespace App\Filament\Resources\DeNois\Pages;

use App\Filament\Resources\DeNois\DeNoiResource;
use Filament\Actions\CreateAction;
use Filament\Resources\Pages\ListRecords;

class ListDeNois extends ListRecords
{
    protected static string $resource = DeNoiResource::class;

    protected function getHeaderActions(): array
    {
        return [CreateAction::make()];
    }
}
