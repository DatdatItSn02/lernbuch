<?php

namespace App\Filament\Resources\MaGiamGias;

use App\Filament\Resources\MaGiamGias\Pages\CreateMaGiamGia;
use App\Filament\Resources\MaGiamGias\Pages\EditMaGiamGia;
use App\Filament\Resources\MaGiamGias\Pages\ListMaGiamGias;
use App\Models\Coupon;
use App\Models\Plan;
use App\Support\ThanhToan\KhopTay;
use App\Support\ThanhToan\MaGiamGia;
use BackedEnum;
use Closure;
use Filament\Actions\DeleteAction;
use Filament\Actions\EditAction;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Resources\Resource;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\IconColumn;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use UnitEnum;

/** Mã giảm giá (G4 tuần 4, cần plans.manage): tạo, sửa, xoá mềm. Lượt dùng đếm khi đơn đã trả. */
class MaGiamGiaResource extends Resource
{
    protected static ?string $model = Coupon::class;

    protected static ?string $slug = 'ma-giam-gia';

    protected static ?string $modelLabel = 'mã giảm giá';

    protected static ?string $pluralModelLabel = 'Mã giảm giá';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedTicket;

    protected static string|UnitEnum|null $navigationGroup = 'Bán hàng';

    protected static ?int $navigationSort = 3;

    private const MAU_NGAY = '/^\d{4}-\d{2}-\d{2}$/';

    public static function canAccess(): bool
    {
        return auth()->user()?->can('plans.manage') ?? false;
    }

    public static function canDelete(Model $record): bool
    {
        return static::canAccess();
    }

    public static function getEloquentQuery(): Builder
    {
        return parent::getEloquentQuery()->whereIn('kind', array_keys(Coupon::KIEU));
    }

    public static function form(Schema $schema): Schema
    {
        $ngay = fn (string $ten, string $nhan, bool $cuoi) => TextInput::make($ten)->label($nhan)->placeholder('YYYY-MM-DD')->regex(self::MAU_NGAY)
            ->rules([fn () => function (string $attribute, mixed $value, Closure $fail): void {
                if (is_string($value) && $value !== '' && MaGiamGia::ngayVao($value, false) === null) {
                    $fail('Ngày không có thật.');
                }
            }])
            ->formatStateUsing(fn ($state) => MaGiamGia::ngayRa($state))
            ->dehydrateStateUsing(fn ($state) => MaGiamGia::ngayVao($state, $cuoi));

        return $schema->columns(2)->components([
            TextInput::make('code')->label('Mã')->required()->maxLength(40)
                ->helperText('Chữ hoa và số, 3 đến 40 ký tự; tự viết hoa.')
                ->dehydrateStateUsing(fn ($state) => MaGiamGia::chuan((string) $state))
                ->rules([fn (?Coupon $record) => function (string $attribute, mixed $value, Closure $fail) use ($record): void {
                    $ma = MaGiamGia::chuan((string) $value);

                    if (preg_match(MaGiamGia::MAU, $ma) !== 1) {
                        $fail('Mã chỉ gồm chữ không dấu và số, 3 đến 40 ký tự.');
                    } elseif (Coupon::withTrashed()->where('code', $ma)->when($record !== null, fn ($q) => $q->whereKeyNot($record->id))->exists()) {
                        $fail('Mã này đã có.');
                    }
                }]),
            Select::make('kind')->label('Kiểu')->options(Coupon::KIEU)->required()->native()->live(),
            TextInput::make('value')->label('Giá trị')->required()->integer()
                ->helperText(fn (Get $get) => $get('kind') === 'fixed' ? 'Số đồng giảm, từ 1.000.' : 'Phần trăm giảm, 1 đến '.MaGiamGia::PHAN_TRAM_TOI_DA.'.')
                ->rules([fn (Get $get) => function (string $attribute, mixed $value, Closure $fail) use ($get): void {
                    $v = (int) $value;

                    if ($get('kind') === 'fixed' ? $v < 1000 : ($v < 1 || $v > MaGiamGia::PHAN_TRAM_TOI_DA)) {
                        $fail($get('kind') === 'fixed' ? 'Số tiền từ 1.000 đ.' : 'Phần trăm từ 1 đến '.MaGiamGia::PHAN_TRAM_TOI_DA.'.');
                    }
                }]),
            Select::make('plan_ids')->label('Gói áp dụng (trống là mọi gói)')->multiple()
                ->options(fn () => Plan::query()->where('tier', '>=', 2)->orderBy('sort')->pluck('name', 'id')->all())
                ->dehydrateStateUsing(fn ($state) => is_array($state) && $state !== [] ? array_values(array_map('intval', $state)) : null),
            TextInput::make('max_redemptions')->label('Tổng lượt tối đa (trống là không giới hạn)')->integer()->minValue(0),
            TextInput::make('per_user_limit')->label('Lượt mỗi người')->required()->integer()->minValue(1)->default(1),
            $ngay('starts_at', 'Ngày bắt đầu (giờ Việt Nam, trống là ngay)', false),
            $ngay('ends_at', 'Ngày kết thúc (giờ Việt Nam, trống là không hạn)', true),
            Toggle::make('is_active')->label('Đang dùng')->default(true),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('code')->label('Mã')->searchable(),
                TextColumn::make('kind')->label('Kiểu')->formatStateUsing(fn (string $state) => Coupon::KIEU[$state] ?? $state),
                TextColumn::make('value')->label('Giá trị')->state(fn (Coupon $record) => $record->kind === 'percent' ? $record->value.'%' : KhopTay::tien($record->value)),
                TextColumn::make('redeemed_count')->label('Đã dùng')->numeric(),
                TextColumn::make('max_redemptions')->label('Tối đa')->placeholder('Không giới hạn'),
                TextColumn::make('ends_at')->label('Hết hạn')->formatStateUsing(fn ($state) => MaGiamGia::ngayRa($state))->placeholder('Không'),
                IconColumn::make('is_active')->label('Đang dùng')->boolean(),
            ])
            ->defaultSort('id', 'desc')
            ->recordActions([EditAction::make(), DeleteAction::make()]);
    }

    public static function getPages(): array
    {
        return [
            'index' => ListMaGiamGias::route('/'),
            'create' => CreateMaGiamGia::route('/create'),
            'edit' => EditMaGiamGia::route('/{record}/edit'),
        ];
    }
}
