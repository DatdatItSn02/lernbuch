<?php

namespace App\Filament\Resources\Gois;

use App\Filament\QuyenNoiDung;
use App\Filament\Resources\Gois\Pages\EditGoi;
use App\Filament\Resources\Gois\Pages\ListGois;
use App\Models\Plan;
use App\Models\Subscription;
use App\Support\Goi\SuaGoi;
use App\Support\QuyenLoi;
use BackedEnum;
use Closure;
use Filament\Actions\EditAction;
use Filament\Forms\Components\CheckboxList;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Infolists\Components\TextEntry;
use Filament\Resources\Resource;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\IconColumn;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;
use Illuminate\Support\Facades\DB;
use UnitEnum;

/**
 * Gói và quyền lợi (G4 tuần 1): sửa tên, mô tả, giá, giá gạch, ngày dùng thử, đang bán, hiện công khai; sửa 13 quyền lợi.
 * Không tạo, không xoá gói; mã, bậc, chu kỳ không đổi. Quyền plans.manage.
 */
class GoiResource extends Resource
{
    protected static ?string $model = Plan::class;

    protected static ?string $slug = 'goi';

    protected static ?string $modelLabel = 'gói';

    protected static ?string $pluralModelLabel = 'Gói và quyền lợi';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedCreditCard;

    protected static string|UnitEnum|null $navigationGroup = 'Hệ thống';

    protected static ?int $navigationSort = 20;

    protected static ?string $recordTitleAttribute = 'name';

    public const CHU_KY = ['none' => 'Không thời hạn', 'day' => 'ngày', 'month' => 'tháng', 'year' => 'năm', 'lifetime' => 'Trọn đời'];

    public const CHE_DO = ['flashcard' => 'Flashcard', 'quiz' => 'Quiz', 'listening' => 'Listening', 'typing' => 'Typing', 'match' => 'Ghép cặp',
        'mixed' => 'Hỗn hợp', 'sentence' => 'Đặt câu'];

    public static function canAccess(): bool
    {
        return auth()->user()?->can('plans.manage') ?? false;
    }

    public static function canCreate(): bool
    {
        return false;
    }

    public static function canDelete($record): bool
    {
        return false;
    }

    public static function form(Schema $schema): Schema
    {
        $laFree = fn (?Plan $record): bool => $record?->code === Plan::FREE;

        return $schema->columns(1)->components([
            Section::make('Gói')->columns(3)->schema([
                TextEntry::make('canh_bao')->hiddenLabel()->columnSpanFull()->visible(fn () => QuyenLoi::moTam())
                    ->state(fn () => 'Đang mở đủ chức năng: mọi người dùng quyền lợi của gói '.self::tenGoiMo().'. Số ở đây chỉ có hiệu lực với ai khi họ có gói này.'),
                TextInput::make('name')->label('Tên')->required()->maxLength(120)->columnSpan(2),
                TextEntry::make('code')->label('Mã'),
                Textarea::make('description')->label('Mô tả')->rows(2)->maxLength(500)->columnSpanFull(),
                TextInput::make('price')->label('Giá (đồng)')->integer()->required()->minValue(0)->maxValue(100000000)
                    ->disabled($laFree)->dehydrated(fn (?Plan $record) => ! $laFree($record)),
                TextInput::make('compare_at_price')->label('Giá gạch (đồng)')->integer()->minValue(0)->maxValue(100000000)
                    ->disabled($laFree)->dehydrated(fn (?Plan $record) => ! $laFree($record))
                    ->rules([fn (Get $get): Closure => function (string $attribute, mixed $value, Closure $fail) use ($get): void {
                        if ($value !== null && $value !== '' && (int) $value <= (int) $get('price')) {
                            $fail('Giá gạch phải lớn hơn giá.');
                        }
                    }]),
                TextInput::make('trial_days')->label('Ngày dùng thử')->integer()->required()->minValue(0)->maxValue(30),
                Toggle::make('is_active')->label('Đang bán')->disabled($laFree)->dehydrated(fn (?Plan $record) => ! $laFree($record)),
                Toggle::make('is_public')->label('Hiện trên bảng giá'),
            ]),
            Section::make('Quyền lợi')->columns(2)->schema(self::oQuyenLoi()),
        ]);
    }

    /** @return list<mixed> */
    private static function oQuyenLoi(): array
    {
        $ten = DB::table('entitlements')->pluck('name', 'code');
        $ds = [];

        foreach (SuaGoi::cacMa() as $ma => $kieu) {
            $o = SuaGoi::TIEN_TO.$ma;
            $nhan = (string) ($ten[$ma] ?? $ma);
            $ds[] = match (true) {
                $ma === 'levels' => CheckboxList::make($o)->label($nhan)->options(array_combine(array_map('strval', array_keys(QuyenNoiDung::CAP)), QuyenNoiDung::CAP))->columns(6),
                $ma === 'modes' => CheckboxList::make($o)->label($nhan)->options(self::CHE_DO)->columns(4)->required(),
                $kieu === 'bool' => Toggle::make($o)->label($nhan),
                default => TextInput::make($o)->label($nhan)->integer()->required()->minValue(-1)->maxValue(SuaGoi::SO_TOI_DA)->helperText('-1 = không giới hạn'),
            };
        }

        return $ds;
    }

    public static function tenGoiMo(): string
    {
        $id = QuyenLoi::goiMoTam();

        return $id !== null ? (string) Plan::query()->whereKey($id)->value('name') : '';
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('name')->label('Gói'),
                TextColumn::make('code')->label('Mã'),
                TextColumn::make('tier')->label('Bậc')->formatStateUsing(fn (int $state) => $state >= 2 ? 'Premium' : 'Free'),
                TextColumn::make('price')->label('Giá')->formatStateUsing(fn (int $state) => number_format($state, 0, ',', '.').' đ'),
                TextColumn::make('chu_ky')->label('Chu kỳ')->state(fn (Plan $record): string => match ($record->period_unit) {
                    'none', 'lifetime' => self::CHU_KY[$record->period_unit],
                    default => $record->period_count.' '.(self::CHU_KY[$record->period_unit] ?? $record->period_unit),
                }),
                IconColumn::make('is_active')->label('Đang bán')->boolean(),
                TextColumn::make('so_nguoi')->label('Đang dùng')->state(fn (Plan $record): string => $record->code === Plan::FREE
                    ? 'mọi người chưa có gói'
                    : (string) self::soNguoiDung($record->id)),
            ])
            ->defaultSort('sort')
            ->paginated(false)
            ->recordActions([EditAction::make()]);
    }

    /** Số người có gói này đang chạy. */
    public static function soNguoiDung(int $goiId): int
    {
        $bay = now()->getTimestamp();

        return Subscription::query()->where('plan_id', $goiId)->whereIn('status', Subscription::DANG_CHAY)->where('starts_at', '<=', $bay)
            ->where(fn ($q) => $q->whereNull('ends_at')->orWhere('ends_at', '>', $bay))->distinct()->count('user_id');
    }

    public static function getPages(): array
    {
        return [
            'index' => ListGois::route('/'),
            'edit' => EditGoi::route('/{record}/edit'),
        ];
    }
}
