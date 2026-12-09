<?php

namespace App\Filament\Pages;

use App\Support\ThanhToan\DoanhThu;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Pages\Page;
use Filament\Support\Icons\Heroicon;
use Livewire\Attributes\Url;
use Symfony\Component\HttpFoundation\StreamedResponse;
use UnitEnum;

/** Doanh thu theo tháng (G4 tuần 4, cần orders.view): đơn đã trả, tiền vào, tiền hoàn, theo gói, tiền chưa khớp; tải CSV. */
class TrangDoanhThu extends Page
{
    protected static ?string $slug = 'doanh-thu';

    protected static ?string $title = 'Doanh thu';

    protected static ?string $navigationLabel = 'Doanh thu';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedChartBar;

    protected static string|UnitEnum|null $navigationGroup = 'Bán hàng';

    protected static ?int $navigationSort = 4;

    protected string $view = 'filament.pages.doanh-thu';

    #[Url]
    public ?string $thang = null;

    public static function canAccess(): bool
    {
        return auth()->user()?->can('orders.view') ?? false;
    }

    protected function getHeaderActions(): array
    {
        return [
            Action::make('tai-csv')->label('Tải CSV')->icon(Heroicon::OutlinedArrowDownTray)->color('gray')
                ->action(fn (): StreamedResponse => response()->streamDownload(function (): void {
                    echo DoanhThu::csv($this->thang);
                }, DoanhThu::tenFile($this->thang), ['Content-Type' => 'text/csv; charset=UTF-8'])),
        ];
    }

    /** @return array<string, mixed> */
    protected function getViewData(): array
    {
        return ['d' => DoanhThu::thang($this->thang)];
    }
}
