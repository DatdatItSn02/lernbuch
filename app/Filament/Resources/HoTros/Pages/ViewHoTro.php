<?php

namespace App\Filament\Resources\HoTros\Pages;

use App\Filament\Resources\HoTros\HoTroResource;
use App\Models\SupportTicket;
use App\Models\User;
use App\Support\HoTro\LienHe;
use Filament\Actions\Action;
use Filament\Forms\Components\Textarea;
use Filament\Notifications\Notification;
use Filament\Resources\Pages\ViewRecord;
use Filament\Support\Icons\Heroicon;
use InvalidArgumentException;

/** Một yêu cầu hỗ trợ: Trả lời, Đã xong, Đóng, Mở lại. */
class ViewHoTro extends ViewRecord
{
    protected static string $resource = HoTroResource::class;

    private function yeuCau(): SupportTicket
    {
        /** @var SupportTicket $t */
        $t = $this->getRecord();

        return $t;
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
        $this->redirect(HoTroResource::getUrl('view', ['record' => $this->yeuCau()]));
    }

    protected function getHeaderActions(): array
    {
        return [
            Action::make('tra-loi')->label('Trả lời')->icon(Heroicon::OutlinedPaperAirplane)
                ->visible(fn () => $this->yeuCau()->status !== 'closed')
                ->modalHeading('Trả lời yêu cầu')
                ->modalDescription('Câu trả lời hiện ở trang Liên hệ của người học và được gửi tới email của yêu cầu.')
                ->schema([Textarea::make('noi_dung')->label('Câu trả lời')->required()->maxLength(2000)->rows(6)])
                ->modalSubmitActionLabel('Gửi trả lời')
                ->action(fn (array $data) => $this->lam(fn () => LienHe::traLoi($this->yeuCau(), $this->nhanVien(), (string) $data['noi_dung']), 'Đã gửi câu trả lời')),

            Action::make('xong')->label('Đã xong')->icon(Heroicon::OutlinedCheck)
                ->visible(fn () => in_array($this->yeuCau()->status, ['open', 'pending'], true))
                ->action(fn () => $this->lam(fn () => LienHe::doiTrangThai($this->yeuCau(), $this->nhanVien(), 'solved'), 'Đã đánh dấu xong')),

            Action::make('dong')->label('Đóng')->icon(Heroicon::OutlinedLockClosed)
                ->visible(fn () => $this->yeuCau()->status !== 'closed')
                ->requiresConfirmation()
                ->modalHeading('Đóng yêu cầu này?')
                ->modalDescription('Người học không gửi thêm tin vào yêu cầu đã đóng được.')
                ->action(fn () => $this->lam(fn () => LienHe::doiTrangThai($this->yeuCau(), $this->nhanVien(), 'closed'), 'Đã đóng yêu cầu')),

            Action::make('mo-lai')->label('Mở lại')->icon(Heroicon::OutlinedArrowPath)
                ->visible(fn () => in_array($this->yeuCau()->status, ['solved', 'closed'], true))
                ->action(fn () => $this->lam(fn () => LienHe::doiTrangThai($this->yeuCau(), $this->nhanVien(), 'open'), 'Đã mở lại yêu cầu')),
        ];
    }
}
