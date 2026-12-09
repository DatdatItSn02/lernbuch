<?php

namespace App\Filament\Pages;

use App\Filament\Resources\Gois\GoiResource;
use App\Models\Role;
use App\Models\User;
use App\Support\Goi\BaoMoBan;
use App\Support\QuanTri\MoDuChucNang;
use App\Support\ThanhToan\MaGiamGia;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Forms\Components\TextInput;
use Filament\Notifications\Notification;
use Filament\Pages\Page;
use Filament\Support\Icons\Heroicon;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Validation\ValidationException;
use UnitEnum;

/**
 * Mở đủ chức năng (G4 tuần 1, cổng mở bán): trạng thái công tắc, ngày dự định tắt, điều kiện tắt, báo trước và quà cho người
 * beta, xem trước nếu tắt. Xem: plans.manage; đổi: quản trị cao nhất. Nút tắt chỉ hiện khi đủ điều kiện (MoDuChucNang::dieuKienTat).
 */
class TrangMoDuChucNang extends Page
{
    protected static ?string $slug = 'mo-du-chuc-nang';

    protected static ?string $title = 'Mở đủ chức năng';

    protected static ?string $navigationLabel = 'Mở đủ chức năng';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedLockOpen;

    protected static string|UnitEnum|null $navigationGroup = 'Hệ thống';

    protected static ?int $navigationSort = 21;

    protected string $view = 'filament.pages.mo-du-chuc-nang';

    public static function canAccess(): bool
    {
        return auth()->user()?->can('plans.manage') ?? false;
    }

    public static function doiDuoc(): bool
    {
        $user = auth()->user();

        return $user instanceof User && $user->hasRole(Role::CAO_NHAT);
    }

    /** Chạy một việc của quản trị cao nhất; lỗi hiện thông báo đỏ. */
    private function lam(callable $viec, string $xong): void
    {
        abort_unless(self::doiDuoc(), 403);

        try {
            $ket = $viec();
        } catch (ValidationException|AuthorizationException $e) {
            $chu = $e instanceof ValidationException ? implode(' ', array_merge(...array_values($e->errors()))) : $e->getMessage();
            Notification::make()->title($chu)->danger()->send();

            return;
        }

        Notification::make()->title(str_replace(':so', (string) (is_int($ket) ? $ket : 0), $xong))->success()->send();
    }

    private function nguoi(): User
    {
        /** @var User $u */
        $u = auth()->user();

        return $u;
    }

    protected function getHeaderActions(): array
    {
        $bat = MoDuChucNang::bat();

        return [
            Action::make('ngay-tat')
                ->label('Đặt ngày dự định tắt')
                ->visible(fn () => $bat && self::doiDuoc())
                ->schema([
                    TextInput::make('ngay')->label('Ngày (YYYY-MM-DD, giờ Việt Nam; trống là bỏ ngày)')
                        ->default(fn () => MoDuChucNang::ngayTat() !== null ? MaGiamGia::ngayRa(MoDuChucNang::ngayTat()) : null)
                        ->helperText('Cách hôm nay ít nhất '.MoDuChucNang::BAO_TRUOC_NGAY.' ngày. Đổi ngày thì phải gửi thư báo trước lại.'),
                ])
                ->action(fn (array $data) => $this->lam(fn () => MoDuChucNang::datNgayTat(is_string($data['ngay'] ?? null) ? $data['ngay'] : null, $this->nguoi()), 'Đã lưu ngày dự định tắt')),
            Action::make('bao-truoc')
                ->label('Gửi thư báo trước')
                ->visible(fn () => $bat && self::doiDuoc() && MoDuChucNang::ngayTat() !== null && MoDuChucNang::daBao() === null)
                ->requiresConfirmation()
                ->modalDescription(fn () => 'Gửi thư báo ngày tắt cho '.BaoMoBan::demNhan().' người học (đã xác minh email). Mỗi ngày tắt chỉ gửi một lần.')
                ->modalSubmitActionLabel('Gửi')
                ->action(fn () => $this->lam(fn () => BaoMoBan::gui($this->nguoi()), 'Đã xếp :so thư vào hàng đợi')),
            Action::make('tang-qua')
                ->label('Tặng gói cho người beta')
                ->visible(fn () => self::doiDuoc())
                ->modalDescription(fn () => BaoMoBan::demQua().' người học chưa có gói Premium và chưa nhận quà sẽ được cấp gói. Bấm lại không tặng lần hai.')
                ->schema([TextInput::make('so_ngay')->label('Số ngày')->integer()->required()->minValue(1)->maxValue(BaoMoBan::QUA_TOI_DA)->default(30)])
                ->modalSubmitActionLabel('Tặng')
                ->action(fn (array $data) => $this->lam(fn () => BaoMoBan::tangQua((int) $data['so_ngay'], $this->nguoi()), 'Đã tặng gói cho :so người')),
            Action::make('tat')
                ->label('Tắt mở đủ chức năng')
                ->color('danger')
                ->visible(fn () => $bat && self::doiDuoc() && MoDuChucNang::choTat())
                ->requiresConfirmation()
                ->modalDescription(fn () => MoDuChucNang::xemTruoc()['ve_free'].' người học sẽ dùng quyền lợi Free ngay. Bật lại lúc nào cũng được.')
                ->modalSubmitActionLabel('Tắt')
                ->action(fn () => $this->lam(fn () => MoDuChucNang::luu(false, $this->nguoi()), 'Đã tắt mở đủ chức năng')),

            Action::make('bat')
                ->label('Bật lại mở đủ chức năng')
                ->visible(fn () => ! $bat && self::doiDuoc())
                ->requiresConfirmation()
                ->modalDescription('Mọi người sẽ dùng quyền lợi của gói '.GoiResource::tenGoiMo().' (nếu tốt hơn gói của họ) ngay ở lần bấm kế tiếp.')
                ->modalSubmitActionLabel('Bật')
                ->action(function (): void {
                    abort_unless(self::doiDuoc(), 403);
                    /** @var User $nguoi */
                    $nguoi = auth()->user();
                    MoDuChucNang::luu(true, $nguoi);
                    Notification::make()->title('Đã bật mở đủ chức năng')->success()->send();
                }),
        ];
    }

    /** @return array<string, mixed> */
    protected function getViewData(): array
    {
        return ['bat' => MoDuChucNang::bat(), 'choTat' => MoDuChucNang::choTat(), 'dieuKien' => MoDuChucNang::dieuKienTat(),
            'ngayTat' => MoDuChucNang::ngayTat(), 'daBao' => MoDuChucNang::daBao(), 'goiMo' => GoiResource::tenGoiMo(), 'sua' => MoDuChucNang::lanSuaCuoi(),
            'xem' => MoDuChucNang::xemTruoc(), 'tenQuyenLoi' => ['custom_decks' => 'Bộ thẻ tự tạo', 'dictation_links' => 'Đường dẫn nghe riêng', 'exam_prep' => 'Đề luyện đã mở']];
    }
}
