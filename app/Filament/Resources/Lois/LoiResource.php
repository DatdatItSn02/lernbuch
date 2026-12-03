<?php

namespace App\Filament\Resources\Lois;

use App\Filament\Resources\Lois\Pages\ListLois;
use App\Filament\Resources\Lois\Pages\ViewLoi;
use App\Models\ErrorEvent;
use App\Support\NhatKy;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Actions\BulkAction;
use Filament\Actions\BulkActionGroup;
use Filament\Actions\ViewAction;
use Filament\Infolists\Components\KeyValueEntry;
use Filament\Infolists\Components\TextEntry;
use Filament\Notifications\Notification;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Filters\SelectFilter;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection;
use UnitEnum;

/**
 * Sổ lỗi (G3 tuần 9, thay Sentry): mỗi loại lỗi một dòng, đếm số lần. Chỉ xem; đánh dấu đã xử lý hoặc mở lại.
 * Lỗi đã xử lý mà gặp lại thì tự mở lại (SoLoi).
 */
class LoiResource extends Resource
{
    protected static ?string $model = ErrorEvent::class;

    protected static ?string $slug = 'so-loi';

    protected static ?string $modelLabel = 'lỗi';

    protected static ?string $pluralModelLabel = 'Sổ lỗi';

    protected static ?string $navigationLabel = 'Sổ lỗi';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedBugAnt;

    protected static string|UnitEnum|null $navigationGroup = 'Hệ thống';

    protected static ?int $navigationSort = 51;

    public const NGUON = ['server' => 'Máy chủ', 'command' => 'Lệnh', 'client' => 'App'];

    public const TRANG_THAI = ['mo' => 'Chưa xử lý', 'xong' => 'Đã xử lý'];

    public static function canAccess(): bool
    {
        return auth()->user()?->can('settings.manage') ?? false;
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

    public static function getNavigationBadge(): ?string
    {
        $so = ErrorEvent::query()->whereNull('resolved_at')->count();

        return $so > 0 ? (string) $so : null;
    }

    public static function getNavigationBadgeColor(): ?string
    {
        return 'danger';
    }

    public static function xuLy(ErrorEvent $loi): void
    {
        if ($loi->resolved_at !== null) {
            return;
        }

        $loi->update(['resolved_at' => now()->getTimestamp(), 'resolved_by' => auth()->id()]);
        NhatKy::ghi('loi.xu_ly', $loi, [], ['message' => $loi->message]);
    }

    public static function moLai(ErrorEvent $loi): void
    {
        $loi->update(['resolved_at' => null, 'resolved_by' => null]);
        NhatKy::ghi('loi.mo_lai', $loi, [], ['message' => $loi->message]);
    }

    public static function nutXuLy(): Action
    {
        return Action::make('xu-ly')->label('Đã xử lý')->icon(Heroicon::OutlinedCheck)
            ->visible(fn (ErrorEvent $record) => $record->resolved_at === null)
            ->action(function (ErrorEvent $record): void {
                self::xuLy($record);
                Notification::make()->title('Đã đánh dấu đã xử lý')->success()->send();
            });
    }

    public static function nutMoLai(): Action
    {
        return Action::make('mo-lai')->label('Mở lại')->icon(Heroicon::OutlinedArrowUturnLeft)->color('gray')
            ->visible(fn (ErrorEvent $record) => $record->resolved_at !== null)
            ->action(function (ErrorEvent $record): void {
                self::moLai($record);
                Notification::make()->title('Đã mở lại')->success()->send();
            });
    }

    public static function infolist(Schema $schema): Schema
    {
        return $schema->columns(2)->components([
            TextEntry::make('source')->label('Nguồn')->formatStateUsing(fn (string $state) => self::NGUON[$state] ?? $state),
            TextEntry::make('class')->label('Loại')->placeholder('Không'),
            TextEntry::make('message')->label('Thông điệp')->columnSpanFull(),
            TextEntry::make('location')->label('Vị trí')->placeholder('Không'),
            TextEntry::make('count')->label('Số lần')->numeric(),
            TextEntry::make('first_seen_at')->label('Lần đầu')->dateTime('d/m/Y H:i:s'),
            TextEntry::make('last_seen_at')->label('Lần cuối')->dateTime('d/m/Y H:i:s'),
            TextEntry::make('build')->label('Bản build')->placeholder('Không'),
            TextEntry::make('resolved_at')->label('Đã xử lý lúc')->dateTime('d/m/Y H:i')->placeholder('Chưa xử lý'),
            KeyValueEntry::make('context')->label('Bối cảnh')->columnSpanFull()
                ->state(fn (ErrorEvent $record) => array_map(fn ($v) => is_scalar($v) ? (string) $v : (string) json_encode($v), array_filter($record->context ?? [], fn ($v) => $v !== null))),
            TextEntry::make('stack')->label('Ngăn xếp lời gọi')->columnSpanFull()->placeholder('Không có')
                ->extraAttributes(['class' => 'font-mono whitespace-pre-wrap text-sm']),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('source')->label('Nguồn')->badge()->formatStateUsing(fn (string $state) => self::NGUON[$state] ?? $state),
                TextColumn::make('message')->label('Thông điệp')->limit(80)->wrap()->searchable(),
                TextColumn::make('location')->label('Vị trí')->limit(50)->placeholder('Không'),
                TextColumn::make('count')->label('Số lần')->numeric()->sortable(),
                TextColumn::make('last_seen_at')->label('Lần cuối')->dateTime('d/m/Y H:i')->sortable(),
                TextColumn::make('build')->label('Bản build')->placeholder('Không'),
            ])
            ->defaultSort('last_seen_at', 'desc')
            ->filters([
                SelectFilter::make('trang_thai')->label('Trạng thái')->options(self::TRANG_THAI)->default('mo')
                    ->query(fn (Builder $query, array $data) => match ($data['value'] ?? null) {
                        'mo' => $query->whereNull('resolved_at'),
                        'xong' => $query->whereNotNull('resolved_at'),
                        default => $query,
                    }),
                SelectFilter::make('source')->label('Nguồn')->options(self::NGUON),
            ])
            ->emptyStateHeading('Không có lỗi nào')
            ->recordActions([ViewAction::make(), self::nutXuLy(), self::nutMoLai()])
            ->toolbarActions([BulkActionGroup::make([
                BulkAction::make('xu-ly-nhieu')->label('Đã xử lý các dòng đã chọn')->icon(Heroicon::OutlinedCheck)
                    ->action(function (Collection $records): void {
                        $records->each(fn (ErrorEvent $l) => self::xuLy($l));
                        Notification::make()->title('Đã đánh dấu '.$records->count().' dòng')->success()->send();
                    })
                    ->deselectRecordsAfterCompletion(),
            ])]);
    }

    public static function getPages(): array
    {
        return [
            'index' => ListLois::route('/'),
            'view' => ViewLoi::route('/{record}'),
        ];
    }
}
