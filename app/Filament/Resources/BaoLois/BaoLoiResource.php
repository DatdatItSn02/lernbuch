<?php

namespace App\Filament\Resources\BaoLois;

use App\Filament\Resources\BaoLois\Pages\ListBaoLois;
use App\Filament\Resources\BaoLois\Pages\ViewBaoLoi;
use App\Filament\Resources\NhatKyAis\NhatKyAiResource;
use App\Models\ContentReport;
use App\Support\HoTro\BaoLoi;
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
use UnitEnum;

/** Hàng chờ báo lỗi nội dung (cần reports.handle): nhận, đánh dấu đã sửa, từ chối, mở lại. Không tạo, không xoá. */
class BaoLoiResource extends Resource
{
    protected static ?string $model = ContentReport::class;

    protected static ?string $slug = 'bao-loi';

    protected static ?string $modelLabel = 'báo lỗi';

    protected static ?string $pluralModelLabel = 'Báo lỗi nội dung';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedFlag;

    protected static string|UnitEnum|null $navigationGroup = 'Nội dung';

    protected static ?int $navigationSort = 40;

    public static function canAccess(): bool
    {
        return auth()->user()?->can('reports.handle') ?? false;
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

    public static function tenMuc(ContentReport $r): string
    {
        return BaoLoi::tenMuc($r->target_type, $r->target_id) ?? '(không còn)';
    }

    public static function infolist(Schema $schema): Schema
    {
        return $schema->columns(3)->components([
            TextEntry::make('created_at')->label('Lúc gửi (giờ Việt Nam)')->formatStateUsing(fn ($state) => NhatKyAiResource::luc($state)),
            TextEntry::make('user.email')->label('Người gửi')->placeholder('Không'),
            TextEntry::make('status')->label('Trạng thái')->formatStateUsing(fn (string $state) => BaoLoi::TRANG_THAI[$state] ?? $state),
            TextEntry::make('target_type')->label('Loại mục')->formatStateUsing(fn (string $state) => BaoLoi::LOAI[$state] ?? $state),
            TextEntry::make('muc')->label('Mục bị báo')->state(fn (ContentReport $record) => self::tenMuc($record)),
            TextEntry::make('reason')->label('Lý do')->formatStateUsing(fn (string $state) => BaoLoi::LY_DO[$state] ?? $state),
            TextEntry::make('message')->label('Mô tả của người học')->placeholder('Không')->columnSpanFull(),
            TextEntry::make('nguoiNhan.email')->label('Người nhận')->placeholder('Không'),
            TextEntry::make('handled_at')->label('Xử lý lúc')->formatStateUsing(fn ($state) => NhatKyAiResource::luc($state))->placeholder('Không'),
            TextEntry::make('resolution')->label('Ghi chú xử lý')->placeholder('Không'),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->modifyQueryUsing(fn (Builder $query) => $query->with(['user:id,email', 'nguoiNhan:id,email']))
            ->columns([
                TextColumn::make('created_at')->label('Lúc gửi')->formatStateUsing(fn ($state) => NhatKyAiResource::luc($state))->sortable(),
                TextColumn::make('target_type')->label('Loại mục')->formatStateUsing(fn (string $state) => BaoLoi::LOAI[$state] ?? $state),
                TextColumn::make('muc')->label('Mục')->state(fn (ContentReport $record) => self::tenMuc($record)),
                TextColumn::make('reason')->label('Lý do')->formatStateUsing(fn (string $state) => BaoLoi::LY_DO[$state] ?? $state),
                TextColumn::make('user.email')->label('Người gửi')->placeholder('Không'),
                TextColumn::make('status')->label('Trạng thái')->formatStateUsing(fn (string $state) => BaoLoi::TRANG_THAI[$state] ?? $state),
                TextColumn::make('nguoiNhan.email')->label('Người nhận')->placeholder('Không'),
            ])
            ->filters([
                SelectFilter::make('status')->label('Trạng thái')->options(BaoLoi::TRANG_THAI)->multiple()->default(['open', 'accepted']),
                SelectFilter::make('target_type')->label('Loại mục')->options(BaoLoi::LOAI),
                SelectFilter::make('reason')->label('Lý do')->options(BaoLoi::LY_DO),
            ])
            ->defaultSort('id', 'desc')
            ->recordActions([ViewAction::make()]);
    }

    public static function getPages(): array
    {
        return [
            'index' => ListBaoLois::route('/'),
            'view' => ViewBaoLoi::route('/{record}'),
        ];
    }
}
