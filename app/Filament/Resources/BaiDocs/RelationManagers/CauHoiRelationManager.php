<?php

namespace App\Filament\Resources\BaiDocs\RelationManagers;

use App\Filament\QuyenNoiDung;
use App\Models\ReadingQuestion;
use App\Models\ReadingText;
use App\Support\Doc\BaiDoc;
use Closure;
use Filament\Actions\CreateAction;
use Filament\Actions\DeleteAction;
use Filament\Actions\EditAction;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TagsInput;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Notifications\Notification;
use Filament\Resources\RelationManagers\RelationManager;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Schemas\Schema;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;

/**
 * Câu hỏi đọc hiểu của một bài (G5 tuần 5): tạo, sửa, xoá. Câu nháp (kể cả câu AI soạn) chỉ hiện cho người học sau khi
 * người có quyền xuất bản duyệt. Mỗi bài tối đa 20 câu (không kể câu đã xoá).
 */
class CauHoiRelationManager extends RelationManager
{
    protected static string $relationship = 'cauHoi';

    protected static ?string $title = 'Câu hỏi đọc hiểu';

    protected static ?string $modelLabel = 'câu hỏi';

    public function form(Schema $schema): Schema
    {
        return $schema->columns(2)->components([
            Select::make('kind')->label('Dạng')->options(ReadingQuestion::DANG)->required()->default('detail')->selectablePlaceholder(false),
            TextInput::make('sort')->label('Thứ tự')->integer()->required()->default(0)->minValue(-30000)->maxValue(30000),
            // Đức–Anh đợt 4: ghép, câu hỏi mở chỉ có ở bài nhập; tạo mới chỉ bốn loại cũ, sửa dòng ghép, mở thì khoá ô Loại
            Select::make('type')->label('Loại')->required()->default('choice')->selectablePlaceholder(false)->live()->columnSpanFull()
                ->options(fn (?ReadingQuestion $record) => self::laNhap($record) ? ReadingQuestion::LOAI : array_intersect_key(ReadingQuestion::LOAI, array_flip(ReadingQuestion::LOAI_TAY)))
                ->disabled(fn (?ReadingQuestion $record) => self::laNhap($record))->dehydrated(),
            Textarea::make('question')->label(fn (Get $get) => match ($get('type')) {
                'tfn' => 'Câu khẳng định', 'order' => 'Lời dẫn', 'gap' => 'Câu có chỗ trống', default => 'Câu hỏi',
            })->required()->rows(2)->maxLength(300)->columnSpanFull()
                ->default(fn (Get $get) => $get('type') === 'order' ? self::LOI_DAN_ORDER : null)
                ->helperText(fn (Get $get) => $get('type') === 'gap' ? 'Đánh dấu chỗ trống bằng ba gạch dưới: ___' : null)
                ->rules([self::luatDang('question')]),
            TextInput::make('answer')->label(fn (Get $get) => $get('type') === 'gap' ? 'Từ đúng' : 'Đáp án đúng')->maxLength(200)->columnSpanFull()
                ->visible(fn (Get $get) => in_array($get('type'), ['choice', 'gap', null], true))
                ->required(fn (Get $get) => in_array($get('type'), ['choice', 'gap', null], true))
                ->rules([self::luatDang('answer')]),
            Select::make('answer_tfn')->label('Đáp án đúng')->options(self::NHAN_TFN)->columnSpanFull()
                ->visible(fn (Get $get) => $get('type') === 'tfn')->required(fn (Get $get) => $get('type') === 'tfn'),
            TagsInput::make('distractors')->label('Lựa chọn sai (1 đến 3)')->columnSpanFull()
                ->visible(fn (Get $get) => in_array($get('type'), ['choice', null], true))
                ->required(fn (Get $get) => in_array($get('type'), ['choice', null], true))
                ->rules([fn (Get $get): Closure => function (string $attribute, mixed $value, Closure $fail) use ($get): void {
                    if (! in_array($get('type'), ['choice', null], true)) {
                        return;
                    }
                    $loi = self::kiemLuaChonSai((string) $get('answer'), is_array($value) ? $value : []);

                    if ($loi !== null) {
                        $fail($loi);
                    }
                }]),
            Textarea::make('items_order')->label('Các câu theo đúng thứ tự (mỗi dòng một câu, 3 đến 8 câu)')->rows(6)->columnSpanFull()
                ->visible(fn (Get $get) => $get('type') === 'order')->required(fn (Get $get) => $get('type') === 'order')
                ->rules([self::luatDang('items')]),
            TagsInput::make('items_gap')->label('Đáp án khác cũng nhận (tối đa 5)')->columnSpanFull()
                ->visible(fn (Get $get) => $get('type') === 'gap')
                ->rules([self::luatDang('items')]),
            TextInput::make('evidence')->label('Câu chứng minh trong bài')->maxLength(700)->columnSpanFull(),
            Textarea::make('extra_hien')->label('Dữ liệu riêng (nhập bằng lệnh, chỉ đọc)')->rows(8)->columnSpanFull()->disabled()->dehydrated(false)
                ->visible(fn (Get $get) => filled($get('extra_hien'))),
            QuyenNoiDung::oTrangThai()->default('draft'),
        ]);
    }

    /** Câu ghép, câu hỏi mở (chỉ có ở bài nhập): không đổi loại được. */
    private static function laNhap(?ReadingQuestion $record): bool
    {
        return $record !== null && in_array($record->type, ['match', 'open'], true);
    }

    /** Lời dẫn mặc định của câu sắp xếp. */
    public const LOI_DAN_ORDER = 'Bringen Sie die Sätze in die richtige Reihenfolge.';

    /** Nhãn ba đáp án của câu Đúng / Sai / Không có trong bài. */
    public const NHAN_TFN = ['richtig' => 'Đúng (richtig)', 'falsch' => 'Sai (falsch)', 'nicht' => 'Không có trong bài (nicht im Text)'];

    /**
     * Dữ liệu form (có ô phụ answer_tfn, items_order, items_gap) đổi thành cột của reading_questions.
     *
     * @param  array<string, mixed>  $d
     * @return array<string, mixed>
     */
    public static function veCot(array $d): array
    {
        $loai = is_string($d['type'] ?? null) ? $d['type'] : 'choice';
        $dong = fn (mixed $chu): array => array_values(array_filter(array_map('trim', preg_split('/\R/u', (string) $chu) ?: []), fn (string $v) => $v !== ''));

        if ($loai === 'tfn') {
            $d['answer'] = (string) ($d['answer_tfn'] ?? '');
        }
        if ($loai === 'order') {
            $d['answer'] = '';
            $d['items'] = $dong($d['items_order'] ?? '');
        } elseif ($loai === 'gap') {
            $d['items'] = array_values((array) ($d['items_gap'] ?? []));
        } else {
            $d['items'] = null;
        }
        if ($loai !== 'choice') {
            $d['distractors'] = [];
        }
        unset($d['answer_tfn'], $d['items_order'], $d['items_gap'], $d['extra_hien']);

        return $d;
    }

    /**
     * Cột của câu đổi thành dữ liệu form (điền ô phụ).
     *
     * @param  array<string, mixed>  $d
     * @return array<string, mixed>
     */
    public static function veForm(array $d): array
    {
        $loai = is_string($d['type'] ?? null) ? $d['type'] : 'choice';
        $muc = is_array($d['items'] ?? null) ? $d['items'] : [];

        $extra = is_array($d['extra'] ?? null) ? $d['extra'] : (is_string($d['extra'] ?? null) ? json_decode($d['extra'], true) : null);

        return [...$d, 'type' => $loai, 'answer_tfn' => $loai === 'tfn' ? ($d['answer'] ?? null) : null,
            'extra_hien' => is_array($extra) && $extra !== [] ? json_encode($extra, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) : null,
            'items_order' => $loai === 'order' ? implode("\n", $muc) : null, 'items_gap' => $loai === 'gap' ? $muc : []];
    }

    /** Luật của một ô theo ReadingQuestion::loiDang (đọc cả form). */
    private static function luatDang(string $o): Closure
    {
        return fn (Get $get): Closure => function (string $attribute, mixed $value, Closure $fail) use ($get, $o): void {
            $d = self::veCot(['type' => $get('type'), 'question' => $get('question'), 'answer' => $get('answer'), 'answer_tfn' => $get('answer_tfn'),
                'distractors' => $get('distractors'), 'items_order' => $get('items_order'), 'items_gap' => $get('items_gap'),
                'extra' => json_decode((string) $get('extra_hien'), true)]);
            $loi = ReadingQuestion::loiDang($d);

            // Lỗi lựa chọn sai đã có luật riêng ở ô distractors
            if (isset($loi[$o]) && $o !== 'distractors') {
                $fail($loi[$o]);
            }
        };
    }

    /**
     * 1 đến 3 lựa chọn sai, mỗi cái tối đa 200 ký tự, không trùng nhau, không trùng đáp án đúng (so sau trim, không kể hoa thường).
     *
     * @param  array<int|string, mixed>  $sai
     */
    public static function kiemLuaChonSai(string $dapAn, array $sai): ?string
    {
        $sai = array_values(array_filter(array_map(fn ($v) => trim((string) $v), $sai), fn (string $v) => $v !== ''));

        if ($sai === [] || count($sai) > 3) {
            return 'Cần 1 đến 3 lựa chọn sai.';
        }

        foreach ($sai as $v) {
            if (mb_strlen($v) > 200) {
                return 'Mỗi lựa chọn sai tối đa 200 ký tự.';
            }
        }

        $thuong = array_map(fn (string $v) => mb_strtolower($v), $sai);

        if (count(array_unique($thuong)) !== count($thuong)) {
            return 'Các lựa chọn sai không được trùng nhau.';
        }

        if (in_array(mb_strtolower(trim($dapAn)), $thuong, true)) {
            return 'Lựa chọn sai không được trùng đáp án đúng.';
        }

        return null;
    }

    public function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('sort')->label('#')->sortable(),
                TextColumn::make('question')->label('Câu hỏi')->limit(80)->searchable()
                    ->description(fn (ReadingQuestion $record) => $record->origin === 'ai' && $record->status !== 'published' ? 'AI, chưa duyệt' : null),
                TextColumn::make('type')->label('Loại')->formatStateUsing(fn (string $state) => ReadingQuestion::LOAI[$state] ?? $state),
                TextColumn::make('kind')->label('Dạng')->formatStateUsing(fn (string $state) => ReadingQuestion::DANG[$state] ?? $state),
                TextColumn::make('answer')->label('Đáp án đúng')->limit(40),
                TextColumn::make('origin')->label('Gốc')->formatStateUsing(fn (string $state) => ReadingQuestion::GOC[$state] ?? $state),
                TextColumn::make('status')->label('Trạng thái')->badge()
                    ->formatStateUsing(fn (string $state) => QuyenNoiDung::TRANG_THAI[$state] ?? $state)
                    ->color(fn (string $state) => QuyenNoiDung::mauTrangThai($state)),
            ])
            ->defaultSort('sort')
            ->headerActions([
                CreateAction::make()
                    ->mutateDataUsing(fn (array $data): array => ['origin' => 'manual', 'status' => $data['status'] ?? 'draft', ...self::veCot($data)])
                    ->before(function (CreateAction $action): void {
                        /** @var ReadingText $bai */
                        $bai = $this->getOwnerRecord();

                        if ($bai->cauHoi()->count() >= BaiDoc::CAU_HOI_TOI_DA) {
                            Notification::make()->title('Mỗi bài tối đa 20 câu hỏi.')->danger()->send();
                            $action->halt();
                        }
                    }),
            ])
            ->recordActions([
                EditAction::make()
                    ->mutateRecordDataUsing(fn (array $data): array => self::veForm($data))
                    ->mutateDataUsing(fn (array $data): array => self::veCot($data)),
                DeleteAction::make(),
            ]);
    }
}
