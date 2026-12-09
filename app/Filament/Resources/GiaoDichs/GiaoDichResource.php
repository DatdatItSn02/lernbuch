<?php

namespace App\Filament\Resources\GiaoDichs;

use App\Filament\Resources\GiaoDichs\Pages\ListGiaoDichs;
use App\Filament\Resources\GiaoDichs\Pages\ViewGiaoDich;
use App\Filament\Resources\NhatKyAis\NhatKyAiResource;
use App\Models\Payment;
use App\Support\ThanhToan\KhopTay;
use BackedEnum;
use Filament\Actions\ViewAction;
use Filament\Infolists\Components\TextEntry;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Filters\SelectFilter;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\HtmlString;
use UnitEnum;

/** Giao dịch tiền vào (G4 tuần 4): mặc định chỉ khoản chưa khớp; khớp tay vào đơn, bỏ qua. Xem: orders.view; khớp: orders.refund. */
class GiaoDichResource extends Resource
{
    protected static ?string $model = Payment::class;

    protected static ?string $slug = 'giao-dich';

    protected static ?string $modelLabel = 'giao dịch';

    protected static ?string $pluralModelLabel = 'Giao dịch';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedBanknotes;

    protected static string|UnitEnum|null $navigationGroup = 'Bán hàng';

    protected static ?int $navigationSort = 2;

    public const TINH_TRANG = ['chua_khop' => 'Chưa khớp', 'da_khop' => 'Đã khớp', 'bo_qua' => 'Đã bỏ qua', 'tat_ca' => 'Tất cả'];

    public const TRANG_THAI = ['succeeded' => 'Đã khớp', 'unmatched' => 'Chưa khớp', 'refunded' => 'Đã hoàn', 'failed' => 'Lỗi'];

    public static function canAccess(): bool
    {
        return auth()->user()?->can('orders.view') ?? false;
    }

    public static function canCreate(): bool
    {
        return false;
    }

    public static function canEdit(Model $record): bool
    {
        return false;
    }

    public static function canDelete(Model $record): bool
    {
        return false;
    }

    public static function canDeleteAny(): bool
    {
        return false;
    }

    public static function lyDo(Payment $p): ?string
    {
        $ma = ($p->payer_info ?? [])['reason'] ?? null;

        return is_string($ma) ? (KhopTay::LY_DO[$ma] ?? $ma) : null;
    }

    public static function maDon(Payment $p): ?string
    {
        return $p->order_id !== null ? DB::table('orders')->where('id', $p->order_id)->value('code') : (($p->payer_info ?? [])['order_code'] ?? null);
    }

    public static function infolist(Schema $schema): Schema
    {
        return $schema->columns(3)->components([
            TextEntry::make('amount')->label('Số tiền')->formatStateUsing(fn ($state) => KhopTay::tien((int) $state)),
            TextEntry::make('status')->label('Trạng thái')->formatStateUsing(fn (string $state) => self::TRANG_THAI[$state] ?? $state),
            TextEntry::make('ly_do')->label('Lý do chưa khớp')->state(fn (Payment $record) => self::lyDo($record))->placeholder('—'),
            TextEntry::make('gateway')->label('Cổng'),
            TextEntry::make('gateway_txn_id')->label('Mã giao dịch'),
            TextEntry::make('ma_don')->label('Mã đơn')->state(fn (Payment $record) => self::maDon($record))->placeholder('—'),
            TextEntry::make('paid_at')->label('Nhận lúc')->formatStateUsing(fn ($state) => NhatKyAiResource::luc($state)),
            TextEntry::make('bo_qua')->label('Bỏ qua')->state(fn (Payment $record) => KhopTay::daBoQua($record) ? 'Không phải tiền mua gói' : null)->placeholder('Không'),
            TextEntry::make('transfer_content')->label('Nội dung chuyển khoản')->placeholder('—'),
            TextEntry::make('raw')->label('Dữ liệu gốc')->state(fn (Payment $record) => self::bangRaw($record))->html()->columnSpanFull(),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('paid_at')->label('Nhận lúc')->formatStateUsing(fn ($state) => NhatKyAiResource::luc($state))->sortable(),
                TextColumn::make('amount')->label('Số tiền')->formatStateUsing(fn ($state) => KhopTay::tien((int) $state))->sortable(),
                TextColumn::make('transfer_content')->label('Nội dung')->limit(50)->searchable()->placeholder('—'),
                TextColumn::make('gateway')->label('Cổng'),
                TextColumn::make('status')->label('Trạng thái')->badge()->formatStateUsing(fn (string $state) => self::TRANG_THAI[$state] ?? $state)
                    ->color(fn (string $state) => $state === 'unmatched' ? 'warning' : ($state === 'succeeded' ? 'success' : 'gray')),
                TextColumn::make('ly_do')->label('Lý do')->state(fn (Payment $record) => self::lyDo($record))->placeholder('—'),
                TextColumn::make('ma_don')->label('Mã đơn')->state(fn (Payment $record) => self::maDon($record))->placeholder('—'),
            ])
            ->filters([
                SelectFilter::make('tinh_trang')->label('Tình trạng')->options(self::TINH_TRANG)->default('chua_khop')->selectablePlaceholder(false)
                    ->query(fn (Builder $query, array $data) => self::loc($query, (string) ($data['value'] ?? 'chua_khop'))),
            ])
            ->defaultSort('id', 'desc')
            ->recordActions([ViewAction::make()]);
    }

    /** @param Builder<Payment> $q */
    public static function loc(Builder $q, string $tinhTrang): Builder
    {
        $boQua = "JSON_EXTRACT(payer_info, '$.dismissed_at')";

        return match ($tinhTrang) {
            'chua_khop' => $q->where('status', 'unmatched')->where(fn (Builder $w) => $w->whereNull('payer_info')->orWhereRaw("{$boQua} IS NULL")),
            'bo_qua' => $q->where('status', 'unmatched')->whereRaw("{$boQua} IS NOT NULL"),
            'da_khop' => $q->whereIn('status', ['succeeded', 'refunded']),
            default => $q,
        };
    }

    public static function getPages(): array
    {
        return [
            'index' => ListGiaoDichs::route('/'),
            'view' => ViewGiaoDich::route('/{record}'),
        ];
    }

    private static function bangRaw(Payment $p): HtmlString
    {
        $html = '';

        foreach ($p->raw ?? [] as $k => $v) {
            $html .= '<p><strong>'.e((string) $k).'</strong>: '.e(is_scalar($v) || $v === null ? var_export($v, true) : (string) json_encode($v)).'</p>';
        }

        return new HtmlString($html !== '' ? $html : '<p>Không có (ghi tay).</p>');
    }
}
