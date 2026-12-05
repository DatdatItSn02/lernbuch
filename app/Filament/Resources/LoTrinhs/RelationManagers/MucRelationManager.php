<?php

namespace App\Filament\Resources\LoTrinhs\RelationManagers;

use App\Models\PathItem;
use App\Models\PathModule;
use App\Support\LoTrinh\LoTrinh;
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
 * Nội dung của một module lộ trình (G5 tuần 9): mỗi mục là một nội dung đã xuất bản của thư viện theo loại. Một nội dung
 * chỉ có một lần trong module; mỗi module tối đa 40 mục. Gỡ mục không xoá tiến độ của người học.
 */
class MucRelationManager extends RelationManager
{
    protected static string $relationship = 'muc';

    protected static ?string $title = 'Nội dung của module';

    protected static ?string $modelLabel = 'mục';

    public function form(Schema $schema): Schema
    {
        return $schema->columns(2)->components([
            Select::make('kind')->label('Loại')->options(LoTrinh::LOAI)->required()->live()
                ->afterStateUpdated(fn (Set $set) => $set('content_id', null)),
            Select::make('content_id')->label('Nội dung')->searchable()->required()
                ->options(fn (Get $get): array => filled($get('kind'))
                    ? LoTrinh::noiDung((string) $get('kind'))->orderBy(LoTrinh::cotTen((string) $get('kind')))->limit(1000)
                        ->pluck(LoTrinh::cotTen((string) $get('kind')), 'id')->all()
                    : [])
                ->rules([fn (Get $get, ?PathItem $record): Closure => function (string $attribute, mixed $value, Closure $fail) use ($get, $record): void {
                    $loi = self::kiemNoiDung((int) $this->getOwnerRecord()->getKey(), (string) $get('kind'), (int) $value, $record?->id);

                    if ($loi !== null) {
                        $fail($loi);
                    }
                }]),
            TextInput::make('sort')->label('Thứ tự')->integer()->required()->default(0)->minValue(-30000)->maxValue(30000),
        ]);
    }

    /** Nội dung phải thuộc đúng loại, còn xem được, và chưa có trong module. */
    public static function kiemNoiDung(int $moduleId, string $kind, int $contentId, ?int $truMuc): ?string
    {
        if (LoTrinh::tenMuc($kind, $contentId) === null) {
            return 'Nội dung không thuộc loại đã chọn hoặc chưa xuất bản.';
        }

        $trung = PathItem::query()->where('module_id', $moduleId)->where('kind', $kind)->where('content_id', $contentId)
            ->when($truMuc !== null, fn ($q) => $q->where('id', '!=', $truMuc))->exists();

        return $trung ? 'Nội dung này đã có trong module.' : null;
    }

    public function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('sort')->label('#')->sortable(),
                TextColumn::make('kind')->label('Loại')->formatStateUsing(fn (string $state) => LoTrinh::LOAI[$state] ?? $state),
                TextColumn::make('noi_dung')->label('Nội dung')
                    ->state(fn (PathItem $record): string => LoTrinh::tenMuc($record->kind, $record->content_id) ?? 'không còn dùng được'),
            ])
            ->defaultSort('sort')
            ->headerActions([
                CreateAction::make()
                    ->before(function (CreateAction $action): void {
                        /** @var PathModule $m */
                        $m = $this->getOwnerRecord();

                        if ($m->muc()->count() >= LoTrinh::MUC_TOI_DA) {
                            Notification::make()->title('Mỗi module tối đa 40 mục.')->danger()->send();
                            $action->halt();
                        }
                    }),
            ])
            ->recordActions([EditAction::make(), DeleteAction::make()]);
    }
}
