<?php

namespace App\Filament\Resources\BanDichs\Pages;

use App\Filament\Resources\BanDichs\BanDichResource;
use App\Models\BanDich;
use Filament\Actions\DeleteAction;
use Filament\Resources\Pages\EditRecord;

/** Sửa bản dịch: đổi chữ thì bản dịch tính là người sửa và đã duyệt. Chuỗi gốc không sửa ở đây. */
class EditBanDich extends EditRecord
{
    protected static string $resource = BanDichResource::class;

    protected function getHeaderActions(): array
    {
        return [
            DeleteAction::make()
                ->modalHeading('Xoá bản dịch này?')
                ->modalDescription('Chuỗi này sẽ hiện lại tiếng Việt cho tới lần dịch sau.'),
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    protected function mutateFormDataBeforeSave(array $data): array
    {
        /** @var BanDich $ban */
        $ban = $this->getRecord();
        $chu = trim((string) $data['text']);
        $ra = ['text' => $chu];

        if ($chu !== $ban->text) {
            $ra += ['origin' => 'human', 'reviewed_at' => now()->getTimestamp(), 'reviewed_by' => auth()->id()];
        }

        return $ra;
    }
}
