<?php

namespace App\Support\Loi;

use App\Http\Controllers\ServiceWorkerController;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Throwable;

/**
 * Sổ lỗi (G3 tuần 9, thay Sentry): mỗi loại lỗi một dòng error_events (khoá fingerprint), gặp lại thì đếm thêm.
 * Không ghi IP, đối số hàm, dữ liệu gửi lên hay đầu yêu cầu; email trong thông điệp bị che.
 * Mọi hàm ở đây không bao giờ ném lỗi: ghi sổ hỏng thì thôi, không làm hỏng thêm request đang lỗi.
 */
final class SoLoi
{
    public const NGUON = ['server', 'command', 'client'];

    public const LOAI_MAY = ['error', 'promise', 'react'];

    public const STACK_TOI_DA = 8000;

    private static bool $dangGhi = false;

    private static ?bool $coBang = null;

    public static function bat(): bool
    {
        if (! (bool) config('loi.ghi')) {
            return false;
        }

        try {
            return self::$coBang ??= Schema::hasTable('error_events');
        } catch (Throwable) {
            return false;
        }
    }

    /** Chỉ dùng trong test: quên đã dò bảng. */
    public static function quenChoTest(): void
    {
        self::$coBang = null;
    }

    public static function ghiNgoaiLe(Throwable $e): void
    {
        self::anToan(function () use ($e): void {
            // Đang phục vụ một request (có route) là lỗi máy chủ; còn lại là lệnh, lịch, hàng đợi
            $web = ! app()->runningInConsole() || request()->route() !== null;
            $nguon = $web ? 'server' : 'command';
            $viTri = self::tuongDoi($e->getFile()).':'.$e->getLine();
            $lop = $e::class;
            $yc = request();

            self::ghi([
                'fingerprint' => sha1($nguon.'|'.$lop.'|'.$viTri),
                'source' => $nguon,
                'class' => Str::limit($lop, 191, ''),
                'message' => self::thongDiep($e->getMessage() !== '' ? $e->getMessage() : $lop),
                'location' => Str::limit($viTri, 255, ''),
                'stack' => self::ngan(self::stack($e)),
                'context' => $web ? [
                    'method' => $yc->method(),
                    'path' => '/'.ltrim($yc->path(), '/'),
                    'route' => $yc->route()?->getName(),
                    'user_id' => $yc->user()?->getAuthIdentifier(),
                ] : ['command' => self::lenh()],
            ]);
        });
    }

    /**
     * Lỗi của app (POST loi-may).
     *
     * @param  array{kind: string, message: string, stack?: string|null, path?: string|null}  $d
     */
    public static function ghiMayKhach(User $user, array $d, ?string $ua): void
    {
        self::anToan(function () use ($user, $d, $ua): void {
            $duong = isset($d['path']) && $d['path'] !== '' ? (string) $d['path'] : null;
            $thongDiep = self::thongDiep($d['message']);
            $chuan = fn (?string $s) => $s === null ? '' : (string) preg_replace(['/[0-9A-HJKMNP-TV-Z]{26}/', '/\d+/'], '#', $s);

            self::ghi([
                'fingerprint' => sha1('client|'.$d['kind'].'|'.$chuan($thongDiep).'|'.$chuan($duong)),
                'source' => 'client',
                'class' => $d['kind'],
                'message' => $thongDiep,
                'location' => $duong !== null ? Str::limit($duong, 255, '') : null,
                'stack' => isset($d['stack']) && $d['stack'] !== '' ? self::ngan(self::cheEmail((string) $d['stack'])) : null,
                'context' => ['path' => $duong, 'ua' => $ua !== null ? Str::limit($ua, 120, '') : null, 'user_id' => $user->id],
            ]);
        });
    }

    /** @param array{fingerprint: string, source: string, class: string|null, message: string, location: string|null, stack: string|null, context: array<string, mixed>} $dong */
    private static function ghi(array $dong): void
    {
        if (! self::bat() || ! self::trongTran()) {
            return;
        }

        $bay = now()->getTimestamp();
        $doi = [
            'message' => $dong['message'],
            'stack' => $dong['stack'],
            'context' => json_encode($dong['context'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE),
            'build' => ServiceWorkerController::phienBan(),
            'last_seen_at' => $bay,
        ];

        if (self::capNhat($dong['fingerprint'], $doi) > 0) {
            return;
        }

        try {
            DB::table('error_events')->insert([
                ...$doi,
                'fingerprint' => $dong['fingerprint'],
                'source' => $dong['source'],
                'class' => $dong['class'],
                'location' => $dong['location'],
                'count' => 1,
                'first_seen_at' => $bay,
            ]);
        } catch (UniqueConstraintViolationException) {
            // Request khác vừa thêm cùng loại lỗi
            self::capNhat($dong['fingerprint'], $doi);
        }
    }

    /** @param array<string, mixed> $doi */
    private static function capNhat(string $fingerprint, array $doi): int
    {
        return DB::table('error_events')->where('fingerprint', $fingerprint)->update([
            ...$doi,
            'count' => DB::raw('count + 1'),
            // Lỗi đã xử lý mà gặp lại: mở lại, báo lại trong thư
            'notified_at' => DB::raw('CASE WHEN resolved_at IS NULL THEN notified_at ELSE NULL END'),
            'resolved_by' => DB::raw('CASE WHEN resolved_at IS NULL THEN resolved_by ELSE NULL END'),
            'resolved_at' => null,
        ]);
    }

    private static function trongTran(): bool
    {
        $khoa = 'so-loi:'.intdiv(now()->getTimestamp(), 60);
        Cache::add($khoa, 0, 120);

        return (int) Cache::increment($khoa) <= (int) config('loi.moi_phut');
    }

    private static function anToan(callable $viec): void
    {
        if (self::$dangGhi) {
            return;
        }

        self::$dangGhi = true;

        try {
            $viec();
        } catch (Throwable) {
            // Sổ lỗi hỏng (mất database, hết chỗ…): bỏ qua, log file vẫn có lỗi gốc
        } finally {
            self::$dangGhi = false;
        }
    }

    public static function thongDiep(string $chu): string
    {
        return Str::limit(self::cheEmail(trim($chu)), 500, '');
    }

    public static function cheEmail(string $chu): string
    {
        return (string) preg_replace('/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/', '[email]', $chu);
    }

    /** Mỗi khung một dòng "file:dòng Lớp::hàm", không có đối số. */
    private static function stack(Throwable $e): string
    {
        $dong = [];

        foreach ($e->getTrace() as $k) {
            $noi = isset($k['file']) ? self::tuongDoi((string) $k['file']).':'.($k['line'] ?? '?') : '[nội bộ]';
            $ham = (isset($k['class']) ? $k['class'].($k['type'] ?? '::') : '').($k['function']);
            $dong[] = $noi.' '.$ham;
        }

        return implode("\n", $dong);
    }

    private static function ngan(string $chu): string
    {
        return mb_substr($chu, 0, self::STACK_TOI_DA);
    }

    private static function tuongDoi(string $file): string
    {
        $goc = rtrim(base_path(), '/\\').DIRECTORY_SEPARATOR;

        return str_starts_with($file, $goc) ? str_replace('\\', '/', substr($file, strlen($goc))) : basename($file);
    }

    private static function lenh(): ?string
    {
        $argv = $_SERVER['argv'] ?? [];

        return is_array($argv) && isset($argv[1]) ? Str::limit((string) $argv[1], 60, '') : null;
    }
}
