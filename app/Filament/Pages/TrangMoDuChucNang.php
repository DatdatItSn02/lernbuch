<?php

namespace App\Filament\Pages;

use App\Filament\Resources\Gois\GoiResource;
use App\Models\Role;
use App\Models\User;
use App\Support\QuanTri\MoDuChucNang;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Notifications\Notification;
use Filament\Pages\Page;
use Filament\Support\Icons\Heroicon;
use UnitEnum;

/**
 * Mở đủ chức năng (G4 tuần 1): trạng thái công tắc, gói đang mở tạm, xem trước nếu tắt. Xem: plans.manage; đổi: quản trị cao
 * nhất. Chưa có nút tắt (MoDuChucNang::CHO_TAT); công tắc đang tắt thì có nút bật lại.
 */
class TrangMoDuChucNang extends Page
{
    protected static ?string $slug = 'mo-du-chuc-nang';

    protected static ?string $title = 'Mở đủ chức năng';

    protected static ?string $navigationLabel = 'Mở đủ chức năng';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedLockOpen;

    protected static string|UnitEnum|null $navigationGroup = 'Hệ thống';

    protected static ?int $navigationSort = 21;

    protected string $view = 'filament.pages.mo-du-chuc-nang';

    public static function canAccess(): bool
    {
        return auth()->user()?->can('plans.manage') ?? false;
    }

    public static function doiDuoc(): bool
    {
        $user = auth()->user();

        return $user instanceof User && $user->hasRole(Role::CAO_NHAT);
    }

    protected function getHeaderActions(): array
    {
        $bat = MoDuChucNang::bat();

        return [
            Action::make('bat')
                ->label('Bật lại mở đủ chức năng')
                ->visible(fn () => ! $bat && self::doiDuoc())
                ->requiresConfirmation()
                ->modalDescription('Mọi người sẽ dùng quyền lợi của gói '.GoiResource::tenGoiMo().' (nếu tốt hơn gói của họ) ngay ở lần bấm kế tiếp.')
                ->modalSubmitActionLabel('Bật')
                ->action(function (): void {
                    abort_unless(self::doiDuoc(), 403);
                    /** @var User $nguoi */
                    $nguoi = auth()->user();
                    MoDuChucNang::luu(true, $nguoi);
                    Notification::make()->title('Đã bật mở đủ chức năng')->success()->send();
                }),
        ];
    }

    /** @return array<string, mixed> */
    protected function getViewData(): array
    {
        return ['bat' => MoDuChucNang::bat(), 'choTat' => MoDuChucNang::choTat(), 'goiMo' => GoiResource::tenGoiMo(), 'sua' => MoDuChucNang::lanSuaCuoi(),
            'xem' => MoDuChucNang::xemTruoc(), 'tenQuyenLoi' => ['custom_decks' => 'Bộ thẻ tự tạo', 'dictation_links' => 'Đường dẫn nghe riêng', 'exam_prep' => 'Đề luyện đã mở']];
    }
}
