<?php

namespace App\Filament\Concerns;

use App\Filament\Resources\LuotNhaps\LuotNhapResource;
use App\Models\User;
use App\Support\NhapModule\BoNhap;
use App\Support\NhapModule\HuongDanAi;
use App\Support\NhapModule\NhapModule;
use Filament\Actions\Action;
use Filament\Forms\Components\FileUpload;
use Filament\Forms\Components\Toggle;
use Filament\Notifications\Notification;
use Filament\Support\Icons\Heroicon;
use Illuminate\Support\HtmlString;
use Livewire\Features\SupportFileUploads\TemporaryUploadedFile;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Hai nút ở trang danh sách (việc từ, nghe, đọc D): "Nhập JSON" và "Hướng dẫn cho AI" (file .md sinh từ khuôn của bộ nhập).
 * Nhập JSON cần quyền tạo của trang; hướng dẫn thì ai xem được trang đều tải được.
 */
trait CoNhapJson
{
    /** Số lỗi hiện tối đa trong thông báo. */
    public const LOI_HIEN = 20;

    /** @return list<Action> */
    protected function nutNhapJson(BoNhap $bo): array
    {
        return [
            Action::make('huong-dan-ai')->label('Hướng dẫn cho AI')->icon(Heroicon::OutlinedDocumentText)->color('gray')
                ->action(fn (): StreamedResponse => self::taiHuongDan(HuongDanAi::choModule($bo), HuongDanAi::tenFile($bo->ma()))),
            Action::make('nhap-json')->label('Nhập JSON')->icon(Heroicon::OutlinedArrowUpTray)->color('gray')
                ->visible(fn (): bool => static::getResource()::canCreate())
                ->modalHeading("Nhập {$bo->ten()} từ file JSON")
                ->modalDescription('File lernbuch-module (tải "Hướng dẫn cho AI" để biết cách tạo). Mục mới vào ở trạng thái nháp; mục đã có thì bỏ qua. Có lỗi thì không ghi gì.')
                ->modalSubmitActionLabel('Nhập')
                ->schema([
                    FileUpload::make('tep')->label('File .json (tối đa 2 MB)')->storeFiles(false)->maxSize(2048)->required()
                        ->acceptedFileTypes(['application/json', 'text/plain']),
                    Toggle::make('chi_kiem')->label('Chỉ kiểm tra, chưa ghi')->default(true),
                ])
                ->action(function (array $data) use ($bo): void {
                    $tep = is_array($data['tep']) ? reset($data['tep']) : $data['tep'];

                    if (! $tep instanceof TemporaryUploadedFile || strtolower(pathinfo($tep->getClientOriginalName(), PATHINFO_EXTENSION)) !== 'json') {
                        Notification::make()->title('File phải có đuôi .json.')->danger()->send();

                        return;
                    }

                    /** @var User $nguoi */
                    $nguoi = auth()->user();
                    $chiKiem = (bool) ($data['chi_kiem'] ?? true);
                    $kq = NhapModule::chay($bo, (string) $tep->get(), $nguoi, $chiKiem, $tep->getClientOriginalName());
                    self::baoKetQua($kq, $chiKiem);
                }),
        ];
    }

    /**
     * Năm trang đã có đường nhập lernbuch-import: "Nhập JSON" là link tới trang tải file của Nhập nội dung.
     *
     * @return list<Action>
     */
    protected function nutNhapCu(string $phan): array
    {
        return [
            Action::make('huong-dan-ai')->label('Hướng dẫn cho AI')->icon(Heroicon::OutlinedDocumentText)->color('gray')
                ->action(fn (): StreamedResponse => self::taiHuongDan(HuongDanAi::choLernbuchImport($phan), HuongDanAi::tenFile($phan))),
            Action::make('nhap-json')->label('Nhập JSON')->icon(Heroicon::OutlinedArrowUpTray)->color('gray')
                ->visible(fn (): bool => LuotNhapResource::canCreate())
                ->url(fn (): string => LuotNhapResource::getUrl('create')),
        ];
    }

    protected static function taiHuongDan(string $chu, string $ten): StreamedResponse
    {
        return response()->streamDownload(function () use ($chu): void {
            echo $chu;
        }, $ten, ['Content-Type' => 'text/markdown; charset=UTF-8']);
    }

    /** @param array{loi: list<array{duong: string, chu: string}>, tao: int, trung: int} $kq */
    protected static function baoKetQua(array $kq, bool $chiKiem): void
    {
        if ($kq['loi'] !== []) {
            $dong = array_map(fn (array $l) => '<li><code>'.e($l['duong']).'</code>: '.e($l['chu']).'</li>', array_slice($kq['loi'], 0, self::LOI_HIEN));
            $them = count($kq['loi']) > self::LOI_HIEN ? '<p>Còn '.(count($kq['loi']) - self::LOI_HIEN).' lỗi nữa.</p>' : '';

            Notification::make()->title('File có '.count($kq['loi']).' lỗi, chưa ghi gì.')
                ->body(new HtmlString('<ul style="list-style: disc; padding-left: 1.25rem">'.implode('', $dong).'</ul>'.$them))
                ->danger()->persistent()->send();

            return;
        }

        $tieuDe = $chiKiem
            ? "File hợp lệ: sẽ tạo {$kq['tao']} mục, bỏ qua {$kq['trung']} mục đã có."
            : "Đã tạo {$kq['tao']} mục nháp, bỏ qua {$kq['trung']} mục đã có.";

        Notification::make()->title($tieuDe)->success()->persistent()->send();
    }
}
