<?php

namespace App\Filament\Resources\BanDichs\Pages;

use App\Filament\Resources\BanDichs\BanDichResource;
use Filament\Actions\CreateAction;
use Filament\Resources\Pages\ListRecords;

class ListBanDichs extends ListRecords
{
    protected static string $resource = BanDichResource::class;

    protected function getHeaderActions(): array
    {
        return [CreateAction::make()];
    }
}
