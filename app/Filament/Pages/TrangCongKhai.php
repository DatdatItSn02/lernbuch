<?php

namespace App\Filament\Pages;

use App\Models\Role;
use App\Models\User;
use App\Support\CongKhai\CongKhai;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Notifications\Notification;
use Filament\Pages\Page;
use Filament\Support\Icons\Heroicon;
use UnitEnum;

/**
 * Trang công khai cho tìm kiếm (G5 tuần 2): bật, tắt; mở đủ các bài A1. Chỉ vai trò Quản trị cao nhất, có hỏi lại và ghi nhật ký.
 */
class TrangCongKhai extends Page
{
    protected static ?string $slug = 'trang-cong-khai';

    protected static ?string $title = 'Trang công khai';

    protected static ?string $navigationLabel = 'Trang công khai';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedGlobeAlt;

    protected static string|UnitEnum|null $navigationGroup = 'Hệ thống';

    protected static ?int $navigationSort = 34;

    protected string $view = 'filament.pages.cong-khai';

    public static function canAccess(): bool
    {
        $user = auth()->user();

        return $user instanceof User && $user->hasRole(Role::CAO_NHAT);
    }

    protected function getHeaderActions(): array
    {
        $bat = CongKhai::bat();

        return [
            Action::make('doi')
                ->label($bat ? 'Tắt trang công khai' : 'Bật trang công khai')
                ->color($bat ? 'danger' : 'primary')
                ->requiresConfirmation()
                ->modalHeading($bat ? 'Tắt trang công khai?' : 'Bật trang công khai?')
                ->modalDescription($bat
                    ? 'Trang từ, trang ngữ pháp và sitemap sẽ trả "không tìm thấy". Máy tìm kiếm sẽ dần bỏ các trang này khỏi kết quả.'
                    : 'Máy tìm kiếm sẽ thấy trang từ và trang ngữ pháp. Đã vào kết quả tìm kiếm thì gỡ ra mất nhiều tuần.')
                ->modalSubmitActionLabel($bat ? 'Tắt' : 'Bật')
                ->action(function (): void {
                    abort_unless(static::canAccess(), 403);
                    /** @var User $nguoi */
                    $nguoi = auth()->user();
                    $moi = ! CongKhai::bat();
                    CongKhai::luu($moi, $nguoi);
                    Notification::make()->title($moi ? 'Đã bật trang công khai' : 'Đã tắt trang công khai')->success()->send();
                }),
            Action::make('moA1')
                ->label('Mở đủ các bài A1')
                ->color('gray')
                ->requiresConfirmation()
                ->modalHeading('Mở đủ các bài ngữ pháp A1?')
                ->modalDescription('Mọi bài A1 sẽ hiện đủ nội dung ở trang công khai. Bài cấp khác vẫn chỉ hiện phần mở đầu; từng bài đổi được ở trang Ngữ pháp.')
                ->modalSubmitActionLabel('Mở')
                ->action(function (): void {
                    abort_unless(static::canAccess(), 403);
                    /** @var User $nguoi */
                    $nguoi = auth()->user();
                    $n = CongKhai::moA1($nguoi);
                    Notification::make()->title($n > 0 ? "Đã mở đủ {$n} bài A1" : 'Không có bài A1 nào cần mở')->success()->send();
                }),
        ];
    }

    /** @return array<string, mixed> */
    protected function getViewData(): array
    {
        return ['bat' => CongKhai::bat(), 'sua' => CongKhai::lanSuaCuoi(), 'dem' => CongKhai::dem()];
    }
}
