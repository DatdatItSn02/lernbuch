<?php

namespace App\Filament\Widgets;

use App\Models\User;
use App\Support\QuanTri\TongQuan;
use Filament\Widgets\Widget;

/** Trang Tổng quan: cảnh báo cần xử lý và số liệu theo quyền (người học, AI, hỗ trợ, nội dung). */
class TongQuanWidget extends Widget
{
    protected string $view = 'filament.widgets.tong-quan';

    protected int|string|array $columnSpan = 'full';

    protected static ?int $sort = -1;

    /** Vẽ cùng trang (không tải sau): cảnh báo hiện ngay, test đọc được trong HTML của trang. */
    protected static bool $isLazy = false;

    /** @return array<string, mixed> */
    protected function getViewData(): array
    {
        /** @var User $u */
        $u = auth()->user();

        return ['so' => TongQuan::so($u), 'canhBao' => TongQuan::canhBao($u)];
    }
}
