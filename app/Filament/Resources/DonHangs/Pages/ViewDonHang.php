<?php

namespace App\Filament\Resources\DonHangs\Pages;

use App\Filament\Resources\DonHangs\DonHangResource;
use App\Models\Order;
use App\Support\ThanhToan\HoanTien;
use App\Support\ThanhToan\KhopTay;
use Filament\Actions\Action;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Notifications\Notification;
use Filament\Resources\Pages\ViewRecord;
use Filament\Support\Icons\Heroicon;
use Illuminate\Validation\ValidationException;

/** Một đơn hàng: Ghi hoàn tiền, Ghi giao dịch tay, Huỷ đơn (cần orders.refund). */
class ViewDonHang extends ViewRecord
{
    protected static string $resource = DonHangResource::class;

    private function don(): Order
    {
        /** @var Order $d */
        $d = $this->getRecord();

        return $d;
    }

    /** Chạy một việc; lỗi hiện thông báo đỏ (kèm câu của ô sai), xong thì tải lại trang. */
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
        $this->redirect(DonHangResource::getUrl('view', ['record' => $this->don()]));
    }

    protected function getHeaderActions(): array
    {
        $nv = (int) auth()->id();

        return [
            Action::make('hoan-tien')->label('Ghi hoàn tiền')->icon(Heroicon::OutlinedArrowUturnLeft)->color('danger')
                ->visible(fn () => DonHangResource::duocSua() && in_array($this->don()->status, ['paid', 'partially_refunded'], true))
                ->modalDescription('Hệ thống chỉ ghi lại. Bạn tự chuyển tiền cho khách ở app ngân hàng.')
                ->schema([
                    TextInput::make('so_tien')->label('Số tiền (đồng)')->required()->integer()->minValue(1)
                        ->default(fn () => (int) (($this->don()->meta ?? [])['overpaid'] ?? HoanTien::conLai($this->don()))),
                    Textarea::make('ly_do')->label('Lý do')->required()->maxLength(HoanTien::LY_DO_TOI_DA),
                    Toggle::make('thu_hoi')->label('Thu hồi gói của đơn này')->default(fn () => ! isset(($this->don()->meta ?? [])['overpaid'])),
                ])
                ->modalSubmitActionLabel('Ghi hoàn tiền')
                ->action(fn (array $data) => $this->lam(
                    fn () => HoanTien::ghi($this->don(), (int) $data['so_tien'], (string) $data['ly_do'], (bool) ($data['thu_hoi'] ?? false), $nv),
                    'Đã ghi hoàn tiền',
                )),

            Action::make('ghi-tay')->label('Ghi giao dịch tay')->icon(Heroicon::OutlinedBanknotes)
                ->visible(fn () => DonHangResource::duocSua() && in_array($this->don()->status, ['pending', 'expired'], true))
                ->modalDescription('Cho khoản tiền đã về tài khoản mà không có webhook. Đơn sẽ thành đã thanh toán và gói được mở.')
                ->schema([
                    TextInput::make('so_tien')->label('Số tiền (đồng)')->required()->integer()->minValue(1)->default(fn () => $this->don()->total),
                    TextInput::make('ma_tham_chieu')->label('Mã tham chiếu ngân hàng')->required()->maxLength(60),
                    Textarea::make('ghi_chu')->label('Ghi chú')->maxLength(255),
                    Toggle::make('nhan_thieu')->label('Chấp nhận dù thiếu tiền'),
                ])
                ->modalSubmitActionLabel('Ghi')
                ->action(fn (array $data) => $this->lam(
                    fn () => KhopTay::ghiTay($this->don(), (int) $data['so_tien'], (string) $data['ma_tham_chieu'], (string) ($data['ghi_chu'] ?? ''), (bool) ($data['nhan_thieu'] ?? false), $nv),
                    'Đã ghi giao dịch và mở gói',
                )),

            Action::make('huy')->label('Huỷ đơn')->icon(Heroicon::OutlinedXMark)->color('gray')
                ->visible(fn () => DonHangResource::duocSua() && $this->don()->status === Order::CHO)
                ->requiresConfirmation()
                ->modalDescription('Đơn không còn chờ thanh toán. Tiền về sau đó sẽ nằm ở Giao dịch chưa khớp.')
                ->action(fn () => $this->lam(fn () => KhopTay::huyDon($this->don(), $nv), 'Đã huỷ đơn')),
        ];
    }
}
