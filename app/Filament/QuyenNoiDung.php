<?php

namespace App\Filament;

use App\Support\NhatKy;
use Filament\Actions\BulkAction;
use Filament\Forms\Components\Select;
use Filament\Notifications\Notification;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Filters\SelectFilter;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Quyền ở các trang nội dung: xem và sửa cần content.edit; đổi trạng thái (xuất bản, ẩn) cần thêm content.publish,
 * người chỉ có quyền sửa thấy ô trạng thái nhưng không đổi được (giá trị cũ giữ nguyên khi lưu).
 */
final class QuyenNoiDung
{
    public const TRANG_THAI = ['published' => 'Đã xuất bản', 'draft' => 'Nháp', 'in_review' => 'Chờ duyệt', 'archived' => 'Đã ẩn'];

    public const CAP = [1 => 'A1', 2 => 'A2', 3 => 'B1', 4 => 'B2', 5 => 'C1', 6 => 'C2'];

    public static function sua(): bool
    {
        return auth()->user()?->can('content.edit') ?? false;
    }

    public static function xuatBan(): bool
    {
        return auth()->user()?->can('content.publish') ?? false;
    }

    public static function oTrangThai(): Select
    {
        return Select::make('status')->label('Trạng thái')
            ->options(self::TRANG_THAI)
            ->required()
            ->selectablePlaceholder(false)
            ->disabled(fn () => ! self::xuatBan())
            ->dehydrated(fn () => self::xuatBan())
            ->helperText(fn () => self::xuatBan() ? 'Người học chỉ thấy nội dung đã xuất bản.' : 'Cần quyền xuất bản nội dung để đổi trạng thái.');
    }

    public static function mauTrangThai(string $trangThai): string
    {
        return match ($trangThai) {
            'published' => 'success',
            'draft', 'in_review' => 'warning',
            default => 'gray',
        };
    }

    /** G4 tuần 1: gói của nội dung (cột access_tier). 0 (khách) cũ hiện như Free. */
    public const GOI = [1 => 'Free', 2 => 'Premium'];

    public static function oGoi(): Select
    {
        return Select::make('access_tier')->label('Gói')
            ->options(self::GOI)
            ->default(2)
            ->required()
            ->selectablePlaceholder(false)
            ->formatStateUsing(fn (mixed $state) => $state === null ? 2 : max(1, (int) $state))
            ->disabled(fn () => ! self::sua())
            ->dehydrated(fn () => self::sua())
            ->helperText('Free: người dùng gói Free mở được. Bài có cấp A1 thì Free luôn mở được, dù đặt ở đây là Premium.');
    }

    public static function cotGoi(): TextColumn
    {
        return TextColumn::make('access_tier')->label('Gói')->badge()
            ->formatStateUsing(fn (mixed $state) => self::GOI[max(1, (int) $state)] ?? 'Premium')
            ->color(fn (mixed $state) => (int) $state <= 1 ? 'success' : 'gray');
    }

    public static function locGoi(): SelectFilter
    {
        return SelectFilter::make('access_tier')->label('Gói')->options(self::GOI)
            ->query(function ($query, array $data) {
                $v = $data['value'] ?? null;

                if ($v === null || $v === '') {
                    return $query;
                }

                return (int) $v === 1 ? $query->where('access_tier', '<=', 1) : $query->where('access_tier', '>=', 2);
            });
    }

    /**
     * Hành động hàng loạt "Đặt gói" cho bảng $bang: một dòng nhật ký cho cả lần đặt. Bảng topics: kéo theo mọi chủ đề con.
     */
    public static function datGoiHangLoat(string $bang): BulkAction
    {
        return BulkAction::make('dat-goi')->label('Đặt gói')->icon(Heroicon::OutlinedTag)
            ->visible(fn () => self::sua())
            ->schema([Select::make('access_tier')->label('Gói')->options(self::GOI)->required()->selectablePlaceholder(false)->default(1)])
            ->requiresConfirmation()
            ->modalDescription(fn (Collection $records) => 'Đổi gói của '.$records->count().' dòng đã chọn'.($bang === 'topics' ? ' và mọi chủ đề con của chúng' : '').'.')
            ->action(function (Collection $records, array $data) use ($bang): void {
                abort_unless(self::sua(), 403);
                $so = self::datGoi($bang, $records->map(fn ($r) => $r->getKey())->values()->all(), (int) $data['access_tier']);
                Notification::make()->title('Đã đặt gói cho '.$so.' dòng')->success()->send();
            })
            ->deselectRecordsAfterCompletion();
    }

    /**
     * Đặt access_tier cho các dòng (và chủ đề con, với topics); ghi một dòng nhật ký content.access_tier. Trả số dòng đã đặt.
     *
     * @param  list<int|string>  $ids
     */
    public static function datGoi(string $bang, array $ids, int $goi): int
    {
        $goi = $goi <= 1 ? 1 : 2;
        $ids = array_values(array_map('intval', $ids));

        if ($bang === 'topics') {
            $moi = $ids;

            while ($moi !== []) {
                $moi = DB::table('topics')->whereIn('parent_id', $moi)->whereNotIn('id', $ids)->pluck('id')->map(fn ($v) => (int) $v)->all();
                $ids = [...$ids, ...$moi];
            }
        }

        if ($ids === []) {
            return 0;
        }

        DB::table($bang)->whereIn('id', $ids)->update(['access_tier' => $goi, 'updated_at' => now()->getTimestamp(), 'updated_by' => auth()->id()]);
        NhatKy::ghi('content.access_tier', null, [], ['bang' => $bang, 'access_tier' => $goi, 'ids' => $ids]);

        return count($ids);
    }
}
