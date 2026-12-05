<?php

namespace App\Filament\Resources\DeLuyens\Pages;

use App\Filament\Resources\DeLuyens\DeLuyenResource;
use Filament\Actions\CreateAction;
use Filament\Resources\Pages\ListRecords;

class ListDeLuyens extends ListRecords
{
    protected static string $resource = DeLuyenResource::class;

    protected function getHeaderActions(): array
    {
        return [CreateAction::make()];
    }
}
