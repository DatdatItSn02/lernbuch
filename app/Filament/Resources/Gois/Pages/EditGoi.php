<?php

namespace App\Filament\Resources\Gois\Pages;

use App\Filament\Resources\Gois\GoiResource;
use App\Models\Plan;
use App\Support\Goi\SuaGoi;
use Filament\Resources\Pages\EditRecord;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class EditGoi extends EditRecord
{
    protected static string $resource = GoiResource::class;

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    protected function mutateFormDataBeforeFill(array $data): array
    {
        $goi = $this->getRecord();
        assert($goi instanceof Plan);

        return $data + SuaGoi::choForm($goi);
    }

    /** @param  array<string, mixed>  $data */
    protected function handleRecordUpdate(Model $record, array $data): Model
    {
        assert($record instanceof Plan);
        $quyenLoi = array_filter($data, fn ($k) => str_starts_with((string) $k, SuaGoi::TIEN_TO), ARRAY_FILTER_USE_KEY);
        $cot = array_diff_key($data, $quyenLoi);

        DB::transaction(function () use ($record, $cot, $quyenLoi): void {
            $record->update($cot);
            SuaGoi::luu($record, $quyenLoi, (int) auth()->id());
        });

        return $record;
    }
}
