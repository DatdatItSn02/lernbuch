<?php

namespace App\Filament\Resources\GiaiThichAis\Pages;

use App\Filament\Resources\GiaiThichAis\GiaiThichAiResource;
use App\Models\CardAiExplanation;
use App\Support\Ai\KhuonAi;
use Filament\Actions\Action;
use Filament\Actions\DeleteAction;
use Filament\Notifications\Notification;
use Filament\Resources\Pages\EditRecord;
use Filament\Support\Exceptions\Halt;

/** Sửa lời giải thích AI: bốn phần của cột content thành bốn ô; đổi chữ thì tính là người sửa đã duyệt. */
class EditGiaiThichAi extends EditRecord
{
    protected static string $resource = GiaiThichAiResource::class;

    protected function getHeaderActions(): array
    {
        return [
            Action::make('duyet')->label('Duyệt')
                ->visible(fn () => $this->dong()->reviewed_at === null)
                ->action(fn () => GiaiThichAiResource::duyet($this->dong())),
            DeleteAction::make()->modalHeading('Xoá lời giải thích này?')->modalDescription(GiaiThichAiResource::LOI_XOA),
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    protected function mutateFormDataBeforeFill(array $data): array
    {
        return $this->dong()->content + ['meaning' => '', 'usage' => '', 'examples' => [], 'common_mistakes' => []];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    protected function mutateFormDataBeforeSave(array $data): array
    {
        $mang = fn (string $o): array => is_array($data[$o] ?? null) ? array_values($data[$o]) : [];
        // Cùng khuôn với câu trả lời của AI, để bản đã sửa luôn đọc lại được
        $moi = KhuonAi::doc('word', json_encode([
            'meaning' => trim((string) $data['meaning']),
            'usage' => trim((string) ($data['usage'] ?? '')),
            'examples' => array_map(fn (array $v): array => ['de' => trim((string) $v['de']), 'vi' => trim((string) $v['vi'])], $mang('examples')),
            'common_mistakes' => array_map(fn (mixed $l): string => trim((string) $l), $mang('common_mistakes')),
        ], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));

        if ($moi === null) {
            Notification::make()->title('Chưa lưu: có ô còn trống hoặc quá dài')->danger()->send();

            throw new Halt;
        }

        // MySQL xếp lại khoá của cột JSON: so nội dung (==), không so thứ tự khoá
        if ($moi == $this->dong()->content) {
            return [];
        }

        return ['content' => $moi, 'reviewed_at' => now()->getTimestamp(), 'reviewed_by' => auth()->id()];
    }

    private function dong(): CardAiExplanation
    {
        /** @var CardAiExplanation $d */
        $d = $this->getRecord();

        return $d;
    }
}
