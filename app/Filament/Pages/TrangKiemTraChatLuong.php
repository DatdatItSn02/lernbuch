<?php

namespace App\Filament\Pages;

use App\Support\QuanTri\KiemTraChatLuong;
use BackedEnum;
use Filament\Pages\Page;
use Filament\Support\Icons\Heroicon;
use UnitEnum;

/** Kiểm tra chất lượng nội dung (cần content.edit, chỉ đọc): mỗi loại thiếu sót một dòng, số lượng và tối đa 10 mẫu có liên kết sửa. */
class TrangKiemTraChatLuong extends Page
{
    protected static ?string $slug = 'kiem-tra-chat-luong';

    protected static ?string $title = 'Kiểm tra chất lượng';

    protected static ?string $navigationLabel = 'Kiểm tra chất lượng';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedClipboardDocumentCheck;

    protected static string|UnitEnum|null $navigationGroup = 'Nội dung';

    protected static ?int $navigationSort = 56;

    protected string $view = 'filament.pages.kiem-tra-chat-luong';

    public static function canAccess(): bool
    {
        return auth()->user()?->can('content.edit') ?? false;
    }

    /** @return array<string, mixed> */
    protected function getViewData(): array
    {
        return ['ds' => KiemTraChatLuong::tatCa()];
    }
}
