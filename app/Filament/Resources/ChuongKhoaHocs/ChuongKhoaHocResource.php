<?php

namespace App\Filament\Resources\ChuongKhoaHocs;

use App\Filament\QuyenNoiDung;
use App\Filament\Resources\ChuongKhoaHocs\Pages\EditChuongKhoaHoc;
use App\Filament\Resources\ChuongKhoaHocs\Pages\ListChuongKhoaHocs;
use App\Models\CourseChapter;
use BackedEnum;
use Filament\Actions\EditAction;
use Filament\Forms\Components\TextInput;
use Filament\Infolists\Components\TextEntry;
use Filament\Resources\Resource;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Filters\SelectFilter;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Model;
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
                TextColumn::make('status')->label('Trạng thái')->badge()
                    ->formatStateUsing(fn (string $state) => QuyenNoiDung::TRANG_THAI[$state] ?? $state)
                    ->color(fn (string $state) => QuyenNoiDung::mauTrangThai($state)),
            ])
            ->filters([
                SelectFilter::make('level')->label('Cấp')->options(QuyenNoiDung::CAP),
                SelectFilter::make('status')->label('Trạng thái')->options(QuyenNoiDung::TRANG_THAI),
            ])
            ->defaultSort('sort')
            ->recordActions([EditAction::make()]);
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
