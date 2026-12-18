<?php

namespace App\Filament\Resources\DeLuyens;

use App\Filament\QuyenNoiDung;
use App\Filament\Resources\DeLuyens\Pages\CreateDeLuyen;
use App\Filament\Resources\DeLuyens\Pages\EditDeLuyen;
use App\Filament\Resources\DeLuyens\Pages\ListDeLuyens;
use App\Filament\Resources\DeLuyens\RelationManagers\PhanRelationManager;
use App\Models\ExamSet;
use App\Support\De\DeLuyen;
use App\Support\NoiDung;
use BackedEnum;
use Closure;
use Filament\Actions\BulkActionGroup;
use Filament\Actions\EditAction;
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
use Illuminate\Support\Facades\DB;
use UnitEnum;

/**
 * Đề luyện (G5 tuần 8): tên, cấp, thời gian làm, mức đạt, giới thiệu; các phần soạn ở bảng con. Xuất bản cần ít nhất một phần
 * mà nội dung còn xem được. Trang quản trị không xem được lượt làm của người học, chỉ thấy số lượt.
 */
class DeLuyenResource extends Resource
{
    protected static ?string $model = ExamSet::class;

    protected static ?string $slug = 'de-luyen';

    protected static ?string $modelLabel = 'đề luyện';

    protected static ?string $pluralModelLabel = 'Đề luyện';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedClipboardDocumentCheck;

    protected static string|UnitEnum|null $navigationGroup = 'Nội dung';

    protected static ?int $navigationSort = 8;

    protected static ?string $recordTitleAttribute = 'title';

    public static function canAccess(): bool
    {
        return QuyenNoiDung::sua();
    }

    public static function form(Schema $schema): Schema
    {
        return $schema->columns(1)->components([
            Section::make('Đề')->columns(3)->schema([
                TextInput::make('title')->label('Tiêu đề')->required()->maxLength(DeLuyen::TEN_TOI_DA)->columnSpan(2),
                Select::make('level')->label('Cấp')->options(NoiDung::CAP)->placeholder('Chưa xếp cấp'),
                TextInput::make('minutes')->label('Thời gian làm (phút)')->integer()->required()->default(60)
                    ->minValue(DeLuyen::PHUT_MIN)->maxValue(DeLuyen::PHUT_MAX),
                TextInput::make('pass_percent')->label('Mức đạt (%)')->integer()->required()->default(60)->minValue(1)->maxValue(100)
                    ->helperText(fn (?ExamSet $record): ?string => $record?->scoring !== null ? 'Đề nhập theo chứng chỉ dùng thang điểm riêng, mức này không dùng để kết luận.' : null),
                // Đức–Anh đợt 8: đề nhập theo chứng chỉ có mã và tên chứng chỉ, chỉ xem
                TextInput::make('code')->label('Mã nhập')->disabled()->dehydrated(false)->visible(fn (?ExamSet $record): bool => $record?->code !== null),
                TextInput::make('certificate')->label('Chứng chỉ')->disabled()->dehydrated(false)->visible(fn (?ExamSet $record): bool => $record?->certificate !== null),
                QuyenNoiDung::oGoi(),
                QuyenNoiDung::oTrangThai()->default('draft')
                    ->rules([fn (?ExamSet $record): Closure => function (string $attribute, mixed $value, Closure $fail) use ($record): void {
                        if ($value === 'published' && ($loi = DeLuyen::loiXuatBan($record?->id)) !== null) {
                            $fail($loi);
                        }
                    }]),
                TextInput::make('sort')->label('Thứ tự')->integer()->default(0)->required()->minValue(-100000)->maxValue(100000),
            ]),
            Section::make('Giới thiệu')->schema([
                Textarea::make('intro')->label('Giới thiệu (tiếng Việt)')->rows(3)->maxLength(DeLuyen::GIOI_THIEU_TOI_DA),
            ]),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('title')->label('Đề')->searchable()->sortable(),
                TextColumn::make('level')->label('Cấp')->formatStateUsing(fn (?int $state) => $state !== null ? (NoiDung::CAP[$state] ?? (string) $state) : null)->placeholder('—'),
                TextColumn::make('certificate')->label('Chứng chỉ')->placeholder('—')->toggleable(),
                TextColumn::make('so_phan')->label('Số phần')->state(fn (ExamSet $record): int => DB::table('exam_parts')->where('set_id', $record->id)->count()),
                TextColumn::make('minutes')->label('Phút'),
                TextColumn::make('so_luot')->label('Số lượt làm')->state(fn (ExamSet $record): int => DB::table('exam_attempts')->where('set_id', $record->id)->count()),
                TextColumn::make('status')->label('Trạng thái')->badge()
                    ->formatStateUsing(fn (string $state) => QuyenNoiDung::TRANG_THAI[$state] ?? $state)
                    ->color(fn (string $state) => QuyenNoiDung::mauTrangThai($state)),
                QuyenNoiDung::cotGoi(),
            ])
            ->filters([
                QuyenNoiDung::locGoi(),
                SelectFilter::make('level')->label('Cấp')->options(NoiDung::CAP),
                SelectFilter::make('status')->label('Trạng thái')->options(QuyenNoiDung::TRANG_THAI),
            ])
            ->defaultSort('sort')
            ->toolbarActions([BulkActionGroup::make([QuyenNoiDung::datGoiHangLoat('exam_sets')])])
            ->recordActions([EditAction::make()]);
    }

    public static function getRelations(): array
    {
        return [PhanRelationManager::class];
    }

    public static function getPages(): array
    {
        return [
            'index' => ListDeLuyens::route('/'),
            'create' => CreateDeLuyen::route('/create'),
            'edit' => EditDeLuyen::route('/{record}/edit'),
        ];
    }
}
