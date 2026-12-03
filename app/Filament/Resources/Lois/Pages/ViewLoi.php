<?php

namespace App\Filament\Resources\Lois\Pages;

use App\Filament\Resources\Lois\LoiResource;
use Filament\Resources\Pages\ViewRecord;

class ViewLoi extends ViewRecord
{
    protected static string $resource = LoiResource::class;

    protected function getHeaderActions(): array
    {
        return [LoiResource::nutXuLy(), LoiResource::nutMoLai()];
    }
}
