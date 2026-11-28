<?php

namespace App\Jobs;

use App\Models\ContentImport;
use App\Support\NhapNoiDung\GhiNhap;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use InvalidArgumentException;
use Throwable;

/**
 * Chạy một bước ghi của lượt nhập (nhap, xuat_ban, hoan_tac) trong một transaction, giữ khoá để hai lượt không ghi cùng
 * lúc. Hỏng thì cả bước không ghi gì, lượt sang "failed" và ghi bước hỏng để bấm lại đúng bước đó hoặc hoàn tác.
 */
class ChayLuotNhap implements ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    public int $timeout = 600;

    public function __construct(public int $luot, public string $buoc, public ?int $nguoi) {}

    public function handle(): void
    {
        $luot = ContentImport::query()->find($this->luot);

        if ($luot === null) {
            return;
        }

        $khoa = Cache::lock('nhap-noi-dung', 600);

        try {
            $khoa->block(30);
            DB::transaction(fn () => match ($this->buoc) {
                'nhap' => GhiNhap::nhap($luot, $this->nguoi),
                'xuat_ban' => GhiNhap::xuatBan($luot, $this->nguoi),
                'hoan_tac' => GhiNhap::hoanTac($luot, $this->nguoi),
                default => throw new InvalidArgumentException("Bước lạ: {$this->buoc}"),
            });
        } catch (Throwable $e) {
            Log::error('Lượt nhập hỏng', ['luot' => $this->luot, 'buoc' => $this->buoc, 'loi' => $e->getMessage()]);
            $luot->refresh();
            $meta = $luot->meta ?? [];
            $meta['buoc_hong'] = $this->buoc;
            $luot->update([
                'status' => 'failed', 'meta' => $meta, 'finished_at' => now()->getTimestamp(),
                'errors' => [...($luot->errors ?? []), ['kind' => 'error', 'code' => 'job', 'path' => $this->buoc, 'message' => mb_substr($e->getMessage(), 0, 300)]],
            ]);
        } finally {
            $khoa->release();
        }
    }
}
