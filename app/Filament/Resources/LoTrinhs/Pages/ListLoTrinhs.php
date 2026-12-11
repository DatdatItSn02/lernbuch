<?php

namespace App\Filament\Resources\LoTrinhs\Pages;

use App\Filament\Concerns\CoNhapJson;
use App\Filament\Resources\LoTrinhs\LoTrinhResource;
use App\Support\LoTrinh\KhungDeXuat;
use App\Support\NhapModule\BoNhapLoTrinh;
use Filament\Actions\Action;
use Filament\Actions\CreateAction;
use Filament\Notifications\Notification;
use Filament\Resources\Pages\ListRecords;
use Filament\Support\Icons\Heroicon;
use RuntimeException;

class ListLoTrinhs extends ListRecords
{
    use CoNhapJson;

    protected static string $resource = LoTrinhResource::class;

    protected function getHeaderActions(): array
    {
        return [
            Action::make('nhap_khung')->label('Nhập khung đề xuất')->icon(Heroicon::OutlinedArrowDownTray)
                ->requiresConfirmation()
                ->modalHeading('Nhập khung đề xuất?')
                ->modalDescription('Thêm 54 module nháp theo khung đề xuất (chưa ai duyệt). Module đã có mã trùng thì giữ nguyên. Người học không thấy module nháp.')
                ->modalSubmitActionLabel('Nhập nháp')
                ->action(function (): void {
                    try {
                        $n = KhungDeXuat::nhap();
                    } catch (RuntimeException $e) {
                        Notification::make()->title($e->getMessage())->danger()->send();

                        return;
                    }

                    Notification::make()->title($n > 0 ? "Đã thêm {$n} module nháp." : 'Khung đã có đủ, không thêm module nào.')->success()->send();
                }),
            ...$this->nutNhapJson(new BoNhapLoTrinh),
            CreateAction::make(),
        ];
    }
}
