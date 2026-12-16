<?php

namespace App\Console\Commands;

use App\Models\Role;
use App\Models\User;
use App\Support\GiaoDien;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Auth;

/** Đổi giao diện chung của website (giao diện L, đợt 6): chạy trên máy chủ bằng workflow giao-dien, thay cho nút ở trang quản trị. */
class GiaoDienLenh extends Command
{
    protected $signature = 'app:giao-dien {ma : l hoặc cu} {--thu : chỉ in sẽ đổi gì, không ghi}';

    protected $description = 'Đổi giao diện chung của website (l hoặc cu)';

    public function handle(): int
    {
        $ma = (string) $this->argument('ma');

        if (! GiaoDien::hopLe($ma)) {
            $this->error('Giao diện không hợp lệ: '.$ma.' (chỉ nhận l hoặc cu).');

            return self::FAILURE;
        }

        $nguoi = User::role(Role::CAO_NHAT, 'web')->where('is_staff', true)->orderBy('id')->first();

        if (! $nguoi instanceof User) {
            $this->error('Chưa có quản trị cao nhất nào: tạo bằng app:create-admin trước.');

            return self::FAILURE;
        }

        $truoc = GiaoDien::chung();
        $this->line("Giao diện chung: {$truoc} → {$ma} (ghi tên {$nguoi->name})");

        if ($this->option('thu')) {
            $this->info('Chạy thử: chưa ghi gì.');

            return self::SUCCESS;
        }

        Auth::guard('web')->setUser($nguoi);
        GiaoDien::luu($ma, $nguoi);
        $this->info('Đã ghi. Giao diện chung bây giờ: '.GiaoDien::chung());

        return self::SUCCESS;
    }
}
