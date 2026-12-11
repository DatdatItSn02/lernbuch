<?php

namespace App\Filament\Resources\BoBaiTaps\Pages;

use App\Filament\Concerns\CoNhapJson;
use App\Filament\Resources\BoBaiTaps\BoBaiTapResource;
use Filament\Resources\Pages\ListRecords;

class ListBoBaiTaps extends ListRecords
{
    use CoNhapJson;

    protected static string $resource = BoBaiTapResource::class;

    protected function getHeaderActions(): array
    {
        return $this->nutNhapCu('exercises');
    }
}
