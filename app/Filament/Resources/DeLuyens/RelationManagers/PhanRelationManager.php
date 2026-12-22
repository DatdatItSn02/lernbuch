<?php

namespace App\Filament\Resources\DeLuyens\RelationManagers;

use App\Models\ExamPart;
use App\Models\ExamSet;
use App\Support\De\DeLuyen;
use Closure;
use Filament\Actions\CreateAction;
use Filament\Actions\DeleteAction;
use Filament\Actions\EditAction;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Notifications\Notification;
use Filament\Resources\RelationManagers\RelationManager;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Schemas\Components\Utilities\Set;
use Filament\Schemas\Schema;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;

/**
 * Các phần của một đề luyện (G5 tuần 8): mỗi phần là một nội dung đã xuất bản của thư viện theo kỹ năng, kèm điểm tối đa.
 * Một nội dung chỉ có một lần trong đề; mỗi đề tối đa 16 phần.
 */
class PhanRelationManager extends RelationManager
{
    protected static string $relationship = 'phan';

    protected static ?string $title = 'Các phần của đề';

    protected static ?string $modelLabel = 'phần';

    public function form(Schema $schema): Schema
    {
        return $schema->columns(2)->components([
            Select::make('skill')->label('Kỹ năng')->options(DeLuyen::KY_NANG)->required()->live()
                ->afterStateUpdated(fn (Set $set) => $set('content_id', null)),
            Select::make('content_id')->label('Nội dung')->searchable()->required()
                ->options(fn (Get $get): array => filled($get('skill'))
                    ? DeLuyen::noiDung((string) $get('skill'))->orderBy('title')->limit(500)->pluck('title', 'id')->all()
                    : [])
                ->rules([fn (Get $get, ?ExamPart $record): Closure => function (string $attribute, mixed $value, Closure $fail) use ($get, $record): void {
                    $loi = self::kiemNoiDung((int) $this->getOwnerRecord()->getKey(), (string) $get('skill'), (int) $value, $record?->id);

                    if ($loi !== null) {
                        $fail($loi);
                    }
                }]),
            TextInput::make('points')->label('Điểm tối đa')->integer()->required()->default(25)
                ->minValue(DeLuyen::DIEM_MIN)->maxValue(DeLuyen::DIEM_MAX),
            TextInput::make('sort')->label('Thứ tự')->integer()->required()->default(0)->minValue(-30000)->maxValue(30000),
            TextInput::make('title')->label('Tên phần (không bắt buộc)')->maxLength(160)->columnSpanFull(),
        ]);
    }

    /** Nội dung phải thuộc đúng kỹ năng, xem được, và chưa có trong đề. */
    public static function kiemNoiDung(int $setId, string $skill, int $contentId, ?int $truPhan): ?string
    {
        if (! array_key_exists($skill, DeLuyen::KY_NANG) || ! DeLuyen::noiDung($skill)->where('id', $contentId)->exists()) {
            return 'Nội dung không thuộc kỹ năng đã chọn hoặc chưa xuất bản.';
        }

        $trung = ExamPart::query()->where('set_id', $setId)->where('skill', $skill)->where('content_id', $contentId)
            ->when($truPhan !== null, fn ($q) => $q->where('id', '!=', $truPhan))->exists();

        return $trung ? 'Nội dung này đã có trong đề.' : null;
    }

    public function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('sort')->label('#')->sortable(),
                TextColumn::make('skill')->label('Kỹ năng')->formatStateUsing(fn (string $state) => DeLuyen::KY_NANG[$state] ?? $state),
                TextColumn::make('noi_dung')->label('Nội dung')->state(fn (ExamPart $record): string => (string) (DeLuyen::noiDung($record->skill)
                    ->where('id', $record->content_id)->value('title') ?? 'không còn dùng được')),
                TextColumn::make('title')->label('Tên phần')->placeholder('—'),
                TextColumn::make('points')->label('Điểm'),
            ])
            ->defaultSort('sort')
            ->headerActions([
                CreateAction::make()
                    ->before(function (CreateAction $action): void {
                        /** @var ExamSet $de */
                        $de = $this->getOwnerRecord();

                        if ($de->phan()->count() >= DeLuyen::PHAN_TOI_DA) {
                            Notification::make()->title('Mỗi đề tối đa '.DeLuyen::PHAN_TOI_DA.' phần.')->danger()->send();
                            $action->halt();
                        }
                    }),
            ])
            ->recordActions([EditAction::make(), DeleteAction::make()]);
    }
}
