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
            Textarea::make('question')->label('Câu hỏi')->required()->rows(2)->maxLength(300)->columnSpanFull(),
            TextInput::make('answer')->label('Đáp án đúng')->required()->maxLength(200)->columnSpanFull(),
            TagsInput::make('distractors')->label('Lựa chọn sai (1 đến 3)')->required()->columnSpanFull()
                ->rules([fn (Get $get): Closure => function (string $attribute, mixed $value, Closure $fail) use ($get): void {
                    $loi = self::kiemLuaChonSai((string) $get('answer'), is_array($value) ? $value : []);

                    if ($loi !== null) {
                        $fail($loi);
                    }
                }]),
            TextInput::make('evidence')->label('Câu chứng minh trong bài')->maxLength(300)->columnSpanFull(),
            QuyenNoiDung::oTrangThai()->default('draft'),
        ]);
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
                    ->mutateDataUsing(fn (array $data): array => ['origin' => 'manual', 'status' => $data['status'] ?? 'draft', ...$data])
                    ->before(function (CreateAction $action): void {
                        /** @var ReadingText $bai */
                        $bai = $this->getOwnerRecord();

                        if ($bai->cauHoi()->count() >= BaiDoc::CAU_HOI_TOI_DA) {
                            Notification::make()->title('Mỗi bài tối đa 20 câu hỏi.')->danger()->send();
                            $action->halt();
                        }
                    }),
            ])
            ->recordActions([EditAction::make(), DeleteAction::make()]);
    }
}
