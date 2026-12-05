<?php

namespace App\Filament\Resources\BaiNghes\RelationManagers;

use App\Filament\QuyenNoiDung;
use App\Filament\Resources\BaiDocs\RelationManagers\CauHoiRelationManager;
use App\Models\ListeningClip;
use App\Models\ListeningQuestion;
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
 * Câu hỏi nghe hiểu của một bài nghe thư viện (G5 tuần 8): tạo, sửa, xoá. Câu nháp chỉ hiện cho người học sau khi người có
 * quyền xuất bản duyệt. Mỗi bài tối đa 20 câu (không kể câu đã xoá). Không có AI soạn.
 */
class CauHoiNgheRelationManager extends RelationManager
{
    protected static string $relationship = 'cauHoi';

    protected static ?string $title = 'Câu hỏi nghe hiểu';

    protected static ?string $modelLabel = 'câu hỏi';

    public function form(Schema $schema): Schema
    {
        return $schema->columns(2)->components([
            Select::make('kind')->label('Dạng')->options(ListeningQuestion::DANG)->required()->default('detail')->selectablePlaceholder(false),
            TextInput::make('sort')->label('Thứ tự')->integer()->required()->default(0)->minValue(-30000)->maxValue(30000),
            Textarea::make('question')->label('Câu hỏi')->required()->rows(2)->maxLength(300)->columnSpanFull(),
            TextInput::make('answer')->label('Đáp án đúng')->required()->maxLength(200)->columnSpanFull(),
            TagsInput::make('distractors')->label('Lựa chọn sai (1 đến 3)')->required()->columnSpanFull()
                ->rules([fn (Get $get): Closure => function (string $attribute, mixed $value, Closure $fail) use ($get): void {
                    $loi = CauHoiRelationManager::kiemLuaChonSai((string) $get('answer'), is_array($value) ? $value : []);

                    if ($loi !== null) {
                        $fail($loi);
                    }
                }]),
            TextInput::make('evidence')->label('Câu chứng minh trong lời thoại')->maxLength(300)->columnSpanFull(),
            QuyenNoiDung::oTrangThai()->default('draft'),
        ]);
    }

    public function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('sort')->label('#')->sortable(),
                TextColumn::make('question')->label('Câu hỏi')->limit(80)->searchable(),
                TextColumn::make('kind')->label('Dạng')->formatStateUsing(fn (string $state) => ListeningQuestion::DANG[$state] ?? $state),
                TextColumn::make('answer')->label('Đáp án đúng')->limit(40),
                TextColumn::make('status')->label('Trạng thái')->badge()
                    ->formatStateUsing(fn (string $state) => QuyenNoiDung::TRANG_THAI[$state] ?? $state)
                    ->color(fn (string $state) => QuyenNoiDung::mauTrangThai($state)),
            ])
            ->defaultSort('sort')
            ->headerActions([
                CreateAction::make()
                    ->mutateDataUsing(fn (array $data): array => ['origin' => 'manual', 'status' => $data['status'] ?? 'draft', ...$data])
                    ->before(function (CreateAction $action): void {
                        /** @var ListeningClip $bai */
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
