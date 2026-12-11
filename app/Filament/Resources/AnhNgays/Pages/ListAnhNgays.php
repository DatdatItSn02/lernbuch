<?php

namespace App\Filament\Resources\AnhNgays\Pages;

use App\Filament\Resources\AnhNgays\AnhNgayResource;
use App\Support\AnhNgay\AnhNgay;
use App\Support\AnhNgay\KhoAnhNgay;
use Filament\Actions\Action;
use Filament\Actions\CreateAction;
use Filament\Resources\Pages\ListRecords;
use Filament\Support\Icons\Heroicon;

class ListAnhNgays extends ListRecords
{
    protected static string $resource = AnhNgayResource::class;

    public function getSubheading(): ?string
    {
        $dong = sprintf('%d ảnh đang bật. Kho ảnh đã dùng %.1f / %d MB.', AnhNgay::dungDuoc()->count(), KhoAnhNgay::daDung() / 1048576, (int) config('anh_ngay.tran_mb'));

        return KhoAnhNgay::coGd() ? $dong : $dong.' Máy chủ không có GD: ảnh không được thu nhỏ.';
    }

    protected function getHeaderActions(): array
    {
        return [
            Action::make('lich')->label('Lịch ảnh')->icon(Heroicon::OutlinedCalendarDays)->color('gray')->url(AnhNgayResource::getUrl('lich')),
            CreateAction::make(),
        ];
    }
}
