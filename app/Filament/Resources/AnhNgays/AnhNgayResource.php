<?php

namespace App\Filament\Resources\AnhNgays;

use App\Console\Commands\NapAnhNgay;
use App\Filament\QuyenNoiDung;
use App\Filament\Resources\AnhNgays\Pages\CreateAnhNgay;
use App\Filament\Resources\AnhNgays\Pages\EditAnhNgay;
use App\Filament\Resources\AnhNgays\Pages\LichAnhNgay;
use App\Filament\Resources\AnhNgays\Pages\ListAnhNgays;
use App\Models\DailyPhoto;
use App\Support\AnhNgay\AnhNgay;
use App\Support\AnhNgay\KhoAnhNgay;
use BackedEnum;
use Closure;
use Filament\Actions\BulkAction;
use Filament\Actions\BulkActionGroup;
use Filament\Actions\EditAction;
use Filament\Forms\Components\FileUpload;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Notifications\Notification;
use Filament\Resources\Resource;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Schemas\Components\View;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\ImageColumn;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Filters\SelectFilter;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use UnitEnum;

/** Ảnh mỗi ngày (giao diện L, đợt 3): kho ảnh kèm từ vựng; lịch ở trang LichAnhNgay. */
class AnhNgayResource extends Resource
{
    protected static ?string $model = DailyPhoto::class;

    protected static ?string $modelLabel = 'ảnh mỗi ngày';

    protected static ?string $pluralModelLabel = 'ảnh mỗi ngày';

    protected static ?string $navigationLabel = 'Ảnh mỗi ngày';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedPhoto;

    protected static string|UnitEnum|null $navigationGroup = 'Nội dung';

    protected static ?int $navigationSort = 11;

    public const MAU = ['draft' => 'warning', 'active' => 'success', 'off' => 'gray'];

    public static function canAccess(): bool
    {
        return QuyenNoiDung::sua();
    }

    /** Những gì còn thiếu để bật ảnh; rỗng là bật được. @return list<string> */
    public static function conThieu(?int $rong, ?string $moTa, int $soTu): array
    {
        $thieu = [];

        if ($rong === null) {
            $thieu[] = 'chưa có ảnh';
        } elseif ($rong < (int) config('anh_ngay.rong_toi_thieu')) {
            $thieu[] = 'ảnh phải rộng từ '.config('anh_ngay.rong_toi_thieu').'px (ảnh này '.$rong.'px)';
        }

        if (blank($moTa)) {
            $thieu[] = 'thiếu mô tả ảnh (tiếng Việt)';
        }

        if ($soTu === 0) {
            $thieu[] = 'chưa gắn từ nào';
        }

        return $thieu;
    }

    public static function form(Schema $schema): Schema
    {
        return $schema->columns(1)->components([
            Section::make('Ảnh')->columns(2)->schema([
                FileUpload::make('anh')->label('File ảnh (JPEG; tối đa '.intdiv((int) config('anh_ngay.file_toi_da_kb'), 1024).' MB; nên rộng từ '.config('anh_ngay.rong_toi_thieu').'px)')
                    ->disk('local')->directory('anh-ngay-tam')->acceptedFileTypes(['image/jpeg'])->maxSize((int) config('anh_ngay.file_toi_da_kb'))
                    ->required(fn (string $operation) => $operation === 'create')
                    ->helperText(fn (?DailyPhoto $record) => filled($record?->file) ? "Đang có ảnh {$record->width} × {$record->height}. Tải ảnh mới để thay." : null)
                    ->columnSpanFull(),
                View::make('filament.anh-ngay.xem-truoc')
                    ->viewData(fn (Get $get, ?DailyPhoto $record): array => [
                        'src' => $record !== null ? KhoAnhNgay::url($record, 960) : null,
                        'rong' => $record?->width,
                        'cao' => $record?->height,
                        'fx' => (int) $get('focus_x'),
                        'fy' => (int) $get('focus_y'),
                        'tu' => array_values(array_filter((array) $get('tu'), 'is_array')),
                    ])
                    ->visible(fn (?DailyPhoto $record) => filled($record?->file))
                    ->columnSpanFull(),
                TextInput::make('focus_x')->label('Điểm giữ khi cắt, ngang (%)')->integer()->minValue(0)->maxValue(100)->default(50)->required()->live(onBlur: true),
                TextInput::make('focus_y')->label('Điểm giữ khi cắt, dọc (%)')->integer()->minValue(0)->maxValue(100)->default(50)->required()->live(onBlur: true),
            ]),
            Section::make('Thông tin')->columns(2)->schema([
                TextInput::make('title_vi')->label('Tiêu đề (tiếng Việt)')->required()->maxLength(160),
                TextInput::make('title_en')->label('Tiêu đề (tiếng Anh)')->maxLength(160),
                TextInput::make('place')->label('Địa danh')->maxLength(160),
                Textarea::make('alt_vi')->label('Mô tả ảnh cho trình đọc màn hình (tiếng Việt)')->rows(2)->maxLength(300)->columnStart(1),
                Textarea::make('alt_en')->label('Mô tả ảnh (tiếng Anh)')->rows(2)->maxLength(300),
                Textarea::make('source_note')->label('Ghi chú nguồn (chỉ quản trị thấy)')->rows(2)->maxLength(500)->columnSpanFull(),
            ]),
            Section::make('Từ vựng trên ảnh')->description('Tối đa '.config('anh_ngay.tu_toi_da').' từ. Vị trí tính bằng phần trăm của ảnh, từ góc trên bên trái. Từ chính hiện trên điện thoại; không chọn thì từ đầu là từ chính.')->schema([
                Repeater::make('tu')->hiddenLabel()
                    ->schema([
                        TextInput::make('front')->label('Từ tiếng Đức (có mạo từ)')->required()->maxLength(120),
                        TextInput::make('meaning_vi')->label('Nghĩa tiếng Việt')->required()->maxLength(160),
                        TextInput::make('meaning_en')->label('Nghĩa tiếng Anh')->maxLength(160),
                        TextInput::make('x')->label('Tâm của vật, ngang (%)')->integer()->minValue(0)->maxValue(100)->default(50)->required()->live(onBlur: true),
                        TextInput::make('y')->label('Tâm của vật, dọc (%)')->integer()->minValue(0)->maxValue(100)->default(50)->required()->live(onBlur: true),
                        Toggle::make('is_main')->label('Từ chính'),
                        TextInput::make('label_x')->label('Mép nhãn cạnh vật, ngang (%)')->integer()->minValue(0)->maxValue(100)->requiredWith('label_y')->live(onBlur: true)
                            ->helperText('Để trống: nhãn đứng ngay trên vật. Điền khi nhãn che mất vật: chỗ bắt đầu của nhãn, bên phải, trái, trên hay dưới vật.'),
                        TextInput::make('label_y')->label('Mép nhãn cạnh vật, dọc (%)')->integer()->minValue(0)->maxValue(100)->requiredWith('label_x')->live(onBlur: true),
                    ])
                    ->columns(3)
                    ->maxItems((int) config('anh_ngay.tu_toi_da'))
                    ->defaultItems(0)
                    ->reorderable()
                    ->live()
                    ->addActionLabel('Thêm từ'),
            ]),
            Section::make('Hiển thị')->schema([
                Select::make('status')->label('Trạng thái')->options(DailyPhoto::TRANG_THAI)->default('draft')->required()->selectablePlaceholder(false)
                    ->helperText('Đang bật cần: ảnh rộng từ '.config('anh_ngay.rong_toi_thieu').'px, mô tả ảnh tiếng Việt, ít nhất một từ.')
                    ->rules([fn (Get $get, ?DailyPhoto $record): Closure => function (string $attribute, mixed $value, Closure $fail) use ($get, $record): void {
                        if ($value !== 'active') {
                            return;
                        }

                        // Ảnh mới tải lên: bề rộng kiểm lúc lưu (LuuAnhNgay), ở đây chỉ kiểm mô tả và từ
                        $moi = array_filter((array) $get('anh')) !== [];
                        $rong = $moi ? PHP_INT_MAX : ($record?->file !== null ? $record->width : null);

                        $soTu = count(array_filter((array) $get('tu'), fn ($w) => is_array($w) && filled($w['front'] ?? null)));
                        $thieu = self::conThieu($rong, $get('alt_vi'), $soTu);

                        if ($thieu !== []) {
                            $fail('Chưa bật được: '.implode('; ', $thieu).'.');
                        }
                    }]),
            ]),
        ]);
    }

    public static function table(Table $table): Table
    {
        $homNay = AnhNgay::ngayCua(time(), (string) config('anh_ngay.mui_gio_khach'));

        return $table
            ->modifyQueryUsing(fn (Builder $query) => $query->with('tu'))
            ->columns([
                ImageColumn::make('anh_nho')->label('Ảnh')->state(fn (DailyPhoto $record) => ($u = KhoAnhNgay::url($record, 480)) !== null ? url($u) : null)->imageHeight(48)
                    // Cả hàng là link tới trang sửa: ảnh cần chữ thay thế để link có tên (axe link-name)
                    ->extraImgAttributes(fn (DailyPhoto $record): array => ['alt' => (string) ($record->alt_vi ?: $record->title_vi)]),
                TextColumn::make('title_vi')->label('Tiêu đề')->searchable()->sortable()->description(fn (DailyPhoto $record) => $record->place),
                TextColumn::make('tu_chu')->label('Từ vựng')->state(fn (DailyPhoto $record) => $record->tu->pluck('front')->join(', '))->placeholder('Chưa có từ'),
                TextColumn::make('status')->label('Trạng thái')->badge()
                    ->formatStateUsing(fn (string $state) => DailyPhoto::TRANG_THAI[$state] ?? $state)
                    ->color(fn (string $state) => self::MAU[$state] ?? 'gray'),
                TextColumn::make('hien_gan_nhat')->label('Hiện gần nhất')->state(function (DailyPhoto $record) use ($homNay): string {
                    $d = DB::table(AnhNgay::BANG)->where('photo_id', $record->id)->where('day', '<=', $homNay)->max('day');

                    return $d === null ? 'Chưa hiện' : substr((string) $d, 6, 2).'/'.substr((string) $d, 4, 2);
                }),
            ])
            ->filters([SelectFilter::make('status')->label('Trạng thái')->options(DailyPhoto::TRANG_THAI)])
            ->defaultSort('id', 'desc')
            ->toolbarActions([BulkActionGroup::make([
                BulkAction::make('bat')->label('Bật')->icon(Heroicon::OutlinedCheckCircle)->action(function (Collection $records): void {
                    $bat = 0;

                    foreach ($records as $r) {
                        if ($r instanceof DailyPhoto && NapAnhNgay::duDieuKien($r, $r->tu()->count())) {
                            $r->update(['status' => 'active']);
                            $bat++;
                        }
                    }

                    $bo = $records->count() - $bat;
                    Notification::make()->title("Đã bật {$bat} ảnh".($bo > 0 ? "; bỏ qua {$bo} ảnh chưa đủ điều kiện" : ''))->success()->send();
                }),
                BulkAction::make('tat')->label('Tắt')->icon(Heroicon::OutlinedXCircle)->action(function (Collection $records): void {
                    foreach ($records as $r) {
                        $r->update(['status' => 'off']);
                    }
                    Notification::make()->title('Đã tắt '.$records->count().' ảnh')->success()->send();
                }),
            ])])
            ->recordActions([EditAction::make()]);
    }

    public static function getPages(): array
    {
        return [
            'index' => ListAnhNgays::route('/'),
            'create' => CreateAnhNgay::route('/create'),
            'lich' => LichAnhNgay::route('/lich'),
            'edit' => EditAnhNgay::route('/{record}/edit'),
        ];
    }
}
