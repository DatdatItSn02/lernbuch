<?php

namespace App\Filament\Resources\DongTus\Pages;

use App\Filament\Concerns\CoNhapJson;
use App\Filament\Resources\DongTus\DongTuResource;
use Filament\Resources\Pages\ListRecords;

class ListDongTus extends ListRecords
{
    use CoNhapJson;

    protected static string $resource = DongTuResource::class;

    protected function getHeaderActions(): array
    {
        return $this->nutNhapCu('verbs');
    }
}
