<?php

namespace App\Filament\Resources\DonHangs;

use App\Filament\Resources\DonHangs\Pages\ListDonHangs;
use App\Filament\Resources\DonHangs\Pages\ViewDonHang;
use App\Filament\Resources\NhatKyAis\NhatKyAiResource;
use App\Models\Order;
use App\Models\Plan;
use App\Support\ThanhToan\HoanTien;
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
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\HtmlString;
use UnitEnum;

/** Đơn hàng (G4 tuần 4): xem đơn, giao dịch, khoản hoàn, gói mở từ đơn. Xem: orders.view; hoàn, ghi tay, huỷ: orders.refund. */
class DonHangResource extends Resource
{
    protected static ?string $model = Order::class;

    protected static ?string $slug = 'don-hang';

    protected static ?string $modelLabel = 'đơn hàng';

    protected static ?string $pluralModelLabel = 'Đơn hàng';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedShoppingCart;

    protected static string|UnitEnum|null $navigationGroup = 'Bán hàng';

    protected static ?int $navigationSort = 1;

    public const TRANG_THAI = [
        'pending' => 'Chờ thanh toán', 'paid' => 'Đã thanh toán', 'expired' => 'Hết hạn', 'canceled' => 'Đã huỷ',
        'refunded' => 'Đã hoàn tiền', 'partially_refunded' => 'Đã hoàn một phần',
    ];

    public static function canAccess(): bool
    {
        return auth()->user()?->can('orders.view') ?? false;
    }

    public static function duocSua(): bool
    {
        return auth()->user()?->can('orders.refund') ?? false;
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

    public static function mauTrangThai(string $tt): string
    {
        return match ($tt) {
            'paid' => 'success',
            'pending' => 'warning',
            'refunded', 'partially_refunded' => 'danger',
            default => 'gray',
        };
    }

    public static function infolist(Schema $schema): Schema
    {
        $tien = fn ($v) => KhopTay::tien((int) $v);

        return $schema->columns(3)->components([
            TextEntry::make('code')->label('Mã đơn'),
            TextEntry::make('status')->label('Trạng thái')->badge()->formatStateUsing(fn (string $state) => self::TRANG_THAI[$state] ?? $state)->color(fn (string $state) => self::mauTrangThai($state)),
            TextEntry::make('nguoi.email')->label('Người mua')->placeholder('—'),
            TextEntry::make('goi.name')->label('Gói'),
            TextEntry::make('subtotal')->label('Giá gói')->formatStateUsing($tien),
            TextEntry::make('discount')->label('Giảm')->formatStateUsing($tien),
            TextEntry::make('total')->label('Tổng')->formatStateUsing($tien),
            TextEntry::make('ma_giam')->label('Mã giảm giá')->state(fn (Order $record) => $record->coupon_id !== null ? DB::table('coupons')->where('id', $record->coupon_id)->value('code') : null)->placeholder('Không'),
            TextEntry::make('lech')->label('Trả thừa, trả thiếu')->state(fn (Order $record) => self::lech($record))->placeholder('Không'),
            TextEntry::make('created_at')->label('Tạo lúc')->formatStateUsing(fn ($state) => NhatKyAiResource::luc($state)),
            TextEntry::make('paid_at')->label('Trả lúc')->formatStateUsing(fn ($state) => NhatKyAiResource::luc($state))->placeholder('Chưa'),
            TextEntry::make('han_hoan')->label('Hạn hoàn theo điều khoản')->state(fn (Order $record) => self::hanHoan($record))->placeholder('Chưa thanh toán'),
            TextEntry::make('con_hoan')->label('Còn hoàn được')->state(fn (Order $record) => KhopTay::tien(HoanTien::conLai($record))),
            TextEntry::make('giao_dich')->label('Giao dịch của đơn')->state(fn (Order $record) => self::bangGiaoDich($record))->html()->columnSpanFull(),
            TextEntry::make('hoan')->label('Các khoản hoàn')->state(fn (Order $record) => self::bangHoan($record))->html()->columnSpanFull(),
            TextEntry::make('goi_mo')->label('Gói mở từ đơn')->state(fn (Order $record) => self::goiMo($record))->placeholder('Chưa có')->columnSpanFull(),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('code')->label('Mã đơn')->searchable(),
                TextColumn::make('nguoi.email')->label('Người mua')->searchable()->placeholder('—'),
                TextColumn::make('goi.name')->label('Gói'),
                TextColumn::make('total')->label('Tổng')->formatStateUsing(fn ($state) => KhopTay::tien((int) $state))->sortable(),
                TextColumn::make('status')->label('Trạng thái')->badge()->formatStateUsing(fn (string $state) => self::TRANG_THAI[$state] ?? $state)
                    ->color(fn (string $state) => self::mauTrangThai($state)),
                TextColumn::make('created_at')->label('Tạo lúc')->formatStateUsing(fn ($state) => NhatKyAiResource::luc($state))->sortable(),
                TextColumn::make('paid_at')->label('Trả lúc')->formatStateUsing(fn ($state) => NhatKyAiResource::luc($state))->placeholder('—'),
            ])
            ->filters([
                SelectFilter::make('status')->label('Trạng thái')->options(self::TRANG_THAI)->multiple(),
                SelectFilter::make('plan_id')->label('Gói')->options(fn () => Plan::query()->where('tier', '>=', 2)->orderBy('sort')->pluck('name', 'id')->all()),
            ])
            ->defaultSort('id', 'desc')
            ->recordActions([ViewAction::make()]);
    }

    public static function getPages(): array
    {
        return [
            'index' => ListDonHangs::route('/'),
            'view' => ViewDonHang::route('/{record}'),
        ];
    }

    /** Cổng mở bán: hạn được yêu cầu hoàn tiền (config thanh-toan.hoan_ngay ngày từ lúc thanh toán). */
    public static function hanHoan(Order $d): ?string
    {
        if ($d->paid_at === null) {
            return null;
        }

        $han = $d->paid_at + (int) config('thanh-toan.hoan_ngay') * 86400;

        return $han > now()->getTimestamp() ? 'Tới '.NhatKyAiResource::luc($han) : 'Đã qua ('.NhatKyAiResource::luc($han).')';
    }

    private static function lech(Order $d): ?string
    {
        $m = $d->meta ?? [];

        return match (true) {
            isset($m['overpaid']) => 'Trả thừa '.KhopTay::tien((int) $m['overpaid']),
            isset($m['underpaid']) => 'Trả thiếu '.KhopTay::tien((int) $m['underpaid']),
            default => null,
        };
    }

    private static function bangGiaoDich(Order $d): HtmlString
    {
        $dong = DB::table('payments')->where('order_id', $d->id)->orderBy('id')->get();

        if ($dong->isEmpty()) {
            return new HtmlString('<p>Chưa có.</p>');
        }

        $html = '';

        foreach ($dong as $p) {
            $html .= '<p>'.e(NhatKyAiResource::luc($p->paid_at)).' · '.e(KhopTay::tien((int) $p->amount)).' · '.e((string) $p->gateway).' · '.e((string) $p->gateway_txn_id)
                .' · '.e((string) $p->status).($p->matched_by !== null ? ' · khớp tay' : '').'</p>';
        }

        return new HtmlString($html);
    }

    private static function bangHoan(Order $d): HtmlString
    {
        $dong = DB::table('refunds')->where('order_id', $d->id)->orderBy('id')->get();

        if ($dong->isEmpty()) {
            return new HtmlString('<p>Chưa có.</p>');
        }

        $html = '';

        foreach ($dong as $r) {
            $html .= '<p>'.e(NhatKyAiResource::luc($r->processed_at)).' · '.e(KhopTay::tien((int) $r->amount)).' · '.e((string) $r->reason).'</p>';
        }

        return new HtmlString($html);
    }

    private static function goiMo(Order $d): ?string
    {
        $s = DB::table('subscriptions')->where('order_id', $d->id)->first();

        if ($s === null) {
            return null;
        }

        return 'Trạng thái '.$s->status.', '.($s->ends_at === null ? 'trọn đời' : 'tới '.NhatKyAiResource::luc($s->ends_at));
    }
}
