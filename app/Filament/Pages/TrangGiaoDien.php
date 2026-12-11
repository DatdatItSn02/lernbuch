<?php

namespace App\Filament\Pages;

use App\Models\Role;
use App\Models\User;
use App\Support\GiaoDien;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Notifications\Notification;
use Filament\Pages\Page;
use Filament\Support\Icons\Heroicon;
use UnitEnum;

/** Giao diện của website (làm lại giao diện theo mẫu L, đợt 1): chỉ Quản trị cao nhất, có hỏi lại và ghi nhật ký; có hiệu lực ngay. */
class TrangGiaoDien extends Page
{
    protected static ?string $slug = 'giao-dien-website';

    protected static ?string $title = 'Giao diện website';

    protected static ?string $navigationLabel = 'Giao diện website';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedPaintBrush;

    protected static string|UnitEnum|null $navigationGroup = 'Hệ thống';

    protected static ?int $navigationSort = 33;

    protected string $view = 'filament.pages.giao-dien-website';

    public static function canAccess(): bool
    {
        $user = auth()->user();

        return $user instanceof User && $user->hasRole(Role::CAO_NHAT);
    }

    protected function getHeaderActions(): array
    {
        $l = GiaoDien::chung() === GiaoDien::L;

        return [
            Action::make('doi')
                ->label($l ? 'Về giao diện cũ' : 'Bật giao diện L cho mọi người')
                ->color($l ? 'gray' : 'primary')
                ->requiresConfirmation()
                ->modalHeading($l ? 'Về giao diện cũ?' : 'Bật giao diện L cho mọi người?')
                ->modalDescription($l
                    ? 'Mọi người sẽ thấy lại giao diện cũ ngay ở lần tải trang kế tiếp.'
                    : 'Mọi người học và khách sẽ thấy giao diện L ngay ở lần tải trang kế tiếp. Bố cục các màn chưa đổi; chỉ màu, phông và bo góc đổi.')
                ->modalSubmitActionLabel($l ? 'Về giao diện cũ' : 'Bật')
                ->action(function (): void {
                    abort_unless(static::canAccess(), 403);
                    /** @var User $nguoi */
                    $nguoi = auth()->user();
                    $moi = GiaoDien::chung() === GiaoDien::L ? GiaoDien::CU : GiaoDien::L;
                    GiaoDien::luu($moi, $nguoi);
                    Notification::make()->title($moi === GiaoDien::L ? 'Đã bật giao diện L' : 'Đã về giao diện cũ')->success()->send();
                }),
        ];
    }

    /** @return array<string, mixed> */
    protected function getViewData(): array
    {
        return ['giaoDien' => GiaoDien::chung(), 'sua' => GiaoDien::lanSuaCuoi()];
    }
}
