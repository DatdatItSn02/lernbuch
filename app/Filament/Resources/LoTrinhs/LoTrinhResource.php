<?php

namespace App\Filament\Resources\LoTrinhs;

use App\Filament\QuyenNoiDung;
use App\Filament\Resources\LoTrinhs\Pages\CreateLoTrinh;
use App\Filament\Resources\LoTrinhs\Pages\EditLoTrinh;
use App\Filament\Resources\LoTrinhs\Pages\ListLoTrinhs;
use App\Filament\Resources\LoTrinhs\RelationManagers\MucRelationManager;
use App\Models\PathModule;
use App\Support\LoTrinh\LoTrinh;
use BackedEnum;
use Closure;
use Filament\Actions\BulkActionGroup;
use Filament\Actions\EditAction;
use Filament\Forms\Components\CheckboxList;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Resources\Resource;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Filters\SelectFilter;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use UnitEnum;

/**
 * Module của lộ trình học (G5 tuần 9): mã, cấp, tên hai tiếng, nhánh; nội dung gắn ở bảng con. Xuất bản nghĩa là đã duyệt,
 * cần ít nhất một nội dung còn xem được. Nút "Nhập khung đề xuất" ở trang danh sách thêm 54 module nháp.
 */
class LoTrinhResource extends Resource
{
    protected static ?string $model = PathModule::class;

    protected static ?string $slug = 'lo-trinh';

    protected static ?string $modelLabel = 'module';

    protected static ?string $pluralModelLabel = 'Lộ trình học';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedMap;

    protected static string|UnitEnum|null $navigationGroup = 'Nội dung';

    protected static ?int $navigationSort = 9;

    protected static ?string $recordTitleAttribute = 'title_en';

    public static function canAccess(): bool
    {
        return QuyenNoiDung::sua();
    }

    public static function form(Schema $schema): Schema
    {
        return $schema->columns(1)->components([
            Section::make('Module')->columns(3)->schema([
                TextInput::make('code')->label('Mã')->required()->maxLength(LoTrinh::MA_TOI_DA)->regex('/^[A-Za-z0-9-]+$/')
                    ->rules([fn (?PathModule $record): Closure => function (string $attribute, mixed $value, Closure $fail) use ($record): void {
                        $trung = PathModule::withTrashed()->where('lang', 'de')->where('code', strtoupper(trim((string) $value)))
                            ->when($record !== null, fn ($q) => $q->where('id', '!=', $record->id))->exists();

                        if ($trung) {
                            $fail('Mã này đã có.');
                        }
                    }]),
                Select::make('level')->label('Cấp')->options(LoTrinh::CAP)->required(),
                TextInput::make('sort')->label('Thứ tự')->integer()->default(0)->required()->minValue(-100000)->maxValue(100000),
                TextInput::make('title_en')->label('Tên tiếng Anh')->required()->maxLength(160)->columnSpan(2),
                TextInput::make('title_vi')->label('Tên tiếng Việt')->maxLength(160)->columnSpan(2),
                CheckboxList::make('tracks')->label('Nhánh')->options(LoTrinh::NHANH)->required()->columns(2)->columnSpan(2),
                QuyenNoiDung::oGoi(),
                QuyenNoiDung::oTrangThai()->default('draft')
                    ->helperText(fn () => QuyenNoiDung::xuatBan() ? 'Xuất bản nghĩa là module đã được duyệt và người học sẽ thấy.' : 'Cần quyền xuất bản nội dung để đổi trạng thái.')
                    ->rules([fn (?PathModule $record): Closure => function (string $attribute, mixed $value, Closure $fail) use ($record): void {
                        if ($value === 'published' && ($loi = LoTrinh::loiXuatBan($record?->id)) !== null) {
                            $fail($loi);
                        }
                    }]),
            ]),
            Section::make('Mô tả')->columns(2)->schema([
                Textarea::make('summary_en')->label('Mô tả tiếng Anh')->rows(3)->maxLength(500),
                Textarea::make('summary_vi')->label('Mô tả tiếng Việt')->rows(3)->maxLength(500),
            ]),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('code')->label('Mã')->searchable()->sortable(),
                TextColumn::make('ten')->label('Tên')->state(fn (PathModule $record): string => $record->title_vi ?? $record->title_en),
                TextColumn::make('level')->label('Cấp')->formatStateUsing(fn (int $state) => LoTrinh::CAP[$state] ?? (string) $state)->sortable(),
                TextColumn::make('nhanh')->label('Nhánh')->state(fn (PathModule $record): string => implode(', ', array_map(fn ($n) => LoTrinh::NHANH[$n] ?? $n, $record->tracks))),
                TextColumn::make('so_muc')->label('Số mục')->state(fn (PathModule $record): int => DB::table('path_items')->where('module_id', $record->id)->count()),
                TextColumn::make('status')->label('Trạng thái')->badge()
                    ->formatStateUsing(fn (string $state) => QuyenNoiDung::TRANG_THAI[$state] ?? $state)
                    ->color(fn (string $state) => QuyenNoiDung::mauTrangThai($state)),
                TextColumn::make('nguoi_duyet')->label('Người duyệt')
                    ->state(fn (PathModule $record): string => $record->reviewed_by !== null ? (string) (DB::table('users')->where('id', $record->reviewed_by)->value('name') ?? '—') : '—'),
                QuyenNoiDung::cotGoi(),
            ])
            ->filters([
                QuyenNoiDung::locGoi(),
                SelectFilter::make('level')->label('Cấp')->options(LoTrinh::CAP),
                SelectFilter::make('status')->label('Trạng thái')->options(QuyenNoiDung::TRANG_THAI),
            ])
            ->defaultSort(fn (Builder $query): Builder => $query->orderBy('level')->orderBy('sort')->orderBy('id'))
            ->toolbarActions([BulkActionGroup::make([QuyenNoiDung::datGoiHangLoat('path_modules')])])
            ->recordActions([EditAction::make()]);
    }

    public static function getRelations(): array
    {
        return [MucRelationManager::class];
    }

    public static function getPages(): array
    {
        return [
            'index' => ListLoTrinhs::route('/'),
            'create' => CreateLoTrinh::route('/create'),
            'edit' => EditLoTrinh::route('/{record}/edit'),
        ];
    }
}
