<?php

namespace App\Filament\Resources\BaoLois\Pages;

use App\Filament\Resources\BaoLois\BaoLoiResource;
use App\Filament\Resources\BoBaiTaps\BoBaiTapResource;
use App\Filament\Resources\DongTus\DongTuResource;
use App\Filament\Resources\GiaiThichAis\GiaiThichAiResource;
use App\Filament\Resources\NguPhaps\NguPhapResource;
use App\Filament\Resources\Thes\TheResource;
use App\Models\ContentReport;
use App\Models\User;
use App\Support\HoTro\BaoLoi;
use Filament\Actions\Action;
use Filament\Forms\Components\Textarea;
use Filament\Notifications\Notification;
use Filament\Resources\Pages\ViewRecord;
use Filament\Support\Icons\Heroicon;
use InvalidArgumentException;

/** Một báo lỗi: mở mục để sửa, Nhận, Đã sửa, Từ chối, Mở lại. */
class ViewBaoLoi extends ViewRecord
{
    protected static string $resource = BaoLoiResource::class;

    private const TRANG_SUA = [
        'the' => TheResource::class, 'ngu-phap' => NguPhapResource::class, 'bai-tap' => BoBaiTapResource::class, 'dong-tu' => DongTuResource::class,
        'giai-thich-ai' => GiaiThichAiResource::class,
    ];

    private function baoLoi(): ContentReport
    {
        /** @var ContentReport $r */
        $r = $this->getRecord();

        return $r;
    }

    private function nhanVien(): User
    {
        /** @var User $u */
        $u = auth()->user();

        return $u;
    }

    private function lam(callable $viec, string $xong): void
    {
        try {
            $viec();
        } catch (InvalidArgumentException $e) {
            Notification::make()->title($e->getMessage())->danger()->send();

            return;
        }

        Notification::make()->title($xong)->success()->send();
        $this->redirect(BaoLoiResource::getUrl('view', ['record' => $this->baoLoi()]));
    }

    protected function getHeaderActions(): array
    {
        $noiSua = BaoLoi::noiSua($this->baoLoi()->target_type, $this->baoLoi()->target_id);

        return [
            Action::make('mo-muc')->label('Mở mục để sửa')->icon(Heroicon::OutlinedPencilSquare)
                ->visible($noiSua !== null)
                ->url(fn () => $noiSua !== null ? self::TRANG_SUA[$noiSua[0]]::getUrl('edit', ['record' => $noiSua[1]]) : null),

            Action::make('nhan')->label('Nhận')->icon(Heroicon::OutlinedHandRaised)
                ->visible(fn () => $this->baoLoi()->status === 'open')
                ->action(fn () => $this->lam(fn () => BaoLoi::nhan($this->baoLoi(), $this->nhanVien()), 'Đã nhận báo lỗi')),

            Action::make('da-sua')->label('Đã sửa')->icon(Heroicon::OutlinedCheck)
                ->visible(fn () => in_array($this->baoLoi()->status, ['open', 'accepted'], true))
                ->modalHeading('Đánh dấu đã sửa')
                ->schema([Textarea::make('ghi_chu')->label('Ghi chú (không bắt buộc)')->maxLength(500)->rows(3)])
                ->modalSubmitActionLabel('Lưu đã sửa')
                ->action(fn (array $data) => $this->lam(fn () => BaoLoi::daSua($this->baoLoi(), $this->nhanVien(), $data['ghi_chu'] ?? null), 'Đã đánh dấu đã sửa')),

            Action::make('tu-choi')->label('Từ chối')->icon(Heroicon::OutlinedXMark)
                ->visible(fn () => in_array($this->baoLoi()->status, ['open', 'accepted'], true))
                ->modalHeading('Từ chối báo lỗi')
                ->schema([Textarea::make('ghi_chu')->label('Lý do từ chối')->required()->maxLength(500)->rows(3)])
                ->action(fn (array $data) => $this->lam(fn () => BaoLoi::tuChoi($this->baoLoi(), $this->nhanVien(), (string) $data['ghi_chu']), 'Đã từ chối báo lỗi')),

            Action::make('mo-lai')->label('Mở lại')->icon(Heroicon::OutlinedArrowPath)
                ->visible(fn () => in_array($this->baoLoi()->status, ['fixed', 'rejected'], true))
                ->requiresConfirmation()
                ->modalHeading('Mở lại báo lỗi này?')
                ->action(fn () => $this->lam(fn () => BaoLoi::moLai($this->baoLoi(), $this->nhanVien()), 'Đã mở lại báo lỗi')),
        ];
    }
}
