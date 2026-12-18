<?php

namespace App\Filament\Resources\BaiDocs;

use App\Filament\QuyenNoiDung;
use App\Filament\Resources\BaiDocs\Pages\CreateBaiDoc;
use App\Filament\Resources\BaiDocs\Pages\EditBaiDoc;
use App\Filament\Resources\BaiDocs\Pages\ListBaiDocs;
use App\Filament\Resources\BaiDocs\RelationManagers\CauHoiRelationManager;
use App\Filament\Resources\NguPhaps\NguPhapResource;
use App\Models\ReadingText;
use App\Support\Doc\BaiDoc;
use BackedEnum;
use Closure;
use Filament\Actions\BulkActionGroup;
use Filament\Actions\EditAction;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Infolists\Components\TextEntry;
use Filament\Resources\Resource;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Filters\SelectFilter;
use Filament\Tables\Table;
use Illuminate\Support\Facades\DB;
use UnitEnum;

/**
 * Bài đọc của thư viện (G5 tuần 5): truyện, tin tự viết lại kèm link bài gốc. Xuất bản cần nguồn đã ghi giấy phép và được
 * phép dùng, nội dung từ 200 ký tự, tin thì có link https. Câu hỏi đọc hiểu ở bảng con; AI soạn câu nháp ở đầu trang sửa.
 */
class BaiDocResource extends Resource
{
    protected static ?string $model = ReadingText::class;

    protected static ?string $slug = 'bai-doc';

    protected static ?string $modelLabel = 'bài đọc';

    protected static ?string $pluralModelLabel = 'Bài đọc';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedBookOpen;

    protected static string|UnitEnum|null $navigationGroup = 'Nội dung';

    protected static ?int $navigationSort = 5;

    protected static ?string $recordTitleAttribute = 'title';

    public static function canAccess(): bool
    {
        return QuyenNoiDung::sua();
    }

    /** Luật "xuất bản thì phải có…" cho một ô, báo đúng ô đó. */
    private static function luatXuatBan(string $o): Closure
    {
        return fn (Get $get): Closure => function (string $attribute, mixed $value, Closure $fail) use ($get, $o): void {
            if ($get('status') !== 'published') {
                return;
            }

            $nguon = $get('source_id');
            $loi = BaiDoc::loiXuatBan(filled($nguon) ? (int) $nguon : null, (string) $get('kind'), $get('source_url'), (string) $get('body'));

            if (isset($loi[$o])) {
                $fail($loi[$o]);
            }
        };
    }

    public static function form(Schema $schema): Schema
    {
        return $schema->columns(1)->components([
            Section::make('Bài')->columns(3)->schema([
                TextInput::make('title')->label('Tiêu đề')->required()->maxLength(BaiDoc::TEN_TOI_DA)->columnSpan(2),
                Select::make('kind')->label('Kiểu')->options(BaiDoc::KIEU)->required()->default('story')->selectablePlaceholder(false)->live(),
                Select::make('level')->label('Cấp')->options(NguPhapResource::CAP)->placeholder('Chưa xếp cấp'),
                Select::make('source_id')->label('Nguồn')->relationship('nguon', 'name')->placeholder('Chưa có nguồn')
                    ->required(fn (Get $get): bool => $get('status') === 'published')->validationMessages(['required' => 'Bài xuất bản phải có nguồn.'])
                    ->rules([self::luatXuatBan('source_id')]),
                TextInput::make('source_url')->label('Link bài gốc')->maxLength(500)->url()
                    ->visible(fn (Get $get) => $get('kind') === 'news')
                    ->required(fn (Get $get): bool => $get('status') === 'published')->validationMessages(['required' => 'Tin xuất bản phải có link bài gốc.'])
                    ->rules([self::luatXuatBan('source_url')]),
                QuyenNoiDung::oGoi(),
                QuyenNoiDung::oTrangThai()->default('draft')->live(),
                TextInput::make('sort')->label('Thứ tự')->integer()->default(0)->required()->minValue(-100000)->maxValue(100000),
                // Đức–Anh đợt 4: bài nhập bằng app:nhap-lernweb doc
                TextInput::make('code')->label('Mã nhập')->disabled()->dehydrated(false)->visible(fn (?ReadingText $record) => $record?->code !== null),
                TextInput::make('minutes')->label('Thời lượng (phút)')->integer()->minValue(1)->maxValue(240),
                TextEntry::make('so_muc_tu')->label('Bảng từ')
                    ->state(fn (?ReadingText $record) => is_array($record?->glossary) ? count($record->glossary).' mục (nhập bằng lệnh, không sửa ở đây)' : 'Không có'),
                TextInput::make('objective')->label('Mục tiêu (tiếng Anh)')->maxLength(200)->columnSpanFull(),
            ]),
            Section::make('Nội dung')->schema([
                TextInput::make('intro')->label('Dòng dẫn')->maxLength(BaiDoc::DAN_TOI_DA),
                Textarea::make('body')->label('Nội dung')->rows(18)->required()->maxLength(BaiDoc::THAN_TOI_DA)
                    ->helperText('Mỗi đoạn cách nhau một dòng trống. Chỉ chữ tiếng Đức, không HTML.')
                    ->rules([self::luatXuatBan('body')]),
            ]),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('title')->label('Bài')->searchable()->sortable(),
                TextColumn::make('kind')->label('Kiểu')->formatStateUsing(fn (string $state) => BaiDoc::KIEU[$state] ?? $state),
                TextColumn::make('level')->label('Cấp')->formatStateUsing(fn (?int $state) => $state !== null ? (NguPhapResource::CAP[$state] ?? (string) $state) : null)->placeholder('—'),
                TextColumn::make('word_count')->label('Số từ')->numeric(),
                TextColumn::make('cau_tong')->label('Câu hỏi (đã duyệt/tổng)')->state(function (ReadingText $record): string {
                    $dem = DB::table('reading_questions')->where('text_id', $record->id)->whereNull('deleted_at')
                        ->selectRaw("COUNT(*) AS tong, SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS duyet")->first();

                    return ((int) ($dem->duyet ?? 0)).'/'.((int) ($dem->tong ?? 0));
                }),
                TextColumn::make('status')->label('Trạng thái')->badge()
                    ->formatStateUsing(fn (string $state) => QuyenNoiDung::TRANG_THAI[$state] ?? $state)
                    ->color(fn (string $state) => QuyenNoiDung::mauTrangThai($state)),
                TextColumn::make('updated_at')->label('Sửa lần cuối')->dateTime('d/m/Y H:i')->sortable(),
                QuyenNoiDung::cotGoi(),
            ])
            ->filters([
                QuyenNoiDung::locGoi(),
                SelectFilter::make('kind')->label('Kiểu')->options(BaiDoc::KIEU),
                SelectFilter::make('level')->label('Cấp')->options(NguPhapResource::CAP),
                SelectFilter::make('status')->label('Trạng thái')->options(QuyenNoiDung::TRANG_THAI),
            ])
            ->defaultSort('sort')
            ->toolbarActions([BulkActionGroup::make([QuyenNoiDung::datGoiHangLoat('reading_texts')])])
            ->recordActions([EditAction::make()]);
    }

    public static function getRelations(): array
    {
        return [CauHoiRelationManager::class];
    }

    public static function getPages(): array
    {
        return [
            'index' => ListBaiDocs::route('/'),
            'create' => CreateBaiDoc::route('/create'),
            'edit' => EditBaiDoc::route('/{record}/edit'),
        ];
    }
}
