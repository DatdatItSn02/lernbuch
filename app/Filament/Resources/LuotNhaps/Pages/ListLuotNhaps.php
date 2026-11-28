<?php

namespace App\Filament\Resources\LuotNhaps\Pages;

use App\Filament\Resources\LuotNhaps\LuotNhapResource;
use Filament\Actions\CreateAction;
use Filament\Resources\Pages\ListRecords;

class ListLuotNhaps extends ListRecords
{
    protected static string $resource = LuotNhapResource::class;

    protected function getHeaderActions(): array
    {
        return [CreateAction::make()->label('Tải file lên')];
    }
}
