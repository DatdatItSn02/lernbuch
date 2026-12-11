<?php

namespace App\Filament\Resources\AnhNgays\Pages;

use App\Filament\Resources\AnhNgays\AnhNgayResource;
use App\Models\DailyPhoto;
use Filament\Resources\Pages\CreateRecord;
use Illuminate\Database\Eloquent\Model;

class CreateAnhNgay extends CreateRecord
{
    use LuuAnhNgay;

    protected static string $resource = AnhNgayResource::class;

    /** @param  array<string, mixed>  $data */
    protected function handleRecordCreation(array $data): Model
    {
        [$cot, $tu, $tam] = $this->tachDuLieu($data);

        return $this->luu(new DailyPhoto, $cot, $tu, $tam);
    }
}
