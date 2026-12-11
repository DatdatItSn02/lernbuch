<?php

namespace App\Filament\Resources\DeLuyens\Pages;

use App\Filament\Concerns\CoNhapJson;
use App\Filament\Resources\DeLuyens\DeLuyenResource;
use App\Support\NhapModule\BoNhapDeLuyen;
use Filament\Actions\CreateAction;
use Filament\Resources\Pages\ListRecords;

class ListDeLuyens extends ListRecords
{
    use CoNhapJson;

    protected static string $resource = DeLuyenResource::class;

    protected function getHeaderActions(): array
    {
        return [...$this->nutNhapJson(new BoNhapDeLuyen), CreateAction::make()];
    }
}
