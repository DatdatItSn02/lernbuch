<?php

namespace App\Filament\Resources\BaiNghes\Pages;

use App\Models\ListeningClip;
use App\Models\User;
use App\Support\Ai\CaiDatAi;
use App\Support\Ai\TuChoiAi;
use App\Support\Nghe\BaiNghe;
use App\Support\Nghe\ChepLoiThoai;
use App\Support\Nghe\PhuDe\TaiPhuDe;
use App\Support\Nghe\YouTube;
use App\Support\NoiDung;
use Filament\Actions\Action;
use Filament\Notifications\Notification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/** Phần chung của trang tạo và sửa bài nghe: tách ô ảo (link, lời thoại), ghi câu, dung lượng file, xoá file cũ. */
trait LuuBaiNghe
{
    /** G5 tuần 4: nút "Tải subtitle" ở đầu trang tạo và sửa (bài kiểu YouTube): điền ô lời thoại bằng phụ đề có sẵn của video. */
    protected function nutTaiSubtitle(): Action
    {
        return Action::make('taiSubtitle')
            ->label('Tải subtitle')
            ->color('gray')
            ->visible(fn (): bool => ($this->data['kind'] ?? null) === 'youtube')
            ->disabled(fn (): bool => ! TaiPhuDe::bat())
            ->tooltip(fn (): ?string => TaiPhuDe::bat() ? null : 'Chưa có khoá Supadata')
            ->requiresConfirmation()
            ->modalHeading('Tải subtitle của video?')
            ->modalDescription('Lời thoại đang có trong ô sẽ bị thay.')
            ->modalSubmitActionLabel('Tải')
            ->action(function (): void {
                $ma = YouTube::ma((string) ($this->data['video_url'] ?? ''));

                if ($ma === null) {
                    Notification::make()->title(__('api.nghe_link_la'))->danger()->send();

                    return;
                }

                /** @var User $nguoi */
                $nguoi = auth()->user();

                try {
                    $kq = TaiPhuDe::lay($nguoi, $ma, false);
                } catch (TuChoiAi $e) {
                    Notification::make()->title(__('api.'.$e->ma, ['limit' => (string) ($e->them['limit'] ?? '')]))->danger()->send();

                    return;
                }

                $this->data['transcript'] = $kq['transcript'];
                $khac = $kq['lang'] !== NoiDung::LANG ? ' Video không có subtitle tiếng Đức; đây là subtitle '.strtoupper($kq['lang']).'.' : '';
                Notification::make()->title("Đã tải {$kq['sentences']} câu. Xem lại rồi lưu.{$khac}")->success()->send();
            });
    }

    /** G5 tuần 4, phần C: nhờ Gemini chép lời thoại (video không có phụ đề). Quản trị dùng được cả khi công tắc cho người học tắt. */
    protected function nutAiChep(): Action
    {
        return Action::make('aiChep')
            ->label('AI chép lời thoại')
            ->color('gray')
            ->visible(fn (): bool => ($this->data['kind'] ?? null) === 'youtube')
            ->requiresConfirmation()
            ->modalHeading('Nhờ AI chép lời thoại?')
            ->modalDescription(fn (): string => 'Gemini sẽ xem video này, tối đa '.CaiDatAi::tatCa()['transcribe_max_minutes'].' phút. Kết quả có sau một đến vài phút.')
            ->modalSubmitActionLabel('Chép')
            ->action(function (): void {
                $ma = YouTube::ma((string) ($this->data['video_url'] ?? ''));

                if ($ma === null) {
                    Notification::make()->title(__('api.nghe_link_la'))->danger()->send();

                    return;
                }

                /** @var User $nguoi */
                $nguoi = auth()->user();

                try {
                    $kq = ChepLoiThoai::xin($nguoi, $ma, true);
                } catch (TuChoiAi $e) {
                    Notification::make()->title(__('api.'.$e->ma, ['limit' => (string) ($e->them['limit'] ?? '')]))->danger()->send();

                    return;
                }

                if ($kq['status'] === 'ok' && isset($kq['transcript'], $kq['sentences'])) {
                    $this->data['transcript'] = $kq['transcript'];
                    Notification::make()->title("AI đã chép {$kq['sentences']} câu. Nghe lại, sửa rồi lưu.")->success()->send();

                    return;
                }

                Notification::make()->title('Đã xếp hàng. Sau một đến vài phút bấm Tải subtitle để lấy kết quả.')->success()->send();
            });
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array{0: array<string, mixed>, 1: string} cột của bài, lời thoại
     */
    private function tachDuLieu(array $data): array
    {
        $loiThoai = (string) ($data['transcript'] ?? '');
        $kieu = (string) ($data['kind'] ?? 'file');
        $data['video_id'] = $kieu === 'youtube' && filled($data['video_url'] ?? null) ? YouTube::ma((string) $data['video_url']) : null;

        if ($kieu !== 'file') {
            $data['audio_path'] = null;
        }

        // Đức–Anh đợt 7b: bài giọng máy không có file, không có video
        if ($kieu === 'tts') {
            $data['video_id'] = null;
        }

        unset($data['transcript'], $data['video_url']);

        return [$data, $loiThoai];
    }

    /** @param  array<string, mixed>  $cot */
    private function luu(ListeningClip $bai, array $cot, string $loiThoai, ?string $fileCu): ListeningClip
    {
        DB::transaction(function () use ($bai, $cot, $loiThoai): void {
            $file = $cot['audio_path'] ?? null;
            $cot['audio_bytes'] = filled($file) && Storage::disk(BaiNghe::O)->exists((string) $file) ? Storage::disk(BaiNghe::O)->size((string) $file) : null;
            $bai->fill($cot)->save();
            BaiNghe::ghiLoiThoai($bai->id, $loiThoai);
        });

        if (filled($fileCu) && $fileCu !== $bai->audio_path) {
            Storage::disk(BaiNghe::O)->delete((string) $fileCu);
        }

        return $bai->refresh();
    }
}
