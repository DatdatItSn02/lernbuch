<?php

namespace App\Filament\Resources\Thes\Pages;

use App\Filament\Concerns\CoNhapJson;
use App\Filament\Resources\Thes\TheResource;
use Filament\Resources\Pages\ListRecords;

class ListThes extends ListRecords
{
    use CoNhapJson;

    protected static string $resource = TheResource::class;

    protected function getHeaderActions(): array
    {
        return $this->nutNhapCu('cards');
    }
}
