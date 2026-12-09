<?php

namespace App\Providers\Filament;

use App\Support\QuanTri\MauQuanTri;
use Filament\Actions\Action;
use Filament\FontProviders\LocalFontProvider;
use Filament\Http\Middleware\Authenticate;
use Filament\Http\Middleware\AuthenticateSession;
use Filament\Http\Middleware\DisableBladeIconComponents;
use Filament\Http\Middleware\DispatchServingFilamentEvent;
use Filament\Pages\Dashboard;
use Filament\Panel;
use Filament\PanelProvider;
use Filament\Resources\Resource;
use Filament\Support\Facades\FilamentTimezone;
use Filament\Tables\Table;
use Filament\Widgets\AccountWidget;
use Illuminate\Cookie\Middleware\AddQueuedCookiesToResponse;
use Illuminate\Cookie\Middleware\EncryptCookies;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Routing\Middleware\SubstituteBindings;
use Illuminate\Session\Middleware\StartSession;
use Illuminate\View\Middleware\ShareErrorsFromSession;

class AdminPanelProvider extends PanelProvider
{
    /** Giờ hiện trong trang quản trị (database lưu Unix timestamp, app chạy giờ UTC). */
    public const MUI_GIO = 'Asia/Ho_Chi_Minh';

    /** Tên đọc được của nút Lọc trên bảng: kèm số bộ lọc đang dùng, đúng số hiện trên nút. */
    public static function nhanNutLoc(int $dangDung): string
    {
        return "Lọc, đang dùng {$dangDung}";
    }

    public function boot(): void
    {
        FilamentTimezone::set(self::MUI_GIO);

        // Tiếng Việt chỉ viết hoa chữ đầu ("Nguồn và giấy phép"), không viết hoa mọi chữ như tiêu đề tiếng Anh
        Resource::titleCaseModelLabel(false);

        // Nút Lọc của bảng là nút biểu tượng kèm số bộ lọc đang dùng; tên đọc được phải chứa chữ nhìn thấy (WCAG 2.5.3)
        Table::configureUsing(fn (Table $table) => $table->filtersTriggerAction(
            fn (Action $action) => $action->label(fn (): string => self::nhanNutLoc($table->getActiveFiltersCount())),
        ));
    }

    public function panel(Panel $panel): Panel
    {
        return $panel
            ->default()
            ->id('admin')
            ->brandName('Lernbuch')
            ->path('admin')
            ->login()
            // Cùng bảng màu với app học (design/tokens.css), bậc tối đủ tương phản cho nút ở cả hai giao diện (MauQuanTri);
            // font tự lưu trữ nằm trong theme.
            ->colors(MauQuanTri::tatCa())
            ->font('Be Vietnam Pro', provider: LocalFontProvider::class)
            ->viteTheme('resources/css/filament/admin/theme.css')
            ->navigationGroups(['Người dùng', 'Bán hàng', 'Nội dung', 'Hệ thống'])
            ->discoverResources(in: app_path('Filament/Resources'), for: 'App\Filament\Resources')
            ->discoverPages(in: app_path('Filament/Pages'), for: 'App\Filament\Pages')
            ->pages([
                Dashboard::class,
            ])
            ->discoverWidgets(in: app_path('Filament/Widgets'), for: 'App\Filament\Widgets')
            ->widgets([
                AccountWidget::class,
                // TongQuanWidget (app/Filament/Widgets) được tìm tự động
            ])
            ->middleware([
                EncryptCookies::class,
                AddQueuedCookiesToResponse::class,
                StartSession::class,
                AuthenticateSession::class,
                ShareErrorsFromSession::class,
                PreventRequestForgery::class,
                SubstituteBindings::class,
                DisableBladeIconComponents::class,
                DispatchServingFilamentEvent::class,
            ])
            ->authMiddleware([
                Authenticate::class,
            ]);
    }
}
