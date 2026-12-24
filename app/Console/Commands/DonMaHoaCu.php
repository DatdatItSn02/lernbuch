<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * Sau khi máy chủ có APP_KEY mới (chuyển máy chủ, hoặc đổi khoá vì khoá cũ có thể đã lộ): mã xác thực hai bước của tài khoản
 * được mã hoá bằng khoá cũ nên không đọc được nữa, và đăng nhập sẽ hỏng ở bước nhập mã. Lệnh này tìm các tài khoản như vậy
 * rồi gỡ xác thực hai bước của họ: họ đăng nhập bằng mật khẩu và bật lại ở Cài đặt. Tài khoản mà mã còn đọc được thì giữ nguyên.
 * deploy/remote-deploy.sh gọi lệnh này ngay sau khi sinh APP_KEY mới. Khoá thông báo đẩy tự sinh lại (KhoaPush), không cần
 * làm gì ở đây. Chỉ in số đếm, không in email. --thu chỉ đếm.
 */
class DonMaHoaCu extends Command
{
    protected $signature = 'app:don-ma-hoa-cu {--thu : Chỉ đếm số tài khoản sẽ gỡ, không sửa}';

    protected $description = 'Gỡ xác thực hai bước của tài khoản có mã không còn giải mã được bằng APP_KEY hiện tại';

    public function handle(): int
    {
        $hong = [];
        $con = 0;

        DB::table('users')
            ->where(fn ($q) => $q->whereNotNull('two_factor_secret')->orWhereNotNull('two_factor_recovery_codes'))
            ->orderBy('id')
            ->select(['id', 'two_factor_secret', 'two_factor_recovery_codes'])
            ->chunkById(500, function ($dong) use (&$hong, &$con): void {
                foreach ($dong as $d) {
                    if (self::docDuoc($d->two_factor_secret) && self::docDuoc($d->two_factor_recovery_codes)) {
                        $con++;
                    } else {
                        $hong[] = (int) $d->id;
                    }
                }
            });

        if ($this->option('thu')) {
            $this->line(sprintf('Thử (chưa sửa): %d tài khoản có mã hai bước không còn đọc được, %d tài khoản còn dùng được', count($hong), $con));

            return self::SUCCESS;
        }

        foreach (array_chunk($hong, 500) as $lo) {
            DB::table('users')->whereIn('id', $lo)->update([
                'two_factor_secret' => null,
                'two_factor_recovery_codes' => null,
                'two_factor_confirmed_at' => null,
                'updated_at' => now()->getTimestamp(),
            ]);
        }

        $this->info(sprintf('Đã gỡ xác thực hai bước của %d tài khoản (mã không còn đọc được); %d tài khoản còn dùng được', count($hong), $con));

        return self::SUCCESS;
    }

    private static function docDuoc(?string $ma): bool
    {
        if ($ma === null || $ma === '') {
            return true;
        }

        try {
            Crypt::decrypt($ma);

            return true;
        } catch (Throwable) {
            return false;
        }
    }
}
