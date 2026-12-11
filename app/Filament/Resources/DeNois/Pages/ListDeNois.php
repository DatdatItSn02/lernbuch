<?php

namespace App\Filament\Resources\DeNois\Pages;

use App\Filament\Concerns\CoNhapJson;
use App\Filament\Resources\DeNois\DeNoiResource;
use App\Support\NhapModule\BoNhapDeNoi;
use Filament\Actions\CreateAction;
use Filament\Resources\Pages\ListRecords;

class ListDeNois extends ListRecords
{
    use CoNhapJson;

    protected static string $resource = DeNoiResource::class;

    protected function getHeaderActions(): array
    {
        return [...$this->nutNhapJson(new BoNhapDeNoi), CreateAction::make()];
    }
}
