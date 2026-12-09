<?php

namespace App\Filament\Resources\GiaoDichs\Pages;

use App\Filament\Resources\DonHangs\DonHangResource;
use App\Filament\Resources\GiaoDichs\GiaoDichResource;
use App\Models\Payment;
use App\Support\ThanhToan\KhopTay;
use Filament\Actions\Action;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Notifications\Notification;
use Filament\Resources\Pages\ViewRecord;
use Filament\Support\Icons\Heroicon;
use Illuminate\Validation\ValidationException;

/** Một giao dịch: Khớp vào đơn, Không phải tiền mua gói, Bỏ đánh dấu bỏ qua (cần orders.refund). */
class ViewGiaoDich extends ViewRecord
{
    protected static string $resource = GiaoDichResource::class;

    private function giaoDich(): Payment
    {
        /** @var Payment $p */
        $p = $this->getRecord();

        return $p;
    }

    private function lam(callable $viec, string $xong): void
    {
        abort_unless(DonHangResource::duocSua(), 403);

        try {
            $viec();
        } catch (ValidationException $e) {
            Notification::make()->title(implode(' ', array_merge(...array_values($e->errors()))))->danger()->send();

            return;
        }

        Notification::make()->title($xong)->success()->send();
        $this->redirect(GiaoDichResource::getUrl('view', ['record' => $this->giaoDich()]));
    }

    protected function getHeaderActions(): array
    {
        $nv = (int) auth()->id();
        $chua = fn () => DonHangResource::duocSua() && $this->giaoDich()->status === 'unmatched';

        return [
            Action::make('khop')->label('Khớp vào đơn')->icon(Heroicon::OutlinedLink)
                ->visible($chua)
                ->schema([
                    TextInput::make('ma_don')->label('Mã đơn (dạng LB…)')->required()->maxLength(20)
                        ->default(fn () => ($this->giaoDich()->payer_info ?? [])['order_code'] ?? null),
                    Toggle::make('nhan_thieu')->label('Chấp nhận dù thiếu tiền'),
                ])
                ->modalSubmitActionLabel('Khớp')
                ->action(fn (array $data) => $this->lam(
                    fn () => KhopTay::khop($this->giaoDich(), (string) $data['ma_don'], (bool) ($data['nhan_thieu'] ?? false), $nv),
                    'Đã khớp và mở gói',
                )),

            Action::make('bo-qua')->label('Không phải tiền mua gói')->icon(Heroicon::OutlinedEyeSlash)->color('gray')
                ->visible(fn () => $chua() && ! KhopTay::daBoQua($this->giaoDich()))
                ->requiresConfirmation()
                ->action(fn () => $this->lam(fn () => KhopTay::boQua($this->giaoDich(), $nv), 'Đã bỏ qua')),

            Action::make('bo-bo-qua')->label('Đưa lại vào Chưa khớp')->icon(Heroicon::OutlinedEye)->color('gray')
                ->visible(fn () => $chua() && KhopTay::daBoQua($this->giaoDich()))
                ->action(fn () => $this->lam(fn () => KhopTay::boQua($this->giaoDich(), $nv, false), 'Đã đưa lại vào Chưa khớp')),
        ];
    }
}
