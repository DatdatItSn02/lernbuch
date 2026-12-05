<?php

namespace App\Filament\Resources\BaiDocs\Pages;

use App\Filament\QuyenNoiDung;
use App\Filament\Resources\BaiDocs\BaiDocResource;
use App\Models\ReadingText;
use App\Support\Ai\CaiDatAi;
use App\Support\Doc\SoanCauHoi;
use Filament\Actions\Action;
use Filament\Actions\DeleteAction;
use Filament\Notifications\Notification;
use Filament\Resources\Pages\EditRecord;

class EditBaiDoc extends EditRecord
{
    protected static string $resource = BaiDocResource::class;

    protected function getHeaderActions(): array
    {
        return [
            Action::make('soanCauHoi')
                ->label('AI soạn câu hỏi nháp')
                ->color('gray')
                ->visible(fn (): bool => QuyenNoiDung::sua())
                ->requiresConfirmation()
                ->modalHeading('AI soạn câu hỏi nháp?')
                ->modalDescription(fn (): string => 'Nội dung bài sẽ được gửi cho Gemini để soạn tối đa '.SoanCauHoi::MOI_LAN.' câu hỏi nháp. Câu nháp chỉ hiện cho người học sau khi được duyệt.'
                    .(CaiDatAi::tatCa()['paid_tier'] ? '' : ' Lernbuch đang dùng bậc miễn phí của Gemini: Google có thể dùng nội dung gửi lên để cải thiện sản phẩm. Chỉ dùng cho bài bạn được phép gửi.'))
                ->modalSubmitActionLabel('Soạn')
                ->action(function (): void {
                    /** @var ReadingText $bai */
                    $bai = $this->getRecord();
                    $kq = SoanCauHoi::soan($bai);

                    if ($kq['loi'] !== null) {
                        Notification::make()->title($kq['loi'])->danger()->send();

                        return;
                    }

                    Notification::make()->title("Đã thêm {$kq['them']} câu nháp".($kq['bo'] > 0 ? " (bỏ {$kq['bo']} câu không dùng được)" : '').'.')->success()->send();
                    $this->dispatch('$refresh');
                }),
            DeleteAction::make(),
        ];
    }
}
