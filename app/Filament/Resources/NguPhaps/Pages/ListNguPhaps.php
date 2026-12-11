<?php

namespace App\Filament\Resources\NguPhaps\Pages;

use App\Filament\Concerns\CoNhapJson;
use App\Filament\Resources\NguPhaps\NguPhapResource;
use Filament\Resources\Pages\ListRecords;

class ListNguPhaps extends ListRecords
{
    use CoNhapJson;

    protected static string $resource = NguPhapResource::class;

    protected function getHeaderActions(): array
    {
        return $this->nutNhapCu('grammar');
    }
}
