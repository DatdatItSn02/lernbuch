<?php

namespace App\Filament\Resources\DeNois;

use App\Filament\QuyenNoiDung;
use App\Filament\Resources\DeNois\Pages\CreateDeNoi;
use App\Filament\Resources\DeNois\Pages\EditDeNoi;
use App\Filament\Resources\DeNois\Pages\ListDeNois;
use App\Models\SpeakingTask;
use App\Support\Noi\DeNoi;
use App\Support\Viet\DeViet;
use BackedEnum;
use Closure;
use Filament\Actions\BulkActionGroup;
use Filament\Actions\EditAction;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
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
 * Đề nói (G5 tuần 7): đề bài, các ý nên nói (mỗi dòng một ý, đổi chữ và mảng ở các trang tạo, sửa), số giây nói tối đa.
 * Xuất bản cần nguồn được phép dùng. Trang quản trị không xem được lời chép của người học.
 */
class DeNoiResource extends Resource
{
    protected static ?string $model = SpeakingTask::class;

    protected static ?string $slug = 'de-noi';

    protected static ?string $modelLabel = 'đề nói';

    protected static ?string $pluralModelLabel = 'Đề nói';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedMicrophone;

    protected static string|UnitEnum|null $navigationGroup = 'Nội dung';

    protected static ?int $navigationSort = 7;

    protected static ?string $recordTitleAttribute = 'title';

    public static function canAccess(): bool
    {
        return QuyenNoiDung::sua();
    }

    public static function form(Schema $schema): Schema
    {
        return $schema->columns(1)->components([
            Section::make('Đề')->columns(3)->schema([
                TextInput::make('title')->label('Tiêu đề')->required()->maxLength(DeNoi::TEN_TOI_DA)->columnSpan(2),
                Select::make('level')->label('Cấp')->options(QuyenNoiDung::CAP)->placeholder('Chưa xếp cấp'),
                // Đức–Anh đợt 6: kiểu đề chỉ xem; đề tạo ở đây là short (mặc định của cột), đề dài chỉ nhập bằng gói noi
                Select::make('kind')->label('Kiểu đề')->options(SpeakingTask::KIEU)->default('short')->selectablePlaceholder(false)->disabled()
                    ->helperText('Đề tạo ở đây là nói ngắn; đề nói dài chỉ nhập bằng gói noi.'),
                Select::make('source_id')->label('Nguồn')->relationship('nguon', 'name')->placeholder('Chưa có nguồn')
                    ->required(fn (Get $get): bool => $get('status') === 'published')->validationMessages(['required' => 'Đề xuất bản phải có nguồn.'])
                    ->rules([fn (Get $get): Closure => function (string $attribute, mixed $value, Closure $fail) use ($get): void {
                        if ($get('status') === 'published' && ($loi = DeViet::loiNguon(filled($value) ? (int) $value : null)) !== null) {
                            $fail($loi);
                        }
                    }]),
                QuyenNoiDung::oGoi(),
                QuyenNoiDung::oTrangThai()->default('draft')->live(),
                TextInput::make('sort')->label('Thứ tự')->integer()->default(0)->required()->minValue(-100000)->maxValue(100000),
                TextInput::make('max_seconds')->label('Số giây tối đa')->integer()->default(DeNoi::GIAY_MAX)->required()->minValue(DeNoi::GIAY_MIN)->maxValue(DeNoi::GIAY_MAX),
                TextInput::make('min_seconds')->label('Giây gợi ý, ít nhất')->integer()->minValue(1)->maxValue(3600)->visible(fn (Get $get): bool => $get('kind') === 'long'),
                TextInput::make('long_seconds')->label('Giây gợi ý, nhiều nhất')->integer()->minValue(1)->maxValue(3600)->gte('min_seconds')
                    ->visible(fn (Get $get): bool => $get('kind') === 'long'),
                TextInput::make('min_words')->label('Số từ tối thiểu của bản chép')->integer()->minValue(DeNoi::TU_TOI_THIEU)->maxValue(500)
                    ->visible(fn (Get $get): bool => $get('kind') === 'long'),
            ]),
            Section::make('Nội dung')->schema([
                Textarea::make('prompt')->label('Đề bài (tiếng Đức)')->rows(5)->required()->maxLength(DeNoi::DE_TOI_DA),
                Textarea::make('prompt_note')->label('Giải thích tiếng Việt')->rows(3)->maxLength(DeNoi::GHI_CHU_TOI_DA),
                Textarea::make('points')->label('Các ý nên nói')->rows(4)->helperText('Mỗi dòng một ý, tối đa 6.')
                    ->rules([fn (): Closure => function (string $attribute, mixed $value, Closure $fail): void {
                        if (($loi = DeViet::docY((string) $value)[1]) !== null) {
                            $fail($loi);
                        }
                    }]),
                Textarea::make('sample')->label('Bài nói mẫu (tiếng Đức)')->rows(6)->maxLength(DeViet::MAU_TOI_DA)->visible(fn (Get $get): bool => $get('kind') === 'long'),
            ]),
        ]);
    }

    /**
     * Chữ của hai ô nhiều dòng thành mảng trước khi lưu.
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    public static function chuThanhMang(array $data): array
    {
        if (array_key_exists('points', $data)) {
            $data['points'] = DeViet::docY((string) $data['points'])[0];
        }

        return $data;
    }

    /**
     * Mảng của hai ô thành chữ khi mở form sửa.
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    public static function mangThanhChu(array $data): array
    {
        /** @var list<string> $y */
        $y = is_array($data['points'] ?? null) ? $data['points'] : [];
        $data['points'] = implode("\n", $y);

        return $data;
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('title')->label('Đề')->searchable()->sortable(),
                TextColumn::make('level')->label('Cấp')->formatStateUsing(fn (?int $state) => $state !== null ? (QuyenNoiDung::CAP[$state] ?? (string) $state) : null)->placeholder('—'),
                TextColumn::make('kind')->label('Kiểu')->formatStateUsing(fn (string $state) => SpeakingTask::KIEU[$state] ?? $state),
                TextColumn::make('max_seconds')->label('Số giây'),
                TextColumn::make('so_luot')->label('Số lượt nói')->state(fn (SpeakingTask $record): int => DB::table('speaking_attempts')
                    ->where('task_id', $record->id)->whereIn('status', ['ok', 'old'])->count()),
                TextColumn::make('status')->label('Trạng thái')->badge()
                    ->formatStateUsing(fn (string $state) => QuyenNoiDung::TRANG_THAI[$state] ?? $state)
                    ->color(fn (string $state) => QuyenNoiDung::mauTrangThai($state)),
                TextColumn::make('updated_at')->label('Sửa lần cuối')->dateTime('d/m/Y H:i')->sortable(),
                QuyenNoiDung::cotGoi(),
            ])
            ->filters([
                QuyenNoiDung::locGoi(),
                SelectFilter::make('level')->label('Cấp')->options(QuyenNoiDung::CAP),
                SelectFilter::make('kind')->label('Kiểu')->options(SpeakingTask::KIEU),
                SelectFilter::make('status')->label('Trạng thái')->options(QuyenNoiDung::TRANG_THAI),
            ])
            ->defaultSort('sort')
            ->toolbarActions([BulkActionGroup::make([QuyenNoiDung::datGoiHangLoat('speaking_tasks')])])
            ->recordActions([EditAction::make()]);
    }

    public static function getPages(): array
    {
        return [
            'index' => ListDeNois::route('/'),
            'create' => CreateDeNoi::route('/create'),
            'edit' => EditDeNoi::route('/{record}/edit'),
        ];
    }
}
