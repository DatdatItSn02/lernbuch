<?php

namespace App\Filament\Resources\BaiNghes;

use App\Filament\QuyenNoiDung;
use App\Filament\Resources\BaiNghes\Pages\CreateBaiNghe;
use App\Filament\Resources\BaiNghes\Pages\EditBaiNghe;
use App\Filament\Resources\BaiNghes\Pages\ListBaiNghes;
use App\Filament\Resources\BaiNghes\RelationManagers\CauHoiNgheRelationManager;
use App\Models\ListeningClip;
use App\Support\Nghe\BaiNghe;
use App\Support\Nghe\LoiThoai;
use App\Support\Nghe\YouTube;
use App\Support\NoiDung;
use BackedEnum;
use Closure;
use Filament\Actions\BulkActionGroup;
use Filament\Actions\EditAction;
use Filament\Forms\Components\FileUpload;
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
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Livewire\Features\SupportFileUploads\TemporaryUploadedFile;
use UnitEnum;

/**
 * Bài nghe của thư viện (G5 tuần 3): file audio hoặc link YouTube, kèm lời thoại. Bài riêng của người học không hiện ở đây.
 * Xuất bản cần đủ nguồn, ít nhất một câu, và file (bài file) hoặc mã video (bài YouTube). Sửa lời thoại xoá tiến độ của bài.
 */
class BaiNgheResource extends Resource
{
    protected static ?string $model = ListeningClip::class;

    protected static ?string $slug = 'bai-nghe';

    protected static ?string $modelLabel = 'bài nghe';

    protected static ?string $pluralModelLabel = 'Bài nghe';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedSpeakerWave;

    protected static string|UnitEnum|null $navigationGroup = 'Nội dung';

    protected static ?int $navigationSort = 4;

    protected static ?string $recordTitleAttribute = 'title';

    public const HUONG_DAN_PHU_DE = [
        '1. Mở video trên YouTube bằng máy tính (trang web YouTube trên điện thoại không có mục này).',
        '2. Bấm "...thêm" dưới video để mở phần mô tả, kéo xuống cuối rồi bấm "Hiện bản chép lời".',
        '3. Giữ nguyên các mốc phút:giây. Chọn hết phần bản chép lời rồi sao chép.',
        '4. Dán vào ô Lời thoại. Các dòng bị cắt ngang được tự ghép thành câu.',
        'Video không có nút "Hiện bản chép lời" là video không có subtitle.',
    ];

    public static function canAccess(): bool
    {
        return QuyenNoiDung::sua();
    }

    public static function getEloquentQuery(): Builder
    {
        return parent::getEloquentQuery()->whereNull('owner_user_id');
    }

    /** Tổng byte file audio của bài chưa xoá (trừ một bài). */
    public static function daDung(?int $truBai = null): int
    {
        return (int) DB::table('listening_clips')->whereNull('deleted_at')->when($truBai !== null, fn ($q) => $q->where('id', '!=', $truBai))->sum('audio_bytes');
    }

    public static function tranByte(): int
    {
        return max(0, (int) config('nghe.tong_mb', 200)) * 1024 * 1024;
    }

    public static function form(Schema $schema): Schema
    {
        $xuatBan = fn (Get $get) => $get('status') === 'published';

        return $schema->columns(1)->components([
            Section::make('Bài')->columns(3)->schema([
                TextInput::make('title')->label('Tiêu đề')->required()->maxLength(BaiNghe::TEN_TOI_DA)->columnSpan(2),
                Select::make('level')->label('Cấp')->options(NoiDung::CAP)->placeholder('Chưa xếp cấp'),
                Select::make('source_id')->label('Nguồn')->relationship('nguon', 'name')->placeholder('Chưa có nguồn')
                    ->required($xuatBan)->validationMessages(['required' => 'Bài xuất bản phải có nguồn.']),
                QuyenNoiDung::oGoi(),
                QuyenNoiDung::oTrangThai()->default('draft')->live(),
                TextInput::make('sort')->label('Thứ tự')->integer()->default(0)->required()->minValue(-100000)->maxValue(100000),
                // Đức–Anh đợt 7a: bài nhập từ khoá học có mã khối và giọng đã tạo file, chỉ xem
                TextInput::make('code')->label('Mã nhập')->disabled()->dehydrated(false)->visible(fn (?ListeningClip $record): bool => $record?->code !== null),
                TextInput::make('voice')->label('Giọng')->disabled()->dehydrated(false)->visible(fn (?ListeningClip $record): bool => $record?->voice !== null),
            ]),
            Section::make('Âm thanh')->columns(1)->schema([
                Select::make('kind')->label('Kiểu')->options(ListeningClip::KIEU)->required()->default('file')->selectablePlaceholder(false)->live()
                    ->helperText(fn (Get $get) => $get('kind') === 'tts' ? 'Người học nghe lời thoại bằng giọng tiếng Đức có sẵn trên máy họ; không cần file.' : null),
                FileUpload::make('audio_path')->label('File audio (mp3, m4a; tối đa 5 MB)')
                    ->disk(BaiNghe::O)->visibility('public')
                    ->acceptedFileTypes(['audio/mpeg', 'audio/mp4', 'audio/x-m4a'])->maxSize(BaiNghe::FILE_TOI_DA_KB)
                    ->visible(fn (Get $get) => $get('kind') === 'file')
                    ->required(fn (Get $get) => $get('kind') === 'file' && $get('status') === 'published')
                    ->validationMessages(['required' => 'Bài xuất bản kiểu file phải có file audio.'])
                    ->rules([fn (?ListeningClip $record): Closure => function (string $attribute, mixed $value, Closure $fail) use ($record): void {
                        // Ô tải file giữ một mảng file (Livewire); chỉ file mới tải lên mới tính thêm
                        $moi = array_filter(is_array($value) ? $value : [$value], fn ($f) => $f instanceof TemporaryUploadedFile);

                        if ($moi === []) {
                            return;
                        }

                        $tong = self::daDung($record?->id) + array_sum(array_map(fn (TemporaryUploadedFile $f) => (int) $f->getSize(), $moi));

                        if ($tong > self::tranByte()) {
                            $fail(sprintf('Vượt trần %d MB cho file bài nghe (đã dùng %.1f MB).', intdiv(self::tranByte(), 1048576), self::daDung($record?->id) / 1048576));
                        }
                    }]),
                TextInput::make('video_url')->label('Link YouTube')->maxLength(500)
                    ->visible(fn (Get $get) => $get('kind') === 'youtube')
                    ->required(fn (Get $get) => $get('kind') === 'youtube' && $get('status') === 'published')
                    ->validationMessages(['required' => 'Bài xuất bản kiểu YouTube phải có link.'])
                    ->rules([fn (): Closure => function (string $attribute, mixed $value, Closure $fail): void {
                        if (filled($value) && YouTube::ma((string) $value) === null) {
                            $fail(__('api.nghe_link_la'));
                        }
                    }]),
            ]),
            Section::make('Cách tự lấy subtitle từ YouTube')->collapsed()->schema([
                TextEntry::make('huong_dan_phu_de')->hiddenLabel()->listWithLineBreaks()->state(self::HUONG_DAN_PHU_DE),
            ]),
            Section::make('Lời thoại')->schema([
                Textarea::make('transcript')->hiddenLabel()->rows(16)->required()
                    ->helperText('Dán SRT, WebVTT hoặc bản chép lời của YouTube (có mốc phút:giây), hoặc chữ thường; các dòng bị cắt ngang được ghép thành câu. Bài YouTube: nút "Tải subtitle" ở đầu trang. Sửa lời thoại sẽ xoá tiến độ chép của bài này.')
                    ->rules([fn (): Closure => function (string $attribute, mixed $value, Closure $fail): void {
                        try {
                            LoiThoai::doc((string) $value);
                        } catch (ValidationException $e) {
                            $fail((string) collect($e->errors())->flatten()->first());
                        }
                    }]),
            ]),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('title')->label('Bài')->searchable()->sortable(),
                TextColumn::make('level')->label('Cấp')->formatStateUsing(fn (?int $state) => $state !== null ? (NoiDung::CAP[$state] ?? (string) $state) : null)->placeholder('—'),
                TextColumn::make('code')->label('Mã nhập')->placeholder('—')->toggleable(isToggledHiddenByDefault: true)->searchable(),
                TextColumn::make('kind')->label('Kiểu')->formatStateUsing(fn (string $state) => ListeningClip::KIEU[$state] ?? $state),
                TextColumn::make('segment_count')->label('Số câu')->numeric(),
                TextColumn::make('status')->label('Trạng thái')->badge()
                    ->formatStateUsing(fn (string $state) => QuyenNoiDung::TRANG_THAI[$state] ?? $state)
                    ->color(fn (string $state) => QuyenNoiDung::mauTrangThai($state)),
                TextColumn::make('updated_at')->label('Sửa lần cuối')->dateTime('d/m/Y H:i')->sortable(),
                QuyenNoiDung::cotGoi(),
            ])
            ->filters([
                QuyenNoiDung::locGoi(),
                SelectFilter::make('level')->label('Cấp')->options(NoiDung::CAP),
                SelectFilter::make('kind')->label('Kiểu')->options(ListeningClip::KIEU),
                SelectFilter::make('status')->label('Trạng thái')->options(QuyenNoiDung::TRANG_THAI),
            ])
            ->defaultSort('sort')
            ->toolbarActions([BulkActionGroup::make([QuyenNoiDung::datGoiHangLoat('listening_clips')])])
            ->recordActions([EditAction::make()]);
    }

    public static function getRelations(): array
    {
        return [CauHoiNgheRelationManager::class];
    }

    public static function getPages(): array
    {
        return [
            'index' => ListBaiNghes::route('/'),
            'create' => CreateBaiNghe::route('/create'),
            'edit' => EditBaiNghe::route('/{record}/edit'),
        ];
    }
}
