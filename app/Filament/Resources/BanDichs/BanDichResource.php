<?php

namespace App\Filament\Resources\BanDichs;

use App\Filament\QuyenNoiDung;
use App\Filament\Resources\BanDichs\Pages\CreateBanDich;
use App\Filament\Resources\BanDichs\Pages\EditBanDich;
use App\Filament\Resources\BanDichs\Pages\ListBanDichs;
use App\Models\BanDich;
use App\Support\DichMay\KhoBanDich;
use App\Support\DichMay\NguonDich;
use App\Support\NhapLernweb\GoiBanDich;
use BackedEnum;
use Closure;
use Filament\Actions\Action;
use Filament\Actions\BulkAction;
use Filament\Actions\BulkActionGroup;
use Filament\Actions\DeleteAction;
use Filament\Actions\EditAction;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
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
 * Bản dịch máy (và bản người sửa) của các chuỗi nội dung chỉ có tiếng Việt (G3 tuần 3). Đọc, sửa, duyệt: bản đã duyệt
 * hiện cho người học không kèm nhãn "chưa duyệt". Xoá là xoá thật: chuỗi đó hiện lại tiếng Việt cho tới lần dịch sau.
 */
class BanDichResource extends Resource
{
    public const TRANG_THAI = ['chua' => 'Chưa duyệt', 'da' => 'Đã duyệt'];

    public const NGUON = ['machine' => 'Máy', 'human' => 'Người'];

    /** Tiếng đích → chiều dịch: nội dung Lernbuch cũ viết tiếng Việt, khoá học Đức–Anh viết tiếng Anh (gói ban-dich, docs/viec-moi-tieng.md). */
    public const CHIEU = ['en' => 'Việt sang Anh', 'vi' => 'Anh sang Việt'];

    public const LOAI = [...NguonDich::LOAI, GoiBanDich::LOAI => 'Khoá học Đức–Anh, ghi chú thẻ từ'];

    protected static ?string $model = BanDich::class;

    protected static ?string $slug = 'ban-dich';

    protected static ?string $modelLabel = 'bản dịch';

    protected static ?string $pluralModelLabel = 'Bản dịch';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedLanguage;

    protected static string|UnitEnum|null $navigationGroup = 'Nội dung';

    protected static ?int $navigationSort = 7;

    public static function canAccess(): bool
    {
        return QuyenNoiDung::sua();
    }

    public static function form(Schema $schema): Schema
    {
        return $schema->columns(1)->components([
            Textarea::make('src_text')->label(fn (?BanDich $record) => $record?->lang === 'vi' ? 'Chuỗi gốc (tiếng Anh)' : 'Chuỗi gốc (tiếng Việt)')->rows(4)->required()->maxLength(5000)
                ->disabledOn('edit')
                ->rule(fn (?BanDich $record): Closure => function (string $thuocTinh, mixed $giaTri, Closure $loi) use ($record): void {
                    if ($record === null && is_string($giaTri) && BanDich::query()->where('lang', 'en')->where('src_hash', KhoBanDich::khoa($giaTri))->exists()) {
                        $loi('Chuỗi này đã có bản dịch: tìm và sửa dòng đó.');
                    }
                }),
            Textarea::make('text')->label(fn (?BanDich $record) => $record?->lang === 'vi' ? 'Bản dịch (tiếng Việt)' : 'Bản dịch (tiếng Anh)')->rows(4)->required()->maxLength(5000)
                ->helperText('Lưu mà đổi chữ thì bản dịch tính là người sửa và đã duyệt.'),
            TextInput::make('ref')->label('Nơi gặp (slug bài, slug bộ, mã thẻ)')->disabled()->dehydrated(false)->visibleOn('edit'),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('lang')->label('Chiều dịch')->formatStateUsing(fn (string $state) => self::CHIEU[$state] ?? $state),
                TextColumn::make('kind')->label('Loại')->formatStateUsing(fn (string $state) => self::LOAI[$state] ?? $state),
                TextColumn::make('src_text')->label('Chuỗi gốc')->limit(80)->searchable()->wrap(),
                TextColumn::make('text')->label('Bản dịch')->limit(80)->searchable()->wrap(),
                TextColumn::make('reviewed_at')->label('Trạng thái')->badge()
                    ->state(fn (BanDich $record) => $record->reviewed_at === null ? 'chua' : 'da')
                    ->formatStateUsing(fn (string $state) => self::TRANG_THAI[$state])
                    ->color(fn (string $state) => $state === 'da' ? 'success' : 'warning'),
                TextColumn::make('origin')->label('Nguồn')->formatStateUsing(fn (string $state) => self::NGUON[$state] ?? $state),
                TextColumn::make('updated_at')->label('Sửa lúc')->dateTime('d/m/Y H:i')->sortable(),
            ])
            ->filters([
                // Mặc định như trước: hàng chờ duyệt của bản dịch máy Việt sang Anh; bản dịch của khoá học có vài nghìn dòng
                SelectFilter::make('lang')->label('Chiều dịch')->options(self::CHIEU)->default('en'),
                SelectFilter::make('trang_thai')->label('Trạng thái')->options(self::TRANG_THAI)
                    ->query(fn (Builder $query, array $data) => match ($data['value'] ?? null) {
                        'chua' => $query->whereNull('reviewed_at'),
                        'da' => $query->whereNotNull('reviewed_at'),
                        default => $query,
                    }),
                SelectFilter::make('kind')->label('Loại')->options(self::LOAI),
            ])
            ->defaultSort('updated_at', 'desc')
            ->recordActions([
                EditAction::make(),
                Action::make('duyet')->label('Duyệt')->icon(Heroicon::OutlinedCheck)
                    ->visible(fn (BanDich $record) => $record->reviewed_at === null)
                    ->action(function (BanDich $record): void {
                        self::duyet($record);
                        Notification::make()->title('Đã duyệt')->success()->send();
                    }),
                DeleteAction::make()
                    ->modalHeading('Xoá bản dịch này?')
                    ->modalDescription('Chuỗi này sẽ hiện lại chữ gốc cho tới lần dịch sau.'),
            ])
            ->toolbarActions([BulkActionGroup::make([
                BulkAction::make('duyet-nhieu')->label('Duyệt các dòng đã chọn')->icon(Heroicon::OutlinedCheck)
                    ->requiresConfirmation()
                    ->action(function (Collection $records): void {
                        $records->each(fn (BanDich $b) => $b->reviewed_at === null ? self::duyet($b) : null);
                        Notification::make()->title('Đã duyệt '.$records->count().' dòng')->success()->send();
                    })
                    ->deselectRecordsAfterCompletion(),
            ])]);
    }

    /** Đánh dấu đã duyệt (không đổi chữ), có nhật ký. */
    public static function duyet(BanDich $ban): void
    {
        $ban->update(['reviewed_at' => now()->getTimestamp(), 'reviewed_by' => auth()->id()]);
    }

    public static function getPages(): array
    {
        return [
            'index' => ListBanDichs::route('/'),
            'create' => CreateBanDich::route('/create'),
            'edit' => EditBanDich::route('/{record}/edit'),
        ];
    }
}
