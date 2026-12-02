<?php

namespace App\Filament\Pages;

use App\Models\Role;
use App\Models\User;
use App\Support\QuanTri\DangNhapWebsite;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Notifications\Notification;
use Filament\Pages\Page;
use Filament\Support\Icons\Heroicon;
use UnitEnum;

/** Bật, tắt chức năng đăng nhập của website: chỉ vai trò Quản trị cao nhất, có hỏi lại và ghi nhật ký; có hiệu lực ngay. */
class TrangDangNhapWebsite extends Page
{
    protected static ?string $slug = 'dang-nhap-website';

    protected static ?string $title = 'Đăng nhập của website';

    protected static ?string $navigationLabel = 'Đăng nhập của website';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedLockClosed;

    protected static string|UnitEnum|null $navigationGroup = 'Hệ thống';

    protected static ?int $navigationSort = 32;

    protected string $view = 'filament.pages.dang-nhap-website';

    public static function canAccess(): bool
    {
        $user = auth()->user();

        return $user instanceof User && $user->hasRole(Role::CAO_NHAT);
    }

    protected function getHeaderActions(): array
    {
        $bat = DangNhapWebsite::bat();

        return [
            Action::make('doi')
                ->label($bat ? 'Tắt đăng nhập' : 'Bật đăng nhập')
                ->color($bat ? 'danger' : 'primary')
                ->requiresConfirmation()
                ->modalHeading($bat ? 'Tắt đăng nhập của website?' : 'Bật đăng nhập của website?')
                ->modalDescription($bat
                    ? 'Các trang đăng nhập, đăng ký, quên mật khẩu sẽ đóng. Người học đã có tài khoản không đăng nhập mới được cho tới khi bật lại; ai đang đăng nhập vẫn dùng tiếp. Trang quản trị không bị ảnh hưởng.'
                    : 'Người đang xem thử sẽ được đưa về trang đăng nhập ở lần bấm kế tiếp. Tiến độ của tài khoản khách dùng chung được giữ nguyên.')
                ->modalSubmitActionLabel($bat ? 'Tắt' : 'Bật')
                ->action(function (): void {
                    abort_unless(static::canAccess(), 403);
                    /** @var User $nguoi */
                    $nguoi = auth()->user();
                    $moi = ! DangNhapWebsite::bat();
                    DangNhapWebsite::luu($moi, $nguoi);
                    Notification::make()->title($moi ? 'Đã bật đăng nhập' : 'Đã tắt đăng nhập')->success()->send();
                }),
        ];
    }

    /** @return array<string, mixed> */
    protected function getViewData(): array
    {
        return ['bat' => DangNhapWebsite::bat(), 'nguon' => DangNhapWebsite::nguon(), 'sua' => DangNhapWebsite::lanSuaCuoi()];
    }
}
