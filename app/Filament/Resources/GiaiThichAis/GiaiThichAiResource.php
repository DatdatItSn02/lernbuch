<?php

namespace App\Filament\Resources\GiaiThichAis;

use App\Filament\QuyenNoiDung;
use App\Filament\Resources\GiaiThichAis\Pages\EditGiaiThichAi;
use App\Filament\Resources\GiaiThichAis\Pages\ListGiaiThichAis;
use App\Models\CardAiExplanation;
use App\Support\NoiDung;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Actions\BulkAction;
use Filament\Actions\BulkActionGroup;
use Filament\Actions\DeleteAction;
use Filament\Actions\EditAction;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Infolists\Components\TextEntry;
use Filament\Notifications\Notification;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Filters\SelectFilter;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use UnitEnum;

/**
 * Lời giải thích từ do AI viết, đã lưu cho mọi người (người dùng 26/12/2026, docs/viec-giai-thich-chung.md). Đọc, sửa, duyệt: bản đã
 * duyệt hiện cho người học không kèm lời nhắc "AI có thể sai". Xoá là xoá thật: người bấm lần sau, AI viết bản mới.
 */
class GiaiThichAiResource extends Resource
{
    public const TRANG_THAI = ['chua' => 'Chưa duyệt', 'da' => 'Đã duyệt'];

    public const TIENG = ['vi' => 'Tiếng Việt', 'en' => 'Tiếng Anh'];

    public const LOI_XOA = 'Người học bấm "Giải thích từ này" lần sau thì AI viết một bản mới (tốn một lượt AI của người đó).';

    protected static ?string $model = CardAiExplanation::class;

    protected static ?string $slug = 'giai-thich-ai';

    protected static ?string $modelLabel = 'lời giải thích AI';

    protected static ?string $pluralModelLabel = 'Lời giải thích AI';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedSparkles;

    protected static string|UnitEnum|null $navigationGroup = 'Nội dung';

    protected static ?int $navigationSort = 8;

    public static function canAccess(): bool
    {
        return QuyenNoiDung::sua();
    }

    /** Không tạo tay: AI viết khi có người bấm. */
    public static function canCreate(): bool
    {
        return false;
    }

    public static function form(Schema $schema): Schema
    {
        return $schema->columns(1)->components([
            TextEntry::make('tu')->label('Từ')->state(fn (?CardAiExplanation $record) => $record === null ? null : self::tu($record).' · '.(self::TIENG[$record->lang] ?? $record->lang)),
            Textarea::make('meaning')->label('Nghĩa')->rows(3)->required()->maxLength(600)
                ->helperText('Lưu mà đổi chữ thì lời giải thích tính là đã duyệt.'),
            Textarea::make('usage')->label('Cách dùng')->rows(4)->maxLength(800),
            Repeater::make('examples')->label('Ví dụ')
                ->schema([
                    TextInput::make('de')->label('Câu tiếng Đức')->required()->maxLength(200),
                    TextInput::make('vi')->label('Dịch')->required()->maxLength(300),
                ])
                ->columns(2)->maxItems(5)->defaultItems(0)->reorderable()->addActionLabel('Thêm câu ví dụ'),
            Repeater::make('common_mistakes')->label('Lỗi hay gặp')
                ->simple(TextInput::make('chu')->required()->maxLength(300))
                ->maxItems(5)->defaultItems(0)->reorderable()->addActionLabel('Thêm lỗi hay gặp'),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->modifyQueryUsing(fn (Builder $query) => $query->with('the'))
            ->columns([
                TextColumn::make('tu')->label('Từ')->state(fn (CardAiExplanation $record) => self::tu($record))
                    ->searchable(query: fn (Builder $query, string $search) => $query->whereHas('the', fn (Builder $q) => $q->where('front', 'like', '%'.NoiDung::choLike($search).'%'))),
                TextColumn::make('lang')->label('Tiếng')->formatStateUsing(fn (string $state) => self::TIENG[$state] ?? $state),
                TextColumn::make('nghia')->label('Lời giải thích')->state(fn (CardAiExplanation $record) => trim($record->content['meaning'].' '.$record->content['usage']))->limit(120)->wrap(),
                TextColumn::make('reviewed_at')->label('Trạng thái')->badge()
                    ->state(fn (CardAiExplanation $record) => $record->reviewed_at === null ? 'chua' : 'da')
                    ->formatStateUsing(fn (string $state) => self::TRANG_THAI[$state])
                    ->color(fn (string $state) => $state === 'da' ? 'success' : 'warning'),
                TextColumn::make('model')->label('Model')->placeholder('—')->toggleable(isToggledHiddenByDefault: true),
                TextColumn::make('created_at')->label('AI viết lúc')->dateTime('d/m/Y H:i')->sortable(),
            ])
            ->filters([
                SelectFilter::make('trang_thai')->label('Trạng thái')->options(self::TRANG_THAI)
                    ->query(fn (Builder $query, array $data) => match ($data['value'] ?? null) {
                        'chua' => $query->whereNull('reviewed_at'),
                        'da' => $query->whereNotNull('reviewed_at'),
                        default => $query,
                    }),
                SelectFilter::make('lang')->label('Tiếng')->options(self::TIENG),
            ])
            ->searchPlaceholder('Tìm từ tiếng Đức')
            ->defaultSort('created_at', 'desc')
            ->recordActions([
                EditAction::make(),
                Action::make('duyet')->label('Duyệt')->icon(Heroicon::OutlinedCheck)
                    ->visible(fn (CardAiExplanation $record) => $record->reviewed_at === null)
                    ->action(function (CardAiExplanation $record): void {
                        self::duyet($record);
                        Notification::make()->title('Đã duyệt')->success()->send();
                    }),
                DeleteAction::make()->modalHeading('Xoá lời giải thích này?')->modalDescription(self::LOI_XOA),
            ])
            ->toolbarActions([BulkActionGroup::make([
                BulkAction::make('duyet-nhieu')->label('Duyệt các dòng đã chọn')->icon(Heroicon::OutlinedCheck)
                    ->requiresConfirmation()
                    ->action(function (Collection $records): void {
                        $records->each(fn (CardAiExplanation $d) => $d->reviewed_at === null ? self::duyet($d) : null);
                        Notification::make()->title('Đã duyệt '.$records->count().' dòng')->success()->send();
                    })
                    ->deselectRecordsAfterCompletion(),
            ])]);
    }

    /** Mặt trước của thẻ; thẻ đã xoá hẳn thì nói rõ. */
    public static function tu(CardAiExplanation $dong): string
    {
        return $dong->the->front ?? '(thẻ đã xoá)';
    }

    /** Đánh dấu đã duyệt (không đổi chữ), có nhật ký. */
    public static function duyet(CardAiExplanation $dong): void
    {
        $dong->update(['reviewed_at' => now()->getTimestamp(), 'reviewed_by' => auth()->id()]);
    }

    public static function getPages(): array
    {
        return [
            'index' => ListGiaiThichAis::route('/'),
            'edit' => EditGiaiThichAi::route('/{record}/edit'),
        ];
    }
}
