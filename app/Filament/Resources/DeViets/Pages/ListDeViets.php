<?php

namespace App\Filament\Resources\DeViets\Pages;

use App\Filament\Concerns\CoNhapJson;
use App\Filament\Resources\DeViets\DeVietResource;
use App\Support\NhapModule\BoNhapDeViet;
use Filament\Actions\CreateAction;
use Filament\Resources\Pages\ListRecords;

class ListDeViets extends ListRecords
{
    use CoNhapJson;

    protected static string $resource = DeVietResource::class;

    protected function getHeaderActions(): array
    {
        return [...$this->nutNhapJson(new BoNhapDeViet), CreateAction::make()];
    }
}
