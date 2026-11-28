<?php

namespace App\Filament\Pages;

use App\Filament\Resources\Thes\TheResource;
use App\Models\User;
use App\Support\QuanTri\TuHayTra;
use BackedEnum;
use Filament\Notifications\Notification;
use Filament\Pages\Page;
use Filament\Support\Icons\Heroicon;
use InvalidArgumentException;
use UnitEnum;

/** Từ hay được tra bằng AI (cần content.edit): xếp theo số lần tra, nút Tạo thẻ nháp cho từ chưa có thẻ. */
class TrangTuHayTra extends Page
{
    protected static ?string $slug = 'tu-hay-tra';

    protected static ?string $title = 'Từ hay được tra bằng AI';

    protected static ?string $navigationLabel = 'Từ hay được tra bằng AI';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedMagnifyingGlass;

    protected static string|UnitEnum|null $navigationGroup = 'Nội dung';

    protected static ?int $navigationSort = 55;

    protected string $view = 'filament.pages.tu-hay-tra';

    public static function canAccess(): bool
    {
        return auth()->user()?->can('content.edit') ?? false;
    }

    public function taoThe(string $hash): void
    {
        abort_unless(static::canAccess(), 403);
        /** @var User $nguoi */
        $nguoi = auth()->user();

        try {
            $the = TuHayTra::taoThe($hash, $nguoi);
        } catch (InvalidArgumentException $e) {
            Notification::make()->title($e->getMessage())->danger()->send();

            return;
        }

        Notification::make()->title('Đã tạo thẻ nháp. Sửa lại, gắn chủ đề nhỏ rồi xuất bản.')->success()->send();
        $this->redirect(TheResource::getUrl('edit', ['record' => $the]));
    }

    /** @return array<string, mixed> */
    protected function getViewData(): array
    {
        return ['ds' => TuHayTra::danhSach()];
    }
}
