<?php

namespace App\Filament\Resources\DeViets;

use App\Filament\QuyenNoiDung;
use App\Filament\Resources\DeViets\Pages\CreateDeViet;
use App\Filament\Resources\DeViets\Pages\EditDeViet;
use App\Filament\Resources\DeViets\Pages\ListDeViets;
use App\Models\WritingTask;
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
 * Đề viết (G5 tuần 6): đề bài, các ý cần có, bảng tiêu chí chấm, bài mẫu. Hai ô "Các ý" và "Bảng tiêu chí" nhập bằng chữ, mỗi
 * dòng một mục; các trang tạo, sửa đổi chữ đó thành mảng (DeViet::docY, docTieuChi). Xuất bản cần nguồn được phép dùng.
 * Trang quản trị không xem được bài nộp của người học.
 */
class DeVietResource extends Resource
{
    protected static ?string $model = WritingTask::class;

    protected static ?string $slug = 'de-viet';

    protected static ?string $modelLabel = 'đề viết';

    protected static ?string $pluralModelLabel = 'Đề viết';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedPencilSquare;

    protected static string|UnitEnum|null $navigationGroup = 'Nội dung';

    protected static ?int $navigationSort = 6;

    protected static ?string $recordTitleAttribute = 'title';

    public static function canAccess(): bool
    {
        return QuyenNoiDung::sua();
    }

    public static function form(Schema $schema): Schema
    {
        return $schema->columns(1)->components([
            Section::make('Đề')->columns(3)->schema([
                TextInput::make('title')->label('Tiêu đề')->required()->maxLength(DeViet::TEN_TOI_DA)->columnSpan(2),
                Select::make('level')->label('Cấp')->options(QuyenNoiDung::CAP)->placeholder('Chưa xếp cấp'),
                // Đức–Anh đợt 5: kiểu đề chỉ xem; đề tạo ở đây là free (mặc định của cột)
                Select::make('kind')->label('Kiểu đề')->options(WritingTask::KIEU)->default('free')->required()->selectablePlaceholder(false)->live()
                    ->disabled()->helperText('Đề tạo ở đây là viết tự do; biểu mẫu và viết lại câu chỉ nhập bằng gói viet.'),
                Select::make('rubric_id')->label('Bảng tiêu chí của kỳ thi')->placeholder('Không dùng, chấm theo bảng tiêu chí bên dưới')
                    ->options(fn (): array => DB::table('rubrics')->where('skill', 'write')->whereNull('deleted_at')->orderBy('code')->pluck('code', 'id')->all())->live(),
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
                TextInput::make('min_words')->label('Số từ gợi ý')->integer()->default(30)->required()->minValue(DeViet::SO_TU_MIN)->maxValue(DeViet::SO_TU_MAX),
                TextInput::make('max_words')->label('Số từ tối đa')->integer()->nullable()->maxValue(DeViet::SO_TU_MAX)->gte('min_words'),
            ]),
            Section::make('Nội dung')->schema([
                Textarea::make('prompt')->label('Đề bài (tiếng Đức)')->rows(5)->required()->maxLength(DeViet::DE_TOI_DA),
                Textarea::make('prompt_note')->label('Giải thích tiếng Việt')->rows(3)->maxLength(DeViet::GHI_CHU_TOI_DA),
                Textarea::make('points')->label('Các ý cần có')->rows(4)->helperText('Mỗi dòng một ý, tối đa 6.')
                    ->rules([fn (): Closure => function (string $attribute, mixed $value, Closure $fail): void {
                        if (($loi = DeViet::docY((string) $value)[1]) !== null) {
                            $fail($loi);
                        }
                    }]),
                Textarea::make('criteria')->label('Bảng tiêu chí')->rows(6)->required(fn (Get $get): bool => self::canTieuChi($get))->default(DeViet::TIEU_CHI_MAC_DINH)
                    ->helperText('Mỗi dòng: mã | tên | điểm tối đa | mô tả. Mã viết thường không dấu, ví dụ grammar. Đề có bảng tiêu chí của kỳ thi thì AI chấm theo bảng đó.')
                    ->rules([fn (Get $get): Closure => function (string $attribute, mixed $value, Closure $fail) use ($get): void {
                        if (self::canTieuChi($get) && ($loi = DeViet::docTieuChi((string) $value)[1]) !== null) {
                            $fail($loi);
                        }
                    }]),
                Textarea::make('sample')->label('Bài mẫu (tiếng Đức)')->rows(6)->maxLength(DeViet::MAU_TOI_DA),
                Textarea::make('items')->label('Các ô, các câu (chỉ xem)')->rows(8)->disabled()->dehydrated(false)
                    ->visible(fn (Get $get): bool => in_array($get('kind'), ['form', 'rewrite'], true)),
            ]),
        ]);
    }

    /** Ô bảng tiêu chí chỉ bắt buộc với đề viết tự do không dùng bảng tiêu chí của kỳ thi. */
    private static function canTieuChi(Get $get): bool
    {
        return blank($get('rubric_id')) && in_array($get('kind'), [null, '', 'free'], true);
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

        if (array_key_exists('criteria', $data)) {
            [$tc, $loi] = DeViet::docTieuChi((string) $data['criteria']);

            // Đề có bảng tiêu chí của kỳ thi: ô bảng tiêu chí bên dưới không bắt buộc; đề biểu mẫu, viết lại câu giữ nguyên cột
            if ($loi === null || filled($data['rubric_id'] ?? null)) {
                $data['criteria'] = $loi === null ? $tc : [];
            } else {
                unset($data['criteria']);
            }
        }

        unset($data['items']);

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
        /** @var list<array{code: string, name: string, max: int, desc: string}> $tc */
        $tc = is_array($data['criteria'] ?? null) ? $data['criteria'] : [];
        $data['points'] = implode("\n", $y);
        $data['criteria'] = DeViet::vietTieuChi($tc);
        $data['items'] = is_array($data['items'] ?? null) ? json_encode($data['items'], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT) : null;

        return $data;
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('title')->label('Đề')->searchable()->sortable(),
                TextColumn::make('level')->label('Cấp')->formatStateUsing(fn (?int $state) => $state !== null ? (QuyenNoiDung::CAP[$state] ?? (string) $state) : null)->placeholder('—'),
                TextColumn::make('kind')->label('Kiểu')->formatStateUsing(fn (string $state) => WritingTask::KIEU[$state] ?? $state),
                TextColumn::make('so_tieu_chi')->label('Số tiêu chí')->state(fn (WritingTask $record): int => count($record->criteria)),
                TextColumn::make('so_bai')->label('Số bài nộp')->state(fn (WritingTask $record): int => DB::table('writing_submissions')
                    ->where('task_id', $record->id)->where('kind', 'exam_writing')->count()),
                TextColumn::make('status')->label('Trạng thái')->badge()
                    ->formatStateUsing(fn (string $state) => QuyenNoiDung::TRANG_THAI[$state] ?? $state)
                    ->color(fn (string $state) => QuyenNoiDung::mauTrangThai($state)),
                TextColumn::make('updated_at')->label('Sửa lần cuối')->dateTime('d/m/Y H:i')->sortable(),
                QuyenNoiDung::cotGoi(),
            ])
            ->filters([
                QuyenNoiDung::locGoi(),
                SelectFilter::make('level')->label('Cấp')->options(QuyenNoiDung::CAP),
                SelectFilter::make('kind')->label('Kiểu')->options(WritingTask::KIEU),
                SelectFilter::make('status')->label('Trạng thái')->options(QuyenNoiDung::TRANG_THAI),
            ])
            ->defaultSort('sort')
            ->toolbarActions([BulkActionGroup::make([QuyenNoiDung::datGoiHangLoat('writing_tasks')])])
            ->recordActions([EditAction::make()]);
    }

    public static function getPages(): array
    {
        return [
            'index' => ListDeViets::route('/'),
            'create' => CreateDeViet::route('/create'),
            'edit' => EditDeViet::route('/{record}/edit'),
        ];
    }
}
