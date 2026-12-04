<?php

namespace App\Filament\Pages;

use App\Support\Ai\BoNoi\ChonBoNoi;
use App\Support\Ai\CaiDatAi;
use App\Support\NhatKy;
use App\Support\PhatAm\CaiDatPhatAm;
use App\Support\PhatAm\ChonBoCham;
use App\Support\PhatAm\HanMucPhatAm;
use BackedEnum;
use Closure;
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
use UnitEnum;

/**
 * Cài đặt AI: công tắc tắt khẩn cấp, ai được dùng, nhà cung cấp, model, các trần, hạn mức giai đoạn thử, giá quy đổi.
 * Cần quyền ai.manage; mỗi lần lưu có đổi thì ghi nhật ký. Khoá AI không bao giờ hiện ở đây, chỉ hiện "đã có" hay "chưa có".
 *
 * @property-read Schema $form
 */
class TrangCaiDatAi extends Page
{
    protected static ?string $slug = 'cai-dat-ai';

    protected static ?string $title = 'Cài đặt AI';

    protected static ?string $navigationLabel = 'Cài đặt AI';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedSparkles;

    protected static string|UnitEnum|null $navigationGroup = 'Hệ thống';

    protected static ?int $navigationSort = 31;

    public const AI_DUNG = ['testers' => 'Chỉ danh sách thử', 'adults' => 'Mọi tài khoản từ 18 tuổi'];

    public const NHA_CUNG_CAP = ['gemini' => 'Gemini', 'openai_compatible' => 'Dịch vụ kiểu OpenAI'];

    public const TEN_BO_NOI = ['fake' => 'AI giả (máy dev, test)', 'gemini' => 'Gemini', 'openai_compatible' => 'Dịch vụ kiểu OpenAI'];

    public const CACH_CHAM = ['azure' => 'Azure', 'browser' => 'Chỉ trình duyệt', 'off' => 'Tắt'];

    /** Ô của mục Chấm phát âm trong form → khoá của CaiDatPhatAm. */
    private const O_PHAT_AM = [
        'pron_provider' => 'provider', 'pron_max_seconds' => 'max_seconds', 'pron_trial_daily_cap' => 'trial_daily_cap',
        'pron_monthly_free_seconds' => 'monthly_free_seconds', 'pron_switch_at_seconds' => 'switch_at_seconds',
    ];

    /** @var array<string, mixed>|null */
    public ?array $data = [];

    public static function canAccess(): bool
    {
        return auth()->user()?->can('ai.manage') ?? false;
    }

    public function mount(): void
    {
        $cd = CaiDatAi::tatCa();
        $pa = CaiDatPhatAm::tatCa();
        $this->form->fill([
            ...$cd,
            'price_in' => $cd['price_usd_per_mtok']['in'],
            'price_out' => $cd['price_usd_per_mtok']['out'],
            'models_text' => CaiDatAi::xuatModels($cd['models']),
            'prices_text' => CaiDatAi::xuatPrices($cd['prices']),
            ...array_map(fn (string $k) => $pa[$k], self::O_PHAT_AM),
        ]);
    }

    public function form(Schema $schema): Schema
    {
        $nguyen = fn (string $ten, string $nhan, int $tu, int $den) => TextInput::make($ten)->label($nhan)->required()->integer()->minValue($tu)->maxValue($den);
        $so = fn (string $ten, string $nhan, float $tu, float $den) => TextInput::make($ten)->label($nhan)->required()->numeric()->minValue($tu)->maxValue($den)->step(0.01);

        return $schema->statePath('data')->components([
            Section::make('Bật tắt')
                ->description('Tắt AI có hiệu lực ngay ở lượt hỏi kế tiếp; phần học không bị ảnh hưởng.')
                ->columns(2)
                ->schema([
                    Toggle::make('enabled')->label('Bật AI'),
                    Select::make('audience')->label('Ai được dùng')->options(self::AI_DUNG)->required(),
                ]),
            Section::make('Nhà cung cấp')
                ->columns(2)
                ->schema([
                    Select::make('provider')->label('Nhà cung cấp')->options(self::NHA_CUNG_CAP)->required(),
                    TextInput::make('default_model')->label('Model')->required()->maxLength(60)->regex('/^[A-Za-z0-9._-]{1,60}$/'),
                    Toggle::make('paid_tier')->label('Đang dùng bậc trả tiền của Gemini')
                        ->helperText('Chỉ bật sau khi project Gemini đã bật thanh toán trong Google AI Studio. Bật hay tắt đều đổi lời đồng ý AI: mọi người dùng AI được hỏi lại.'),
                ]),
            Section::make('AI chép lời thoại (bài nghe)')
                ->columns(2)
                ->schema([
                    Toggle::make('transcribe_enabled')->label('Cho người học nhờ AI chép lời thoại')
                        ->helperText('Chỉ cho video không có phụ đề. Gemini xem video; kết quả lưu theo mã video nên chép lại không tốn lượt. Xem số đo ở docs/do-loi-thoai.md trước khi bật.'),
                    $nguyen('transcribe_max_minutes', 'Số phút tối đa của một video', 1, 30),
                ]),
            Section::make('Model và giá theo chức năng')
                ->columns(2)
                ->schema([
                    Textarea::make('models_text')->label('Model riêng cho từng chức năng')->rows(6)
                        ->helperText('Mỗi dòng: loại = model. Loại không ghi ở đây dùng model ở trên. Loại: '.implode(', ', CaiDatAi::LOAI_GOI_MODEL).'.')
                        ->rules([fn () => self::kiemChu(CaiDatAi::docModels(...))]),
                    Textarea::make('prices_text')->label('Giá theo model (USD cho 1 triệu token)')->rows(6)
                        ->helperText('Mỗi dòng: model = giá vào, giá ra, giá âm thanh vào. Model không ghi ở đây dùng giá mặc định.')
                        ->rules([fn () => self::kiemChu(CaiDatAi::docPrices(...))]),
                ]),
            Section::make('Hạn mức và trần')
                ->description('Lượt mỗi phút và mỗi ngày nên đặt bằng khoảng 80% hạn mức Google cấp cho project. Chạm trần thì người học được hẹn thử lại, không mất lượt.')
                ->columns(2)
                ->schema([
                    $nguyen('rpm_cap', 'Lượt mỗi phút', 1, 10000),
                    $nguyen('rpd_cap', 'Lượt mỗi ngày (tính theo giờ Thái Bình Dương)', 1, 1000000),
                    $nguyen('max_concurrent', 'Lượt cùng lúc', 1, 10),
                    $so('daily_spend_cap_usd', 'Chi phí mỗi ngày (USD)', 0.1, 1000),
                    $so('monthly_spend_cap_usd', 'Chi phí mỗi tháng (USD)', 0.1, 10000)
                        ->helperText('Chạm trần thì AI nghỉ tới đầu tháng sau (giờ Thái Bình Dương); phần học không bị ảnh hưởng.'),
                    $nguyen('trial_daily_cap', 'Hạn mức giai đoạn thử (lượt mỗi người mỗi ngày)', 0, 500),
                    $so('price_in', 'Giá vào mặc định (USD cho 1 triệu token)', 0, 1000),
                    $so('price_out', 'Giá ra mặc định (USD cho 1 triệu token)', 0, 1000),
                ]),
            Section::make('Chấm phát âm')
                ->description('Azure chấm điểm; thiếu khoá hoặc hết giây thì dùng bản dự phòng.')
                ->columns(2)
                ->schema([
                    Select::make('pron_provider')->label('Cách chấm')->options(self::CACH_CHAM)->required()->native()
                        ->helperText('Bản dự phòng: trình duyệt nhận giọng, không có điểm số.'),
                    $nguyen('pron_max_seconds', 'Số giây ghi âm tối đa', 5, CaiDatPhatAm::GIAY_TOI_DA),
                    $nguyen('pron_trial_daily_cap', 'Hạn mức giai đoạn thử (lượt mỗi người mỗi ngày)', 0, 200),
                    $nguyen('pron_monthly_free_seconds', 'Giây miễn phí mỗi tháng', 0, 360000)
                        ->helperText('Gói F0 của Azure: 5 giờ (18.000 giây) mỗi tháng.'),
                    $nguyen('pron_switch_at_seconds', 'Tới số giây này thì chuyển sang bản dự phòng', 0, 360000)->lte('pron_monthly_free_seconds'),
                    TextEntry::make('khoa_azure')->label('Khoá Azure')->state(fn () => ChonBoCham::coKhoa() ? 'Đã có' : 'Chưa có'),
                    TextEntry::make('giay_thang')->label('Tháng này đã dùng')
                        ->state(fn () => number_format(HanMucPhatAm::giayThangNay() / 60, 1, ',', '.').' phút trên '
                            .number_format(CaiDatPhatAm::tatCa()['monthly_free_seconds'] / 60, 0, ',', '.').' phút miễn phí'),
                ]),
            Section::make('Đang chạy')
                ->columns(3)
                ->schema([
                    TextEntry::make('bo_noi_dang_chay')->label('Bộ nối đang chạy')->state(fn () => self::TEN_BO_NOI[ChonBoNoi::ten()] ?? ChonBoNoi::ten()),
                    TextEntry::make('khoa_gemini')->label('Khoá Gemini')->state(fn () => ChonBoNoi::khoa('gemini') !== '' ? 'Đã có' : 'Chưa có'),
                    TextEntry::make('tuoi_toi_thieu')->label('Tuổi tối thiểu')->state(fn () => CaiDatAi::tuoiToiThieu(CaiDatAi::tatCa()).' tuổi'),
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
                    Actions::make([Action::make('save')->label('Lưu')->submit('save')->keyBindings(['mod+s'])]),
                ]),
        ]);
    }

    public function save(): void
    {
        abort_unless(static::canAccess(), 403);

        /** @var array<string, mixed> $d */
        $d = $this->form->getState();
        $truoc = CaiDatAi::tatCa();
        $nguoi = auth()->id();
        CaiDatAi::luu([
            'enabled' => (bool) $d['enabled'],
            'audience' => (string) $d['audience'],
            'provider' => (string) $d['provider'],
            'default_model' => trim((string) $d['default_model']),
            'rpm_cap' => (int) $d['rpm_cap'],
            'rpd_cap' => (int) $d['rpd_cap'],
            'max_concurrent' => (int) $d['max_concurrent'],
            'daily_spend_cap_usd' => self::so($d['daily_spend_cap_usd']),
            'trial_daily_cap' => (int) $d['trial_daily_cap'],
            'price_usd_per_mtok' => ['in' => self::so($d['price_in']), 'out' => self::so($d['price_out'])],
            'monthly_spend_cap_usd' => self::so($d['monthly_spend_cap_usd']),
            'paid_tier' => (bool) $d['paid_tier'],
            'transcribe_enabled' => (bool) $d['transcribe_enabled'],
            'transcribe_max_minutes' => (int) $d['transcribe_max_minutes'],
            'models' => self::mang(CaiDatAi::docModels((string) ($d['models_text'] ?? ''))),
            'prices' => self::mang(CaiDatAi::docPrices((string) ($d['prices_text'] ?? ''))),
        ], $nguoi !== null ? (int) $nguoi : null);
        $truocPa = CaiDatPhatAm::tatCa();
        CaiDatPhatAm::luu(array_combine(array_values(self::O_PHAT_AM), array_map(
            fn (string $o) => $o === 'pron_provider' ? (string) $d[$o] : (int) $d[$o],
            array_keys(self::O_PHAT_AM),
        )), $nguoi !== null ? (int) $nguoi : null);
        $sauPa = CaiDatPhatAm::tatCa();

        if ($sauPa !== $truocPa) {
            $doiPa = array_keys(array_filter($sauPa, fn ($v, $k) => $v !== $truocPa[$k], ARRAY_FILTER_USE_BOTH));
            $ten = array_map(fn ($k) => 'pron.'.$k, $doiPa);
            NhatKy::ghi('phat_am.cai_dat', null, array_combine($ten, array_map(fn ($k) => $truocPa[$k], $doiPa)), array_combine($ten, array_map(fn ($k) => $sauPa[$k], $doiPa)));
        }

        $sau = CaiDatAi::tatCa();
        $doi = array_keys(array_filter($sau, fn ($v, $k) => $v !== $truoc[$k], ARRAY_FILTER_USE_BOTH));

        if ($doi !== []) {
            $ten = array_map(fn ($k) => 'ai.'.$k, $doi);
            NhatKy::ghi('setting.update', null, array_combine($ten, array_map(fn ($k) => $truoc[$k], $doi)), array_combine($ten, array_map(fn ($k) => $sau[$k], $doi)));
        }

        Notification::make()->success()->title('Đã lưu')->send();
    }

    /** Số từ ô nhập: số nguyên thì giữ kiểu int (20 chứ không phải 20.0), để lưu lại y như cũ không bị coi là đổi. */
    private static function so(mixed $v): int|float
    {
        $f = is_numeric($v) ? (float) $v : 0.0;

        return floor($f) === $f ? (int) $f : $f;
    }

    /**
     * Quy tắc kiểm cho ô chữ nhiều dòng: hàm đọc trả chuỗi là lỗi (có số dòng).
     *
     * @param  callable(string): (array<mixed>|string)  $doc
     */
    private static function kiemChu(callable $doc): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail) use ($doc): void {
            $kq = $doc(is_string($value) ? $value : '');

            if (is_string($kq)) {
                $fail($kq);
            }
        };
    }

    /**
     * Kết quả đọc đã qua kiểm ở form; còn sót chuỗi lỗi thì coi là rỗng (CaiDatAi::luu cũng bỏ qua giá trị sai).
     *
     * @param  array<mixed>|string  $kq
     * @return array<mixed>
     */
    private static function mang(array|string $kq): array
    {
        return is_array($kq) ? $kq : [];
    }
}
