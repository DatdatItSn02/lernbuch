<?php

namespace App\Filament\Resources\BaiNghes\Pages;

use App\Filament\Concerns\CoNhapJson;
use App\Filament\Resources\BaiNghes\BaiNgheResource;
use App\Support\NhapModule\BoNhapBaiNghe;
use Filament\Actions\CreateAction;
use Filament\Resources\Pages\ListRecords;

class ListBaiNghes extends ListRecords
{
    use CoNhapJson;

    protected static string $resource = BaiNgheResource::class;

    public function getSubheading(): ?string
    {
        return sprintf('File audio đã dùng %.1f / %d MB.', BaiNgheResource::daDung() / 1048576, intdiv(BaiNgheResource::tranByte(), 1048576));
    }

    protected function getHeaderActions(): array
    {
        return [...$this->nutNhapJson(new BoNhapBaiNghe), CreateAction::make()];
    }
}
