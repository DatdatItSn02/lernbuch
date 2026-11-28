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

    /** @return array<string, mixed> */
    protected function getViewData(): array
    {
        /** @var User $u */
        $u = auth()->user();

        return ['so' => TongQuan::so($u), 'canhBao' => TongQuan::canhBao($u)];
    }
}
