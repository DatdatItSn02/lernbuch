<?php

namespace App\Filament\Resources\AnhNgays\Pages;

use App\Filament\Resources\AnhNgays\AnhNgayResource;
use App\Models\DailyPhoto;
use App\Models\DailyPhotoWord;
use Filament\Actions\DeleteAction;
use Filament\Resources\Pages\EditRecord;
use Illuminate\Database\Eloquent\Model;

class EditAnhNgay extends EditRecord
{
    use LuuAnhNgay;

    protected static string $resource = AnhNgayResource::class;

    protected function getHeaderActions(): array
    {
        return [DeleteAction::make()];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    protected function mutateFormDataBeforeFill(array $data): array
    {
        $anh = $this->getRecord();
        assert($anh instanceof DailyPhoto);
        $data['tu'] = $anh->tu()->get()->map(fn (DailyPhotoWord $w) => [
            'front' => $w->front, 'meaning_vi' => $w->meaning_vi, 'meaning_en' => $w->meaning_en, 'x' => $w->x, 'y' => $w->y,
            'label_x' => $w->label_x, 'label_y' => $w->label_y, 'is_main' => $w->is_main,
        ])->all();

        return $data;
    }

    /** @param  array<string, mixed>  $data */
    protected function handleRecordUpdate(Model $record, array $data): Model
    {
        assert($record instanceof DailyPhoto);
        [$cot, $tu, $tam] = $this->tachDuLieu($data);

        return $this->luu($record, $cot, $tu, $tam);
    }
}
