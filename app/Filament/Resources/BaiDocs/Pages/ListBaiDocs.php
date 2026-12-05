<?php

namespace App\Filament\Resources\BaiDocs\Pages;

use App\Filament\Resources\BaiDocs\BaiDocResource;
use Filament\Actions\CreateAction;
use Filament\Resources\Pages\ListRecords;

class ListBaiDocs extends ListRecords
{
    protected static string $resource = BaiDocResource::class;

    protected function getHeaderActions(): array
    {
        return [CreateAction::make()];
    }
}
