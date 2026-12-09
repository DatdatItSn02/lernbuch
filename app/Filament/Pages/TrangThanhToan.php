<?php

namespace App\Filament\Pages;

use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentEvent;
use App\Models\Role;
use App\Models\User;
use App\Support\ThanhToan\CaiDatThanhToan;
use App\Support\ThanhToan\DoiSoat;
use App\Support\ThanhToan\VietQr;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Infolists\Components\TextEntry;
use Filament\Notifications\Notification;
use Filament\Pages\Page;
use Filament\Schemas\Components\Actions;
use Filament\Schemas\Components\EmbeddedSchema;
use Filament\Schemas\Components\Form;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Illuminate\Validation\ValidationException;
use UnitEnum;

/**
 * Thanh toán (G4 tuần 3): trạng thái bán, người mua thử, tài khoản nhận tiền in trên mã QR, tình trạng webhook SePay.
 * Xem: plans.manage; sửa: quản trị cao nhất. Khoá webhook không bao giờ hiện ở đây, chỉ "đã đặt" hay "chưa đặt".
 *
 * @property-read Schema $form
 */
class TrangThanhToan extends Page
{
    protected static ?string $slug = 'thanh-toan';

    protected static ?string $title = 'Thanh toán';

    protected static ?string $navigationLabel = 'Thanh toán';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedBanknotes;

    protected static string|UnitEnum|null $navigationGroup = 'Hệ thống';

    protected static ?int $navigationSort = 22;

    public const BAN = ['off' => 'Tắt', 'testers' => 'Chỉ người mua thử', 'on' => 'Mở bán'];

    public const DOI_SOAT = ['off' => 'Tắt', 'report' => 'Chỉ báo', 'auto' => 'Tự nhận'];

    /** @var array<string, mixed>|null */
    public ?array $data = [];

    public static function canAccess(): bool
    {
        return auth()->user()?->can('plans.manage') ?? false;
    }

    public static function doiDuoc(): bool
    {
        $user = auth()->user();

        return $user instanceof User && $user->hasRole(Role::CAO_NHAT);
    }

    public function mount(): void
    {
        $cd = CaiDatThanhToan::tatCa();
        $this->form->fill([...$cd, 'tester_emails' => implode("\n", $cd['tester_emails'])]);
    }

    public function form(Schema $schema): Schema
    {
        $khoa = CaiDatThanhToan::khoa();
        $sua = ! self::doiDuoc();

        return $schema->statePath('data')->disabled($sua)->components([
            Section::make('Bán gói')
                ->description('"Chỉ người mua thử": chỉ các email dưới đây thấy nút Mua (để chạy thử với Test mode của SePay). "Mở bán": mọi người học.')
                ->columns(2)
                ->schema([
                    Select::make('sales')->label('Trạng thái bán')->options(self::BAN)->required()->native(),
                    Textarea::make('tester_emails')->label('Email người mua thử')->rows(4)->helperText('Mỗi dòng một email, tối đa 20. Tài khoản nhân viên không mua được gói.'),
                    Toggle::make('trial')->label('Cho dùng thử Premium')
                        ->helperText('Mỗi tài khoản một lần, số ngày lấy từ gói đang bán đầu tiên có ngày dùng thử.'),
                ]),
            Section::make('Tài khoản nhận tiền')
                ->description('In trên mã QR chuyển khoản. Ngân hàng nhận qua tài khoản ảo (VA) thì nhập số VA.')
                ->columns(3)
                ->schema([
                    Select::make('bank_bin')->label('Ngân hàng')->options(VietQr::NGAN_HANG)->native(),
                    TextInput::make('account_number')->label('Số tài khoản nhận tiền (in trên mã QR)')->maxLength(30),
                    TextInput::make('account_name')->label('Tên chủ tài khoản (viết hoa, không dấu)')->maxLength(50),
                ]),
            Section::make('Người bán (hiện ở Điều khoản, trang Bảng giá và biên nhận)')
                ->description('Cần tên và địa chỉ trước khi mở bán.')
                ->columns(2)
                ->schema([
                    TextInput::make('seller_name')->label('Tên người bán')->maxLength(120),
                    TextInput::make('seller_address')->label('Địa chỉ')->maxLength(255),
                    TextInput::make('seller_tax_id')->label('Mã số thuế (nếu có)')->maxLength(14),
                    TextInput::make('seller_phone')->label('Điện thoại (nếu có)')->maxLength(20),
                    TextInput::make('bct_url')->label('Đường dẫn xác nhận đã thông báo Bộ Công Thương (nếu có)')->maxLength(255)
                        ->helperText('Dạng https://online.gov.vn/…')->columnSpanFull(),
                ]),
            Section::make('Đối soát với SePay')
                ->description('"Chỉ báo": giao dịch SePay có mà webhook chưa về hiện ở Giao dịch → Chưa khớp. "Tự nhận": khớp luôn nếu đúng mã đơn và đủ tiền.')
                ->columns(2)
                ->schema([
                    Select::make('reconcile')->label('Đối soát với SePay')->options(self::DOI_SOAT)->required()->native(),
                    TextEntry::make('token')->label('Token API')->state(fn () => CaiDatThanhToan::tokenApi() !== null ? 'Đã đặt' : 'Chưa đặt'),
                    TextEntry::make('doi_soat_cuoi')->label('Lần đối soát gần nhất')->state(fn () => DoiSoat::chuLanCuoi())->columnSpanFull(),
                ]),
            Section::make('Webhook SePay')
                ->columns(2)
                ->schema([
                    TextEntry::make('dia_chi')->label('Địa chỉ webhook')->state(fn () => url('/api/webhook/sepay'))->copyable(),
                    TextEntry::make('khoa_live')->label('Khoá webhook Live')->state(fn () => $khoa['live'] !== null ? 'Đã đặt' : 'Chưa đặt'),
                    TextEntry::make('khoa_test')->label('Khoá Test')->state(fn () => $khoa['test'] !== null ? 'Đã đặt' : 'Chưa đặt'),
                    TextEntry::make('gan_nhat')->label('Webhook gần nhất')->state(fn () => self::ganNhat()),
                    TextEntry::make('don_da_tra')->label('Đơn đã thanh toán')->state(fn () => (string) Order::query()->where('status', 'paid')->count()),
                    TextEntry::make('chua_khop')->label('Giao dịch chưa khớp đơn')
                        ->state(fn () => Payment::query()->where('status', 'unmatched')->count().' (khớp tay ở Bán hàng → Giao dịch)'),
                ]),
        ]);
    }

    public function content(Schema $schema): Schema
    {
        return $schema->components([
            Form::make([EmbeddedSchema::make('form')])
                ->id('form')
                ->livewireSubmitHandler('save')
                ->footer([
                    Actions::make([Action::make('save')->label('Lưu')->submit('save')->visible(fn () => self::doiDuoc())]),
                ]),
        ]);
    }

    public function save(): void
    {
        abort_unless(self::doiDuoc(), 403);

        /** @var array<string, mixed> $d */
        $d = $this->form->getState();

        try {
            CaiDatThanhToan::luu([
                'sales' => (string) ($d['sales'] ?? 'off'),
                'tester_emails' => (string) ($d['tester_emails'] ?? ''),
                'bank_bin' => (string) ($d['bank_bin'] ?? ''),
                'account_number' => (string) ($d['account_number'] ?? ''),
                'account_name' => (string) ($d['account_name'] ?? ''),
                'trial' => (bool) ($d['trial'] ?? false),
                'seller_name' => (string) ($d['seller_name'] ?? ''),
                'seller_address' => (string) ($d['seller_address'] ?? ''),
                'seller_tax_id' => (string) ($d['seller_tax_id'] ?? ''),
                'seller_phone' => (string) ($d['seller_phone'] ?? ''),
                'bct_url' => (string) ($d['bct_url'] ?? ''),
                'reconcile' => (string) ($d['reconcile'] ?? 'off'),
            ], (int) auth()->id());
        } catch (ValidationException $e) {
            $loi = [];

            foreach ($e->errors() as $o => $ds) {
                $loi['data.'.$o] = $ds;
            }

            throw ValidationException::withMessages($loi);
        }

        Notification::make()->success()->title('Đã lưu')->send();
    }

    private static function ganNhat(): string
    {
        $e = PaymentEvent::query()->where('gateway', 'sepay')->orderByDesc('id')->first();

        if ($e === null) {
            return 'Chưa nhận webhook nào';
        }

        return gmdate('d/m/Y H:i', $e->received_at + 7 * 3600).' (giờ Việt Nam) · '.$e->status.($e->error !== null ? ' · '.$e->error : '');
    }
}
