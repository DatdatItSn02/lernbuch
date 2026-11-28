<?php

namespace App\Filament\Resources\LuotNhaps\Pages;

use App\Filament\Resources\LuotNhaps\LuotNhapResource;
use App\Models\User;
use App\Support\NhapNoiDung\KiemTep;
use App\Support\NhapNoiDung\LuotNhap;
use Filament\Actions\Action;
use Filament\Forms\Components\FileUpload;
use Filament\Resources\Pages\CreateRecord;
use Filament\Schemas\Schema;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;
use Livewire\Features\SupportFileUploads\TemporaryUploadedFile;

/** Tải một file lernbuch-import lên: kiểm tra và chạy thử ngay, rồi sang trang xem của lượt. */
class CreateLuotNhap extends CreateRecord
{
    protected static string $resource = LuotNhapResource::class;

    protected static ?string $title = 'Tải file nhập lên';

    protected static bool $canCreateAnother = false;

    public function form(Schema $schema): Schema
    {
        return $schema->components([
            FileUpload::make('tep')->label('File nhập (.json, tối đa 2 MB)')
                ->helperText('File lernbuch-import phiên bản 1, soạn theo import/huong-dan-claude.md. Mỗi file một chương, khoảng 300 thẻ.')
                ->storeFiles(false)->maxSize(2048)->required()->columnSpanFull(),
        ]);
    }

    protected function getCreateFormAction(): Action
    {
        return parent::getCreateFormAction()->label('Kiểm tra và chạy thử');
    }

    /** @param array<string, mixed> $data */
    protected function handleRecordCreation(array $data): Model
    {
        $tep = is_array($data['tep']) ? reset($data['tep']) : $data['tep'];
        $loi = fn (string $chu) => ValidationException::withMessages(['data.tep' => $chu]);

        if (! $tep instanceof TemporaryUploadedFile) {
            throw $loi('Chưa chọn file.');
        }

        $ten = $tep->getClientOriginalName();

        if (strtolower(pathinfo($ten, PATHINFO_EXTENSION)) !== 'json') {
            throw $loi('File phải có đuôi .json.');
        }

        $chu = (string) $tep->get();
        $doc = KiemTep::doc($chu);

        if ($doc['errors'] !== []) {
            throw $loi($doc['errors'][0]['message']);
        }

        /** @var User $nguoi */
        $nguoi = auth()->user();

        try {
            return LuotNhap::taiLen($nguoi, $ten, $chu);
        } catch (InvalidArgumentException $e) {
            throw $loi($e->getMessage());
        }
    }

    protected function getRedirectUrl(): string
    {
        return LuotNhapResource::getUrl('view', ['record' => $this->getRecord()]);
    }
}
