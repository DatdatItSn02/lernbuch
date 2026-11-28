<?php

namespace App\Filament\Pages;

use App\Support\HoTro\TroGiup;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Notifications\Notification;
use Filament\Pages\Page;
use Filament\Schemas\Components\Actions;
use Filament\Schemas\Components\EmbeddedSchema;
use Filament\Schemas\Components\Form;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use InvalidArgumentException;
use UnitEnum;

/**
 * Câu hỏi thường gặp (trang Trợ giúp của app): sửa, thêm, bớt, kéo đổi thứ tự. Cần quyền content.edit; mỗi lần lưu ghi nhật ký
 * (chỉ ghi số câu trước và sau).
 *
 * @property-read Schema $form
 */
class TrangTroGiup extends Page
{
    protected static ?string $slug = 'tro-giup';

    protected static ?string $title = 'Câu hỏi thường gặp';

    protected static ?string $navigationLabel = 'Câu hỏi thường gặp';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedQuestionMarkCircle;

    protected static string|UnitEnum|null $navigationGroup = 'Nội dung';

    protected static ?int $navigationSort = 50;

    /** @var array<string, mixed>|null */
    public ?array $data = [];

    public static function canAccess(): bool
    {
        return auth()->user()?->can('content.edit') ?? false;
    }

    public function mount(): void
    {
        TroGiup::napMau();
        $p = TroGiup::trang('vi');
        $this->form->fill(['cau' => $p !== null ? TroGiup::cacCau($p) : []]);
    }

    public function form(Schema $schema): Schema
    {
        return $schema->statePath('data')->components([
            Repeater::make('cau')->label('Các câu hỏi')
                ->schema([
                    TextInput::make('q')->label('Câu hỏi')->required()->maxLength(TroGiup::HOI_TOI_DA),
                    Textarea::make('a')->label('Trả lời')->required()->maxLength(TroGiup::DAP_TOI_DA)->rows(4),
                ])
                ->minItems(TroGiup::TOI_THIEU)
                ->maxItems(TroGiup::TOI_DA)
                ->reorderable()
                ->addActionLabel('Thêm câu hỏi')
                ->itemLabel(fn (array $state): ?string => is_string($state['q'] ?? null) ? $state['q'] : null),
        ]);
    }

    public function content(Schema $schema): Schema
    {
        return $schema->components([
            Form::make([EmbeddedSchema::make('form')])
                ->id('form')
                ->livewireSubmitHandler('save')
                ->footer([
                    Actions::make([Action::make('save')->label('Lưu')->submit('save')->keyBindings(['mod+s'])]),
                ]),
        ]);
    }

    public function save(): void
    {
        abort_unless(static::canAccess(), 403);

        /** @var array{cau?: array<mixed>} $data */
        $data = $this->form->getState();
        $cau = array_map(fn ($c) => ['q' => is_array($c) ? (string) ($c['q'] ?? '') : '', 'a' => is_array($c) ? (string) ($c['a'] ?? '') : ''], array_values($data['cau'] ?? []));
        $nguoi = auth()->id();

        try {
            TroGiup::luu($cau, $nguoi !== null ? (int) $nguoi : null);
        } catch (InvalidArgumentException $e) {
            Notification::make()->danger()->title($e->getMessage())->send();

            return;
        }

        Notification::make()->success()->title('Đã lưu')->send();
    }
}
