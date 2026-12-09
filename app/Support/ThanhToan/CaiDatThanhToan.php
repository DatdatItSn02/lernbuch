<?php

namespace App\Support\ThanhToan;

use App\Models\User;
use App\Support\Goi\Goi;
use App\Support\NhatKy;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Cài đặt thanh toán (G4 tuần 3) trong bảng settings, tên "billing." + khoá: trạng thái bán, người mua thử, tài khoản nhận
 * tiền in trên mã QR. Mỗi lần gọi đọc lại database. Khoá webhook SePay không nằm ở đây mà ở .env (config thanh-toan).
 */
final class CaiDatThanhToan
{
    public const MAC_DINH = [
        'sales' => 'off',
        'tester_emails' => [],
        'bank_bin' => '',
        'account_number' => '',
        'account_name' => '',
        // G4 tuần 4: cho người học dùng thử Premium một lần (DungThu)
        'trial' => false,
        // Cổng mở bán: người bán (hiện ở Điều khoản, trang Bảng giá, biên nhận), đối soát với SePay
        'seller_name' => '',
        'seller_address' => '',
        'seller_tax_id' => '',
        'seller_phone' => '',
        'bct_url' => '',
        'reconcile' => 'off',
    ];

    public const DOI_SOAT = ['off', 'report', 'auto'];

    public const BAN = ['off', 'testers', 'on'];

    public const EMAIL_TOI_DA = 20;

    /** @return array{sales: string, tester_emails: list<string>, bank_bin: string, account_number: string, account_name: string, trial: bool, seller_name: string, seller_address: string, seller_tax_id: string, seller_phone: string, bct_url: string, reconcile: string} */
    public static function tatCa(): array
    {
        $ra = self::MAC_DINH;

        foreach (DB::table('settings')->where('name', 'like', 'billing.%')->get(['name', 'value']) as $dong) {
            $khoa = substr((string) $dong->name, 8);
            $giaTri = json_decode((string) $dong->value, true);

            if (array_key_exists($khoa, $ra) && self::hopLe($khoa, $giaTri)) {
                $ra[$khoa] = $giaTri;
            }
        }

        /** @var array{sales: string, tester_emails: list<string>, bank_bin: string, account_number: string, account_name: string, trial: bool, seller_name: string, seller_address: string, seller_tax_id: string, seller_phone: string, bct_url: string, reconcile: string} $ra */
        return $ra;
    }

    public static function hopLe(string $khoa, mixed $giaTri): bool
    {
        return match ($khoa) {
            'sales' => in_array($giaTri, self::BAN, true),
            'tester_emails' => is_array($giaTri) && array_is_list($giaTri) && count($giaTri) <= self::EMAIL_TOI_DA
                && count(array_filter($giaTri, fn ($e) => is_string($e) && filter_var($e, FILTER_VALIDATE_EMAIL) !== false)) === count($giaTri),
            'bank_bin' => $giaTri === '' || (is_string($giaTri) && array_key_exists($giaTri, VietQr::NGAN_HANG)),
            'account_number' => $giaTri === '' || (is_string($giaTri) && preg_match('/^[A-Za-z0-9]{6,19}$/', $giaTri) === 1),
            'account_name' => $giaTri === '' || (is_string($giaTri) && preg_match('/^[A-Z0-9 ]{2,50}$/', $giaTri) === 1),
            'trial' => is_bool($giaTri),
            'seller_name' => is_string($giaTri) && mb_strlen($giaTri) <= 120,
            'seller_address' => is_string($giaTri) && mb_strlen($giaTri) <= 255,
            'seller_tax_id' => $giaTri === '' || (is_string($giaTri) && preg_match('/^[0-9-]{10,14}$/', $giaTri) === 1),
            'seller_phone' => $giaTri === '' || (is_string($giaTri) && preg_match('/^[0-9+ ]{8,20}$/', $giaTri) === 1),
            'bct_url' => $giaTri === '' || (is_string($giaTri) && str_starts_with($giaTri, 'https://online.gov.vn/') && mb_strlen($giaTri) <= 255),
            'reconcile' => in_array($giaTri, self::DOI_SOAT, true),
            default => false,
        };
    }

    /** Ba ô tài khoản nhận tiền đã đủ. @param array<string, mixed>|null $cd */
    public static function coTaiKhoan(?array $cd = null): bool
    {
        $cd ??= self::tatCa();

        return $cd['bank_bin'] !== '' && $cd['account_number'] !== '' && $cd['account_name'] !== '';
    }

    /** @return array{live: ?string, test: ?string} */
    public static function khoa(): array
    {
        $doc = fn (mixed $v) => is_string($v) && $v !== '' ? $v : null;

        return ['live' => $doc(config('thanh-toan.sepay.secret')), 'test' => $doc(config('thanh-toan.sepay.secret_test'))];
    }

    /** Token API của SePay (đối soát), null khi chưa đặt. */
    public static function tokenApi(): ?string
    {
        $v = config('thanh-toan.sepay.api_token');

        return is_string($v) && $v !== '' ? $v : null;
    }

    /** Người bán khi đã có tên và địa chỉ. @return array{name: string, address: string, tax_id: string, phone: string, bct_url: string}|null */
    public static function nguoiBan(): ?array
    {
        $cd = self::tatCa();

        if ($cd['seller_name'] === '' || $cd['seller_address'] === '') {
            return null;
        }

        return ['name' => $cd['seller_name'], 'address' => $cd['seller_address'], 'tax_id' => $cd['seller_tax_id'], 'phone' => $cd['seller_phone'], 'bct_url' => $cd['bct_url']];
    }

    /** Người này thấy nút Mua và tạo được đơn (chưa tính khách xem thử, nhân viên: DonHang chặn riêng). */
    public static function choMua(User $u): bool
    {
        $cd = self::tatCa();

        if (! self::coTaiKhoan($cd)) {
            return false;
        }

        return $cd['sales'] === 'on'
            || ($cd['sales'] === 'testers' && in_array(mb_strtolower((string) $u->email), $cd['tester_emails'], true));
    }

    /**
     * Lưu cả năm ô từ trang Thanh toán. Ô sai hoặc trạng thái bán chưa đủ điều kiện thì ném lỗi theo tên ô, không lưu gì.
     *
     * @param  array<string, mixed>  $vao
     *
     * @throws ValidationException
     */
    public static function luu(array $vao, ?int $nhanVien): void
    {
        $moi = self::chuanHoa($vao);
        $loi = [];

        foreach ($moi as $khoa => $giaTri) {
            if (! self::hopLe($khoa, $giaTri)) {
                $loi[$khoa] = match ($khoa) {
                    'tester_emails' => 'Tối đa '.self::EMAIL_TOI_DA.' email, mỗi dòng một email hợp lệ.',
                    'account_number' => 'Số tài khoản 6 đến 19 chữ hoặc số, không dấu cách.',
                    'account_name' => 'Tên viết hoa, không dấu, 2 đến 50 ký tự.',
                    'bank_bin' => 'Chọn một ngân hàng trong danh sách.',
                    'seller_name' => 'Tên người bán tối đa 120 ký tự.',
                    'seller_address' => 'Địa chỉ tối đa 255 ký tự.',
                    'seller_tax_id' => 'Mã số thuế 10 đến 14 chữ số (có thể có gạch).',
                    'seller_phone' => 'Điện thoại 8 đến 20 chữ số.',
                    'bct_url' => 'Đường dẫn phải bắt đầu bằng https://online.gov.vn/',
                    'reconcile' => 'Chọn Tắt, Chỉ báo hoặc Tự nhận.',
                    default => 'Giá trị không hợp lệ.',
                };
            }
        }

        if ($loi === []) {
            $khoa = self::khoa();
            $coTk = self::coTaiKhoan($moi);

            if ($moi['sales'] === 'testers' && (! $coTk || ($khoa['live'] === null && $khoa['test'] === null))) {
                $loi['sales'] = 'Cần đủ ngân hàng, số và tên tài khoản, và ít nhất một khoá webhook (Live hoặc Test) trước khi cho người mua thử.';
            }

            if ($moi['sales'] === 'on' && (! $coTk || $khoa['live'] === null || Goi::dangBan()->isEmpty())) {
                $loi['sales'] = 'Cần đủ tài khoản nhận tiền, khoá webhook Live và ít nhất một gói đang bán (có giá) trước khi mở bán.';
            } elseif ($moi['sales'] === 'on' && ($moi['seller_name'] === '' || $moi['seller_address'] === '')) {
                $loi['sales'] = 'Cần điền tên và địa chỉ người bán (nhóm Người bán) trước khi mở bán.';
            }

            if ($moi['reconcile'] !== 'off' && self::tokenApi() === null) {
                $loi['reconcile'] = 'Chưa có token API của SePay (GitHub Secret SEPAY_API_TOKEN).';
            }
        }

        if ($loi !== []) {
            throw ValidationException::withMessages($loi);
        }

        $truoc = self::tatCa();
        $bay = now()->getTimestamp();
        DB::table('settings')->upsert(
            array_map(fn ($k) => ['name' => 'billing.'.$k, 'value' => json_encode($moi[$k]), 'is_secret' => 0, 'updated_at' => $bay, 'updated_by' => $nhanVien], array_keys($moi)),
            ['name'],
            ['value', 'updated_at', 'updated_by'],
        );
        NhatKy::ghi('billing.settings', null, $truoc, $moi);
    }

    /**
     * @param  array<string, mixed>  $vao
     * @return array{sales: mixed, tester_emails: mixed, bank_bin: mixed, account_number: mixed, account_name: mixed, trial: bool, seller_name: mixed, seller_address: mixed, seller_tax_id: mixed, seller_phone: mixed, bct_url: mixed, reconcile: mixed}
     */
    private static function chuanHoa(array $vao): array
    {
        $email = $vao['tester_emails'] ?? [];

        if (is_string($email)) {
            $email = preg_split('/[\s,;]+/', $email, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        }

        if (is_array($email)) {
            $email = array_values(array_unique(array_map(fn ($e) => mb_strtolower(trim((string) $e)), $email)));
        }

        $chu = fn (string $k) => is_string($vao[$k] ?? null) ? trim($vao[$k]) : ($vao[$k] ?? '');

        return [
            'sales' => $vao['sales'] ?? 'off',
            'tester_emails' => $email,
            'bank_bin' => $chu('bank_bin'),
            'account_number' => is_string($vao['account_number'] ?? null) ? str_replace(' ', '', $vao['account_number']) : ($vao['account_number'] ?? ''),
            'account_name' => $chu('account_name'),
            'trial' => (bool) ($vao['trial'] ?? false),
            'seller_name' => $chu('seller_name'),
            'seller_address' => $chu('seller_address'),
            'seller_tax_id' => $chu('seller_tax_id'),
            'seller_phone' => $chu('seller_phone'),
            'bct_url' => $chu('bct_url'),
            'reconcile' => $vao['reconcile'] ?? 'off',
        ];
    }
}
