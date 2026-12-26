<?php

namespace App\Filament\Resources\LuotNhaps\Pages;

use App\Filament\Resources\LuotNhaps\LuotNhapResource;
use App\Filament\Resources\Nguons\NguonResource;
use App\Models\ContentImport;
use App\Models\ContentImportItem;
use App\Models\User;
use App\Support\AmThanh;
use App\Support\NhapNoiDung\GhiNhap;
use App\Support\NhapNoiDung\LuotNhap;
use Filament\Actions\Action;
use Filament\Forms\Components\Checkbox;
use Filament\Forms\Components\CheckboxList;
use Filament\Notifications\Notification;
use Filament\Resources\Pages\ViewRecord;
use Filament\Support\Icons\Heroicon;
use Illuminate\Auth\Access\AuthorizationException;
use InvalidArgumentException;

/** Một lượt nhập: số liệu, lỗi, các mục; nút Chọn mục, Duyệt, Nhập, Xuất bản, Hoàn tác theo trạng thái và quyền. */
class ViewLuotNhap extends ViewRecord
{
    protected static string $resource = LuotNhapResource::class;

    private function luot(): ContentImport
    {
        /** @var ContentImport $l */
        $l = $this->getRecord();

        return $l;
    }

    private function nhanVien(): User
    {
        /** @var User $u */
        $u = auth()->user();

        return $u;
    }

    private function co(string $quyen): bool
    {
        return $this->nhanVien()->can($quyen);
    }

    private function quyen(): string
    {
        return LuotNhap::quyenNguon($this->luot())['commercial_use'];
    }

    private function moTaDuyet(): string
    {
        $q = LuotNhap::quyenNguon($this->luot());
        $nguon = 'Nguồn: '.($q['ten'] !== '' ? $q['ten'] : 'chưa ghi').' · giấy phép: '.($q['license'] ?? 'chưa ghi').' · dùng để bán: '.(NguonResource::QUYEN[$q['commercial_use']] ?? $q['commercial_use']).'.';

        if ($q['commercial_use'] === 'forbidden') {
            return $nguon.' Nguồn này không được phép dùng: sửa Sổ giấy phép (trang Nguồn) hoặc đổi nguồn rồi tải lại.';
        }

        return 'Nhận '.LuotNhap::soMucNhan($this->luot()).' mục (thẻ, bài ngữ pháp, câu bài tập, động từ). '.$nguon.' Đánh dấu từng mục đã kiểm.';
    }

    private function lam(callable $viec, string $xong): void
    {
        try {
            $viec();
        } catch (InvalidArgumentException|AuthorizationException $e) {
            Notification::make()->title($e->getMessage())->danger()->send();

            return;
        }

        $l = $this->luot()->refresh();
        $loi = $l->status === 'failed' ? collect($l->errors ?? [])->last() : null;
        if ($loi !== null) {
            Notification::make()->title('Bước này hỏng, chưa ghi gì: '.($loi['message'] ?? ''))->danger()->send();
        } else {
            Notification::make()->title($xong)->success()->send();
        }

        $this->redirect(LuotNhapResource::getUrl('view', ['record' => $l]));
    }

    protected function getHeaderActions(): array
    {
        return [
            Action::make('chon')->label('Chọn mục')->icon(Heroicon::OutlinedListBullet)
                ->visible(fn () => LuotNhap::duocBam($this->luot(), 'chon') && $this->co('content.review'))
                ->modalHeading('Chọn mục nhận vào')
                ->modalDescription('Bỏ chọn mục không nhận. Chủ đề, chương, bộ bài tập đi theo mục dùng chúng.')
                ->fillForm(fn () => ['chon' => ContentImportItem::query()->where('import_id', $this->luot()->id)->whereIn('kind', GhiNhap::CHON_DUOC)
                    ->whereIn('action', ['create', 'update'])->where('selected', 1)->pluck('id')->all()])
                ->schema([
                    CheckboxList::make('chon')->label('Mục')->searchable()->bulkToggleable()
                        ->options(fn () => collect(LuotNhap::mucChonDuoc($this->luot()))->pluck('nhan', 'id')->all()),
                ])
                ->modalSubmitActionLabel('Lưu lựa chọn')
                ->action(fn (array $data) => $this->lam(fn () => LuotNhap::chonMuc($this->luot(), $this->nhanVien(), array_map('intval', $data['chon'] ?? [])), 'Đã lưu lựa chọn')),

            // Duyệt theo cổng (G3 tuần 8): ba mục kiểm bắt buộc; nguồn chưa rõ quyền thêm ô xác nhận; nguồn cấm dùng thì không có nút xác nhận
            Action::make('duyet')->label('Duyệt')->icon(Heroicon::OutlinedCheckBadge)
                ->visible(fn () => LuotNhap::duocBam($this->luot(), 'duyet') && $this->co('content.review'))
                ->modalHeading('Duyệt lượt nhập này?')
                ->modalDescription(fn () => $this->moTaDuyet())
                ->schema(fn () => $this->quyen() === 'forbidden' ? [] : [
                    Checkbox::make('ngon_ngu')->label('Ngôn ngữ: tiếng Đức, nghĩa, ví dụ đã đọc và đúng')->accepted(),
                    Checkbox::make('su_pham')->label('Sư phạm: đúng trình độ, có ví dụ, không trùng mục đang có')->accepted(),
                    Checkbox::make('giay_phep')->label('Giấy phép: nguồn ghi đúng và được phép dùng')->accepted(),
                    Checkbox::make('chi_du_kien')->label('Nguồn chưa rõ quyền: chỉ lấy dữ kiện, không chép nguyên văn')->accepted()
                        ->visible(fn () => $this->quyen() === 'unknown'),
                ])
                // Filament đưa tham số theo tên: phải là $action
                ->modalSubmitAction(fn (Action $action) => $this->quyen() === 'forbidden' ? false : $action)
                ->modalSubmitActionLabel('Duyệt ngay')
                ->action(fn (array $data) => $this->lam(fn () => LuotNhap::duyet($this->luot(), $this->nhanVien(), array_map(fn ($v) => $v === true, $data)), 'Đã duyệt')),

            Action::make('nhap')->label('Nhập')->icon(Heroicon::OutlinedArrowDownTray)
                ->visible(fn () => LuotNhap::duocBam($this->luot(), 'nhap') && $this->co('content.review'))
                ->requiresConfirmation()
                ->modalHeading('Nhập vào ở dạng nháp?')
                ->modalDescription('Mục mới vào ở dạng nháp, người học chưa thấy. Mục sửa chỉ áp dụng lúc xuất bản.')
                ->modalSubmitActionLabel('Nhập nháp')
                ->action(fn () => $this->lam(fn () => LuotNhap::nhap($this->luot(), $this->nhanVien()), 'Đã nhập ở dạng nháp')),

            Action::make('xuat_ban')->label('Xuất bản')->icon(Heroicon::OutlinedGlobeAlt)
                ->visible(fn () => LuotNhap::duocBam($this->luot(), 'xuat_ban') && $this->co('content.publish'))
                ->requiresConfirmation()
                ->modalHeading('Xuất bản lượt nhập này?')
                ->modalDescription(function () {
                    $thieu = count(LuotNhap::audio($this->luot())['thieu']);

                    return 'Người học sẽ thấy nội dung mới, các mục sửa được áp dụng.'
                        .($thieu > 0 ? " Còn {$thieu} từ chưa có audio: các từ này đọc bằng giọng có sẵn của máy người học cho tới khi chạy workflow ".AmThanh::workflow().'.' : ' Mọi từ mới đã có audio.');
                })
                ->modalSubmitActionLabel('Xuất bản ngay')
                ->action(fn () => $this->lam(fn () => LuotNhap::xuatBan($this->luot(), $this->nhanVien()), 'Đã xuất bản')),

            Action::make('hoan_tac')->label('Hoàn tác')->icon(Heroicon::OutlinedArrowUturnLeft)->color('danger')
                ->visible(fn () => LuotNhap::duocBam($this->luot(), 'hoan_tac') && $this->co($this->luot()->published_at !== null ? 'content.publish' : 'content.review'))
                ->requiresConfirmation()
                ->modalHeading('Hoàn tác cả lượt nhập?')
                ->modalDescription(fn () => $this->luot()->published_at !== null
                    ? 'Mục mới của lượt này chuyển sang lưu trữ (không xoá, vì có thể đã có người học); mục sửa trở về bản trước.'
                    : 'Các dòng nháp của lượt này bị xoá hẳn. Người học chưa thấy gì nên không ảnh hưởng ai.')
                ->modalSubmitActionLabel('Hoàn tác ngay')
                ->action(fn () => $this->lam(fn () => LuotNhap::hoanTac($this->luot(), $this->nhanVien()), 'Đã hoàn tác')),
        ];
    }
}
