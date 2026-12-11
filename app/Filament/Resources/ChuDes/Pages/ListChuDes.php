<?php

namespace App\Filament\Resources\ChuDes\Pages;

use App\Filament\Concerns\CoNhapJson;
use App\Filament\Resources\ChuDes\ChuDeResource;
use Filament\Resources\Pages\ListRecords;

class ListChuDes extends ListRecords
{
    use CoNhapJson;

    protected static string $resource = ChuDeResource::class;

    protected function getHeaderActions(): array
    {
        return $this->nutNhapCu('topics');
    }
}
