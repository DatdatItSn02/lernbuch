<?php

namespace App\Filament\Resources\BaiDocs\Pages;

use App\Filament\Concerns\CoNhapJson;
use App\Filament\Resources\BaiDocs\BaiDocResource;
use App\Support\NhapModule\BoNhapBaiDoc;
use Filament\Actions\CreateAction;
use Filament\Resources\Pages\ListRecords;

class ListBaiDocs extends ListRecords
{
    use CoNhapJson;

    protected static string $resource = BaiDocResource::class;

    protected function getHeaderActions(): array
    {
        return [...$this->nutNhapJson(new BoNhapBaiDoc), CreateAction::make()];
    }
}
