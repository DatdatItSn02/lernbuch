<?php

namespace App\Filament\Resources\NguoiHocs\Pages;

use App\Filament\Resources\NguoiHocs\NguoiHocResource;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use App\Support\Ai\DanhSachThu;
use App\Support\Ai\DongYAi;
use App\Support\Goi\CapGoi;
use App\Support\Goi\Goi;
use App\Support\QuanTri\AiNguoiHoc;
use App\Support\QuanTri\KhoaTaiKhoan;
use App\Support\QuanTri\TienDoNguoiHoc;
use Filament\Actions\Action;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Infolists\Components\TextEntry;
use Filament\Notifications\Notification;
use Filament\Resources\Pages\ViewRecord;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Schemas\Schema;
use Filament\Support\Components\Attributes\Unexposed;
use Filament\Support\Icons\Heroicon;
use Illuminate\Support\Carbon;

/**
 * Xem một người học: tài khoản, AI và tiến độ (cùng số liệu với trang Hôm nay của họ). Khoá, mở khoá, sửa ngày sinh cần
 * users.manage; cho vào hay bỏ khỏi danh sách thử AI cần ai.manage.
 */
class ViewNguoiHoc extends ViewRecord
{
    protected static string $resource = NguoiHocResource::class;

    protected function getHeaderActions(): array
    {
        return [
            Action::make('khoa')
                ->label('Khoá tài khoản')
                ->icon(Heroicon::OutlinedLockClosed)
                ->color('danger')
                ->visible(fn () => NguoiHocResource::duocKhoa() && $this->nguoiHoc()->status === KhoaTaiKhoan::DANG_HOC)
                ->requiresConfirmation()
                ->modalHeading('Khoá tài khoản này?')
                ->modalDescription('Người học bị đăng xuất ngay trên mọi máy và không đăng nhập lại được cho tới khi mở khoá. Tiến độ học giữ nguyên.')
                ->modalSubmitActionLabel('Khoá')
                ->schema([
                    Textarea::make('ly_do')->label('Lý do (ghi vào nhật ký thao tác)')->maxLength(KhoaTaiKhoan::LY_DO_TOI_DA),
                ])
                ->action(function (array $data): void {
                    KhoaTaiKhoan::khoa($this->nguoiHoc(), (string) ($data['ly_do'] ?? ''));
                    Notification::make()->title('Đã khoá tài khoản')->success()->send();
                }),
            Action::make('mo-khoa')
                ->label('Mở khoá')
                ->icon(Heroicon::OutlinedLockOpen)
                ->visible(fn () => NguoiHocResource::duocKhoa() && $this->nguoiHoc()->status === KhoaTaiKhoan::BI_KHOA)
                ->requiresConfirmation()
                ->modalHeading('Mở khoá tài khoản này?')
                ->modalSubmitActionLabel('Mở khoá')
                ->action(function (): void {
                    KhoaTaiKhoan::moKhoa($this->nguoiHoc());
                    Notification::make()->title('Đã mở khoá tài khoản')->success()->send();
                }),
            Action::make('cho-thu-ai')
                ->label('Cho thử AI')
                ->icon(Heroicon::OutlinedSparkles)
                ->visible(fn () => self::quanLyAi() && ! DanhSachThu::co($this->nguoiHoc()))
                ->requiresConfirmation()
                ->modalHeading('Cho người này thử AI?')
                ->modalDescription('Người học dùng được AI khi AI đang bật, đủ 18 tuổi và đã đồng ý gửi nội dung cho AI.')
                ->modalSubmitActionLabel('Cho thử')
                ->action(function (): void {
                    AiNguoiHoc::datThu($this->nguoiHoc(), true);
                    Notification::make()->title('Đã cho thử AI')->success()->send();
                }),
            Action::make('bo-thu-ai')
                ->label('Bỏ thử AI')
                ->icon(Heroicon::OutlinedNoSymbol)
                ->visible(fn () => self::quanLyAi() && DanhSachThu::co($this->nguoiHoc()))
                ->requiresConfirmation()
                ->modalHeading('Bỏ người này khỏi danh sách thử AI?')
                ->modalSubmitActionLabel('Bỏ thử')
                ->action(function (): void {
                    AiNguoiHoc::datThu($this->nguoiHoc(), false);
                    Notification::make()->title('Đã bỏ thử AI')->success()->send();
                }),
            Action::make('cap-goi')
                ->label('Cấp gói')
                ->icon(Heroicon::OutlinedGift)
                ->visible(fn () => NguoiHocResource::duocKhoa() && ! $this->nguoiHoc()->is_staff)
                ->schema([
                    Select::make('goi')->label('Gói')->options(CapGoi::cacGoi())->required()->live(),
                    TextInput::make('so_ngay')->label('Số ngày')->integer()->minValue(1)->maxValue(CapGoi::NGAY_TOI_DA)->default(30)
                        ->hidden(fn (Get $get) => self::laTronDoi($get('goi')))
                        ->required(fn (Get $get) => ! self::laTronDoi($get('goi'))),
                    Textarea::make('ghi_chu')->label('Ghi chú (vd: tặng người beta)')->required()->maxLength(CapGoi::GHI_CHU_TOI_DA),
                ])
                ->modalSubmitActionLabel('Cấp')
                ->action(function (array $data): void {
                    abort_unless(NguoiHocResource::duocKhoa(), 403);
                    CapGoi::cap($this->nguoiHoc(), (int) $data['goi'], isset($data['so_ngay']) ? (int) $data['so_ngay'] : null, (string) $data['ghi_chu'], (int) auth()->id());
                    Notification::make()->title('Đã cấp gói')->success()->send();
                }),
            Action::make('thu-hoi-goi')
                ->label('Thu hồi gói')
                ->icon(Heroicon::OutlinedNoSymbol)
                ->color('danger')
                ->visible(fn () => NguoiHocResource::duocKhoa() && self::goiDangChay($this->nguoiHoc()) !== [])
                ->requiresConfirmation()
                ->schema([
                    Select::make('dong')->label('Gói đang chạy')->options(fn () => self::goiDangChay($this->nguoiHoc()))->required(),
                    Textarea::make('ly_do')->label('Lý do')->required()->maxLength(CapGoi::GHI_CHU_TOI_DA),
                ])
                ->modalSubmitActionLabel('Thu hồi')
                ->action(function (array $data): void {
                    abort_unless(NguoiHocResource::duocKhoa(), 403);
                    $s = Subscription::query()->where('user_id', $this->nguoiHoc()->id)->whereKey((int) $data['dong'])->firstOrFail();
                    CapGoi::thuHoi($s, (string) $data['ly_do'], (int) auth()->id());
                    Notification::make()->title('Đã thu hồi gói')->success()->send();
                }),
            Action::make('sua-ngay-sinh')
                ->label('Sửa ngày sinh')
                ->icon(Heroicon::OutlinedCake)
                ->visible(fn () => NguoiHocResource::duocKhoa())
                ->fillForm(fn () => ['ngay_sinh' => AiNguoiHoc::ngay($this->nguoiHoc()->getAttribute('birth_date'))])
                ->schema([
                    TextInput::make('ngay_sinh')->label('Ngày sinh')->type('date')->required()
                        ->rule('date_format:Y-m-d')->rule('after_or_equal:1900-01-01')->rule('before_or_equal:today'),
                    Textarea::make('ly_do')->label('Lý do (ghi vào nhật ký thao tác)')->required()->maxLength(KhoaTaiKhoan::LY_DO_TOI_DA),
                ])
                ->modalSubmitActionLabel('Lưu')
                ->action(function (array $data): void {
                    AiNguoiHoc::suaNgaySinh($this->nguoiHoc(), (string) $data['ngay_sinh'], (string) $data['ly_do']);
                    Notification::make()->title('Đã sửa ngày sinh')->success()->send();
                }),
        ];
    }

    #[Unexposed]
    public function infolist(Schema $schema): Schema
    {
        $user = $this->nguoiHoc();
        $t = TienDoNguoiHoc::cua($user);
        $so = fn (int $n) => number_format($n, 0, ',', '.');
        $ngay = array_map(
            fn (array $d) => substr($d['date'], 8, 2).'/'.substr($d['date'], 5, 2).': '.$so($d['count']),
            $t['ngay'],
        );

        return $schema->columns(1)->components([
            Section::make('Tài khoản')->columns(3)->schema([
                TextEntry::make('name')->label('Tên'),
                TextEntry::make('email')->label('Email')->copyable(),
                TextEntry::make('status')->label('Trạng thái')->badge()
                    ->formatStateUsing(fn (string $state) => NguoiHocResource::TRANG_THAI[$state] ?? $state)
                    ->color(fn (string $state) => $state === KhoaTaiKhoan::DANG_HOC ? 'success' : 'danger'),
                TextEntry::make('created_at')->label('Ngày đăng ký')->dateTime('d/m/Y H:i'),
                TextEntry::make('email_verified_at')->label('Xác minh email')->dateTime('d/m/Y H:i')->placeholder('Chưa xác minh'),
                TextEntry::make('last_login_at')->label('Đăng nhập lần cuối')->dateTime('d/m/Y H:i')->placeholder('Chưa đăng nhập'),
                TextEntry::make('may')->label('Máy đang đăng nhập')->state($so($t['may'])),
                TextEntry::make('timezone')->label('Múi giờ'),
                TextEntry::make('public_id')->label('Mã người học'),
            ]),
            Section::make('Gói')->columns(3)->schema([
                TextEntry::make('goi_dang_tinh')->label('Gói đang tính')->state(fn () => self::tomTatGoi($user)),
                TextEntry::make('cac_goi')->label('Các lần có gói')->columnSpanFull()->placeholder('Chưa có')
                    ->state(fn () => CapGoi::cua($user)->map(fn (Subscription $s) => self::dongGoi($s))->implode("\n"))
                    ->formatStateUsing(fn (string $state) => nl2br(e($state)))->html(),
            ]),
            Section::make('AI')->columns(3)->schema([
                TextEntry::make('ngay_sinh')->label('Ngày sinh')->state(AiNguoiHoc::ngay($user->getAttribute('birth_date')))
                    ->formatStateUsing(fn (string $state) => substr($state, 8, 2).'/'.substr($state, 5, 2).'/'.substr($state, 0, 4))
                    ->placeholder('Chưa khai'),
                TextEntry::make('thu_ai')->label('Thử AI')->state(DanhSachThu::co($user) ? 'Có' : 'Không'),
                TextEntry::make('dong_y_ai')->label('Đồng ý AI')->state(DongYAi::dangDongY($user) ? 'Đã đồng ý' : 'Chưa đồng ý'),
            ]),
            Section::make('Tiến độ học')->columns(3)->schema([
                TextEntry::make('da_hoc')->label('Thẻ đã học')->state($so($t['da_hoc'])),
                TextEntry::make('due')->label('Đến hạn hôm nay')->state($so($t['due'])),
                TextEntry::make('hom_nay')->label('Đã ôn hôm nay')->state($so($t['reviewed_today']).' / '.$so($t['goal']).' thẻ'),
                TextEntry::make('theo_muc')->label('Thẻ theo mức')->state(TienDoNguoiHoc::theoMuc($t['levels']))->columnSpanFull(),
                TextEntry::make('chuoi')->label('Chuỗi ngày')->state($so($t['streak']).' ngày (dài nhất '.$so($t['streak_longest']).')'),
                TextEntry::make('xu')->label('Xu')->state($so($t['coins']).' (hôm nay '.$so($t['coins_today']).')'),
                TextEntry::make('dang_hoc')->label('Chủ đề đang học')->state($t['dang_hoc'])->placeholder('Chưa học'),
                TextEntry::make('phien')->label('Phiên học')->state($so($t['phien'])),
                TextEntry::make('phien_cuoi')->label('Học lần cuối')
                    ->state($t['phien_cuoi'] !== null ? Carbon::createFromTimestamp($t['phien_cuoi']) : null)
                    ->dateTime('d/m/Y H:i')->placeholder('Chưa học'),
                TextEntry::make('bai_tap')->label('Lượt làm bài tập')->state($so($t['bai_tap'])),
                TextEntry::make('muc_tieu')->label('Mục tiêu')->state($t['muc_tieu'])->placeholder('Chưa chọn'),
                TextEntry::make('trinh_do')->label('Trình độ tự chọn')->state($t['trinh_do'])->placeholder('Chưa chọn'),
                TextEntry::make('ngay')->label('Số thẻ ôn 10 ngày qua và hôm nay')->state(implode(' · ', $ngay))->columnSpanFull(),
            ]),
        ]);
    }

    private static function laTronDoi(mixed $goiId): bool
    {
        return $goiId !== null && $goiId !== '' && Plan::query()->whereKey((int) $goiId)->value('period_unit') === 'lifetime';
    }

    /** @return array<int, string> dòng gói đang chạy → mô tả */
    private static function goiDangChay(User $nguoi): array
    {
        return CapGoi::cua($nguoi)->filter(fn (Subscription $s) => $s->dangChay())
            ->mapWithKeys(fn (Subscription $s) => [$s->id => self::dongGoi($s)])->all();
    }

    private static function tomTatGoi(User $nguoi): string
    {
        $g = Goi::cua($nguoi);
        $han = $g['ends_at'] !== null ? ' tới '.Carbon::createFromTimestamp($g['ends_at'], 'Asia/Ho_Chi_Minh')->format('d/m/Y') : '';

        return $g['name'].$han.($g['open_access'] ? ' (đang mở đủ chức năng: dùng quyền lợi Premium)' : '');
    }

    private static function dongGoi(Subscription $s): string
    {
        $ngay = fn (?int $t) => $t !== null ? Carbon::createFromTimestamp($t, 'Asia/Ho_Chi_Minh')->format('d/m/Y') : 'trọn đời';
        $trangThai = ['active' => 'đang chạy', 'trialing' => 'dùng thử', 'expired' => 'hết hạn', 'canceled' => 'đã huỷ', 'revoked' => 'đã thu hồi'];
        $nguoiCap = $s->getAttribute('created_by') !== null ? (string) User::query()->whereKey((int) $s->getAttribute('created_by'))->value('name') : '';

        return ($s->goi->name ?? '?').' · '.($s->dangChay() ? 'đang chạy' : ($trangThai[$s->status] ?? $s->status)).' · '.$s->source
            .' · '.$ngay($s->starts_at).' → '.$ngay($s->ends_at).($s->note !== null ? ' · '.$s->note : '').($nguoiCap !== '' ? ' · cấp bởi '.$nguoiCap : '');
    }

    /** Cho vào hay bỏ khỏi danh sách thử AI: cần quyền ai.manage. */
    private static function quanLyAi(): bool
    {
        return auth()->user()?->can('ai.manage') ?? false;
    }

    private function nguoiHoc(): User
    {
        $user = $this->getRecord();
        assert($user instanceof User);

        return $user;
    }
}
