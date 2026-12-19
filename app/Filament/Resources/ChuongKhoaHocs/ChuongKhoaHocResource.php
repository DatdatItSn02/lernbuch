<?php

namespace App\Filament\Resources\ChuongKhoaHocs;

use App\Filament\QuyenNoiDung;
use App\Filament\Resources\ChuongKhoaHocs\Pages\EditChuongKhoaHoc;
use App\Filament\Resources\ChuongKhoaHocs\Pages\ListChuongKhoaHocs;
use App\Models\CourseChapter;
use App\Support\Goi\Goi;
use App\Support\KhoaHocChuong;
use App\Support\NhatKy;
use BackedEnum;
use Filament\Actions\BulkAction;
use Filament\Actions\BulkActionGroup;
use Filament\Actions\EditAction;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Infolists\Components\TextEntry;
use Filament\Notifications\Notification;
use Filament\Resources\Resource;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Filters\SelectFilter;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use UnitEnum;

/**
 * Chương khoá học (Đức–Anh đợt 2): sửa tên, số giờ, gói, trạng thái. Phần và khối chỉ xem; nội dung đổi bằng cách nhập lại
 * (app:nhap-lernweb khoa-hoc). Không tạo, không xoá.
 */
class ChuongKhoaHocResource extends Resource
{
    protected static ?string $model = CourseChapter::class;

    protected static ?string $slug = 'chuong-khoa-hoc';

    protected static ?string $modelLabel = 'chương khoá học';

    protected static ?string $pluralModelLabel = 'Chương khoá học';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedAcademicCap;

    protected static string|UnitEnum|null $navigationGroup = 'Nội dung';

    protected static ?int $navigationSort = 2;

    protected static ?string $recordTitleAttribute = 'title_de';

    public static function canAccess(): bool
    {
        return QuyenNoiDung::sua();
    }

    public static function canCreate(): bool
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

    public static function form(Schema $schema): Schema
    {
        return $schema->columns(1)->components([
            Section::make('Chương')->columns(3)->schema([
                TextInput::make('code')->label('Mã')->disabled()->dehydrated(false),
                TextInput::make('title_de')->label('Tên tiếng Đức')->required()->maxLength(200)->columnSpan(2),
                TextInput::make('title_en')->label('Tên tiếng Anh')->maxLength(200),
                TextInput::make('title_vi')->label('Tên tiếng Việt')->maxLength(200),
                TextInput::make('hours')->label('Số giờ')->integer()->minValue(0)->maxValue(255),
                QuyenNoiDung::oGoi(),
                // Lộ trình học đợt 1b: quản trị chọn chương mở hay khoá với gói Free
                Select::make('free_access')->label('Gói Free')->options(self::FREE)->placeholder('Theo mặc định của gói')
                    ->helperText('Mặc định: mở khi cấp của chương nằm trong quyền lợi của gói Free. Bộ bài tập, bài nghe, bài ngữ pháp của chương đi theo lựa chọn này. Gói Premium luôn mở.'),
                QuyenNoiDung::oTrangThai(),
            ]),
            Section::make('Phần và khối')->description('Chỉ xem. Nội dung đổi bằng cách nhập lại gói khoa-hoc.')->schema([
                TextEntry::make('cac_khoi')->hiddenLabel()->placeholder('Không có')
                    ->state(fn (?CourseChapter $record) => self::cacKhoiChu($record))
                    ->extraAttributes(['class' => 'whitespace-pre-line font-mono text-sm']),
            ]),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('code')->label('Mã')->searchable()->sortable(),
                TextColumn::make('level')->label('Cấp')->formatStateUsing(fn (int $state) => QuyenNoiDung::CAP[$state] ?? (string) $state),
                TextColumn::make('title_de')->label('Tên tiếng Đức')->searchable(),
                TextColumn::make('title_en')->label('Tên tiếng Anh')->placeholder('—'),
                TextColumn::make('hours')->label('Số giờ')->numeric()->placeholder('—'),
                TextColumn::make('mo_free')->label('Gói Free')->badge()
                    ->state(fn (CourseChapter $record) => self::nhanFree($record))
                    ->color(fn (string $state) => str_starts_with($state, 'Mở') ? 'success' : 'gray'),
                TextColumn::make('status')->label('Trạng thái')->badge()
                    ->formatStateUsing(fn (string $state) => QuyenNoiDung::TRANG_THAI[$state] ?? $state)
                    ->color(fn (string $state) => QuyenNoiDung::mauTrangThai($state)),
            ])
            ->filters([
                SelectFilter::make('level')->label('Cấp')->options(QuyenNoiDung::CAP),
                SelectFilter::make('status')->label('Trạng thái')->options(QuyenNoiDung::TRANG_THAI),
                SelectFilter::make('free_access')->label('Gói Free')->options([...self::FREE, 'mac-dinh' => 'Theo mặc định'])
                    ->query(fn (Builder $q, array $data) => match ($data['value'] ?? null) {
                        null, '' => $q,
                        'mac-dinh' => $q->whereNull('free_access'),
                        default => $q->where('free_access', (int) $data['value']),
                    }),
            ])
            ->toolbarActions([BulkActionGroup::make([
                self::datFree('mo-free', 'Mở với gói Free', 1),
                self::datFree('khoa-free', 'Khoá với gói Free', 0),
                self::datFree('mac-dinh-free', 'Theo mặc định của gói', null),
            ])])
            ->defaultSort('sort')
            ->recordActions([EditAction::make()]);
    }

    /** Lộ trình học đợt 1b: giá trị của free_access. */
    public const FREE = [1 => 'Mở', 0 => 'Khoá'];

    /** Kết quả thật với người Free: "Mở", "Khoá", kèm "(mặc định)" khi chưa chọn. */
    public static function nhanFree(CourseChapter $c): string
    {
        $nhan = KhoaHocChuong::khoa(once(fn () => Goi::goiFree()), (object) [
            'access_tier' => (int) $c->access_tier, 'level' => (int) $c->level, 'free_access' => $c->free_access,
        ]) ? 'Khoá' : 'Mở';

        return $c->free_access === null ? "{$nhan} (mặc định)" : $nhan;
    }

    /** Thao tác hàng loạt đặt free_access; ghi updated_by, updated_at và một dòng nhật ký. */
    public static function datFree(string $ten, string $nhan, ?int $giaTri): BulkAction
    {
        return BulkAction::make($ten)->label($nhan)
            ->visible(fn () => QuyenNoiDung::sua())
            ->requiresConfirmation()
            ->modalDescription(fn (Collection $records) => "{$nhan}: {$records->count()} chương đã chọn. Bộ bài tập, bài nghe, bài ngữ pháp của chương đi theo.")
            ->action(function (Collection $records) use ($giaTri): void {
                abort_unless(QuyenNoiDung::sua(), 403);
                $ids = $records->map(fn ($r) => (int) $r->getKey())->values()->all();
                DB::table('course_chapters')->whereIn('id', $ids)
                    ->update(['free_access' => $giaTri, 'updated_at' => now()->getTimestamp(), 'updated_by' => auth()->id()]);
                NhatKy::ghi('content.free_access', null, [], ['bang' => 'course_chapters', 'free_access' => $giaTri, 'ids' => $ids]);
                KhoaHocChuong::quenBoNho();
                Notification::make()->title('Đã đổi '.count($ids).' chương')->success()->send();
            })
            ->deselectRecordsAfterCompletion();
    }

    /** Mỗi khối một dòng: mã · loại · tên · bộ bài (số câu) hoặc bài ngữ pháp. */
    public static function cacKhoiChu(?CourseChapter $chuong): ?string
    {
        if ($chuong === null) {
            return null;
        }

        $khoi = DB::table('course_blocks')->where('chapter_id', $chuong->id)->whereNull('deleted_at')
            ->orderBy('section_id')->orderBy('sort')->get(['code', 'kind', 'title_de', 'exercise_set_id', 'grammar_lesson_id']);

        if ($khoi->isEmpty()) {
            return null;
        }

        $bo = DB::table('exercise_sets')->whereIn('id', $khoi->pluck('exercise_set_id')->filter()->all())->get(['id', 'slug', 'item_count'])->keyBy('id');
        $bai = DB::table('grammar_lessons')->whereIn('id', $khoi->pluck('grammar_lesson_id')->filter()->all())->pluck('slug', 'id');
        $dong = [];

        foreach ($khoi as $k) {
            $them = $k->exercise_set_id !== null && isset($bo[$k->exercise_set_id])
                ? " · bộ {$bo[$k->exercise_set_id]->slug} ({$bo[$k->exercise_set_id]->item_count} câu)"
                : ($k->grammar_lesson_id !== null && isset($bai[$k->grammar_lesson_id]) ? " · bài {$bai[$k->grammar_lesson_id]}" : '');
            $dong[] = "{$k->code} · {$k->kind} · {$k->title_de}{$them}";
        }

        return implode("\n", $dong);
    }

    public static function getPages(): array
    {
        return [
            'index' => ListChuongKhoaHocs::route('/'),
            'edit' => EditChuongKhoaHoc::route('/{record}/edit'),
        ];
    }
}
