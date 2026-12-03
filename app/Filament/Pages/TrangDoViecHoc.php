<?php

namespace App\Filament\Pages;

use App\Support\QuanTri\DoViecHoc;
use BackedEnum;
use Filament\Pages\Page;
use Filament\Support\Icons\Heroicon;
use UnitEnum;

/** Đo việc học (G3 tuần 8): người học mới, mỗi ngày, quay lại D1 và D7, phễu; cần quyền users.view. Chỉ xem, nhớ 10 phút. */
class TrangDoViecHoc extends Page
{
    protected static ?string $slug = 'do-viec-hoc';

    protected static ?string $title = 'Đo việc học';

    protected static ?string $navigationLabel = 'Đo việc học';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedPresentationChartLine;

    protected static string|UnitEnum|null $navigationGroup = 'Người dùng';

    protected static ?int $navigationSort = 5;

    protected string $view = 'filament.pages.do-viec-hoc';

    public static function canAccess(): bool
    {
        return auth()->user()?->can('users.view') ?? false;
    }

    /** @return array<string, mixed> */
    protected function getViewData(): array
    {
        return ['d' => DoViecHoc::nho()];
    }
}
