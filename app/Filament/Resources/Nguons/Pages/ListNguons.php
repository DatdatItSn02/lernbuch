<?php

namespace App\Filament\Resources\Nguons\Pages;

use App\Filament\Resources\Nguons\NguonResource;
use App\Support\QuanTri\SoGiayPhep;
use Filament\Actions\Action;
use Filament\Actions\CreateAction;
use Filament\Resources\Pages\ListRecords;
use Filament\Support\Icons\Heroicon;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ListNguons extends ListRecords
{
    protected static string $resource = NguonResource::class;

    protected function getHeaderActions(): array
    {
        return [
            // Sổ giấy phép (G3 tuần 8): ai xem được trang Nguồn thì tải được
            Action::make('tai_so')->label('Tải sổ giấy phép (CSV)')->icon(Heroicon::OutlinedArrowDownTray)->color('gray')
                ->action(fn (): StreamedResponse => response()->streamDownload(function (): void {
                    echo SoGiayPhep::csv();
                }, SoGiayPhep::tenFile(), ['Content-Type' => 'text/csv; charset=UTF-8'])),
            CreateAction::make(),
        ];
    }
}
