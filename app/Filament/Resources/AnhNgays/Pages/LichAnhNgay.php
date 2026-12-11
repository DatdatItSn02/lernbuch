<?php

namespace App\Filament\Resources\AnhNgays\Pages;

use App\Filament\Resources\AnhNgays\AnhNgayResource;
use App\Models\DailyPhoto;
use App\Models\User;
use App\Support\AnhNgay\AnhNgay;
use App\Support\AnhNgay\KhoAnhNgay;
use Filament\Actions\Action;
use Filament\Forms\Components\Select;
use Filament\Notifications\Notification;
use Filament\Resources\Pages\Page;
use Illuminate\Support\Facades\DB;

/** Lịch ảnh 15 ngày (hôm nay theo múi giờ khách tới 14 ngày sau): đổi ảnh (ghim), bỏ ghim, bốc lại. */
class LichAnhNgay extends Page
{
    protected static string $resource = AnhNgayResource::class;

    protected static ?string $title = 'Lịch ảnh';

    protected string $view = 'filament.anh-ngay.lich';

    public const THU = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

    public function mount(): void
    {
        AnhNgay::xepTruoc();
    }

    public static function homNay(): int
    {
        return AnhNgay::ngayCua(time(), (string) config('anh_ngay.mui_gio_khach'));
    }

    /** @return list<array{ngay: int, nhan: string, anh: DailyPhoto|null, src: string|null, ghim: bool}> */
    public function dong(): array
    {
        $dau = self::homNay();
        $cuoi = AnhNgay::congNgay($dau, 14);
        $lich = DB::table(AnhNgay::BANG)->whereBetween('day', [$dau, $cuoi])->get()->keyBy('day');
        $anh = DailyPhoto::query()->whereIn('id', $lich->pluck('photo_id'))->get()->keyBy('id');
        $ra = [];

        for ($i = 0; $i <= 14; $i++) {
            $ngay = AnhNgay::congNgay($dau, $i);
            $d = date_create_immutable_from_format('!Ymd', (string) $ngay, timezone_open('UTC'));
            $dongLich = $lich->get($ngay);
            $a = $dongLich !== null ? $anh->get($dongLich->photo_id) : null;
            $ra[] = [
                'ngay' => $ngay,
                'nhan' => ($d !== false ? self::THU[(int) $d->format('w')].' '.$d->format('d/m') : (string) $ngay),
                'anh' => $a,
                'src' => $a !== null ? KhoAnhNgay::url($a, 480) : null,
                'ghim' => $dongLich !== null && (bool) $dongLich->pinned,
            ];
        }

        return $ra;
    }

    public function coAnh(): bool
    {
        return AnhNgay::dungDuoc()->exists();
    }

    /** Ngày nằm trong 15 ngày của lịch, ngoài khoảng đó thì null (nút không làm gì). */
    private function ngayHopLe(mixed $ngay): ?int
    {
        $ngay = (int) $ngay;

        return $ngay >= self::homNay() && $ngay <= AnhNgay::congNgay(self::homNay(), 14) ? $ngay : null;
    }

    public function doiAnhAction(): Action
    {
        return Action::make('doiAnh')->label('Đổi ảnh')->size('sm')->color('gray')
            ->modalHeading('Đổi ảnh của ngày')
            ->schema([
                Select::make('photo_id')->label('Ảnh')->required()->searchable()
                    ->options(fn () => AnhNgay::dungDuoc()->orderBy('title_vi')->pluck('title_vi', 'id')->all()),
            ])
            ->modalSubmitActionLabel('Ghim ảnh này')
            ->action(function (array $data, array $arguments): void {
                /** @var User $nguoi */
                $nguoi = auth()->user();
                $ngay = $this->ngayHopLe($arguments['ngay'] ?? 0);

                if ($ngay === null) {
                    return;
                }

                AnhNgay::ghim($ngay, (int) $data['photo_id'], $nguoi);
                Notification::make()->title('Đã ghim ảnh cho ngày này')->success()->send();
            });
    }

    public function boGhimAction(): Action
    {
        return Action::make('boGhim')->label('Bỏ ghim')->size('sm')->color('gray')
            ->action(function (array $arguments): void {
                $ngay = $this->ngayHopLe($arguments['ngay'] ?? 0);

                if ($ngay === null) {
                    return;
                }

                AnhNgay::boGhim($ngay);
                Notification::make()->title('Đã bỏ ghim')->success()->send();
            });
    }

    public function bocLaiAction(): Action
    {
        return Action::make('bocLai')->label('Bốc lại')->size('sm')->color('gray')
            ->requiresConfirmation()
            ->modalHeading('Bốc lại ảnh cho ngày này?')
            ->modalDescription('Ảnh của ngày sẽ được chọn ngẫu nhiên lại từ các ảnh đang bật.')
            ->modalSubmitActionLabel('Bốc lại')
            ->action(function (array $arguments): void {
                $ngay = $this->ngayHopLe($arguments['ngay'] ?? 0);

                if ($ngay === null) {
                    return;
                }

                AnhNgay::bocLai($ngay);
                Notification::make()->title('Đã bốc lại ảnh')->success()->send();
            });
    }
}
