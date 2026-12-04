<?php

namespace App\Filament\Resources\BaiNghes\Pages;

use App\Filament\Resources\BaiNghes\BaiNgheResource;
use App\Models\ListeningClip;
use App\Support\Nghe\BaiNghe;
use App\Support\Nghe\LoiThoai;
use Filament\Actions\DeleteAction;
use Filament\Resources\Pages\EditRecord;
use Illuminate\Database\Eloquent\Model;

class EditBaiNghe extends EditRecord
{
    use LuuBaiNghe;

    protected static string $resource = BaiNgheResource::class;

    protected function getHeaderActions(): array
    {
        return [$this->nutTaiSubtitle(), $this->nutAiChep(), DeleteAction::make()];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    protected function mutateFormDataBeforeFill(array $data): array
    {
        $bai = $this->getRecord();
        assert($bai instanceof ListeningClip);
        $data['transcript'] = LoiThoai::xuat(BaiNghe::cacCau($bai->id), (bool) $bai->timed);
        $data['video_url'] = $bai->video_id !== null ? 'https://www.youtube.com/watch?v='.$bai->video_id : null;

        return $data;
    }

    /** @param  array<string, mixed>  $data */
    protected function handleRecordUpdate(Model $record, array $data): Model
    {
        assert($record instanceof ListeningClip);
        [$cot, $loiThoai] = $this->tachDuLieu($data);

        return $this->luu($record, $cot, $loiThoai, $record->audio_path);
    }
}
