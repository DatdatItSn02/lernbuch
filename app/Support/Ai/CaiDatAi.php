<?php

namespace App\Support\Ai;

use Illuminate\Support\Facades\DB;

/**
 * Cài đặt AI sửa trong trang quản trị (bảng settings, tên bắt đầu bằng "ai."). Mỗi lần gọi đọc lại từ database, không nhớ tạm:
 * bấm tắt khẩn cấp là có hiệu lực ngay ở lượt gọi kế tiếp. Ô thiếu hoặc sai kiểu thì dùng giá trị mặc định.
 */
final class CaiDatAi
{
    /** Khoá ngắn → giá trị mặc định; tên trong bảng settings là "ai." + khoá. */
    public const MAC_DINH = [
        'enabled' => false,
        'audience' => 'testers',
        'provider' => 'gemini',
        'default_model' => 'gemini-3.1-flash-lite',
        'rpm_cap' => 10,
        'rpd_cap' => 200,
        'max_concurrent' => 3,
        'daily_spend_cap_usd' => 20,
        'trial_daily_cap' => 50,
        'price_usd_per_mtok' => ['in' => 0.25, 'out' => 1.5],
        'min_age' => 18,
        // G5 việc lẻ 0: trần chi phí tháng, bậc trả tiền của Gemini, model và giá theo chức năng
        'monthly_spend_cap_usd' => 30,
        'paid_tier' => false,
        'models' => [],
        'prices' => ['gemini-3.1-flash-lite' => ['in' => 0.25, 'out' => 1.5, 'audio_in' => 0.5]],
        // G5 tuần 4: người học nhờ AI chép lời thoại video không có phụ đề (mặc định tắt, bật sau khi xem số đo)
        'transcribe_enabled' => false,
        'transcribe_max_minutes' => 10,
    ];

    /** Loại lượt AI chọn được model riêng (mọi loại có prompt, dịch máy, chép lời thoại). */
    public const LOAI_GOI_MODEL = ['translate', 'grammar', 'chat', 'lesson', 'lookup', 'doc', 'ask', 'word', 'answer', 'sentence', 'mt', 'transcribe', 'extract', 'read_q', 'write', 'speak'];

    public const GIA_TOI_DA = 20;

    private const MAU_MODEL = '/^[A-Za-z0-9._-]{1,60}$/';

    public const AI_DUNG = ['testers', 'adults'];

    public const NHA_CUNG_CAP = ['gemini', 'openai_compatible'];

    /** Điều khoản Gemini API: người dùng phải từ 18 tuổi. Ô trong admin không hạ được dưới mức này. */
    public const TUOI_SAN = 18;

    /** @return array{enabled: bool, audience: string, provider: string, default_model: string, rpm_cap: int, rpd_cap: int, max_concurrent: int, daily_spend_cap_usd: int|float, trial_daily_cap: int, price_usd_per_mtok: array{in: int|float, out: int|float}, min_age: int, monthly_spend_cap_usd: int|float, paid_tier: bool, transcribe_enabled: bool, transcribe_max_minutes: int, models: array<string, string>, prices: array<string, array{in: int|float, out: int|float, audio_in: int|float}>} */
    public static function tatCa(): array
    {
        $ra = self::MAC_DINH;

        foreach (DB::table('settings')->where('name', 'like', 'ai.%')->get(['name', 'value']) as $dong) {
            $khoa = substr((string) $dong->name, 3);
            $giaTri = json_decode((string) $dong->value, true);

            if (array_key_exists($khoa, $ra) && self::hopLe($khoa, $giaTri)) {
                $ra[$khoa] = $giaTri;
            }
        }

        /** @var array{enabled: bool, audience: string, provider: string, default_model: string, rpm_cap: int, rpd_cap: int, max_concurrent: int, daily_spend_cap_usd: int|float, trial_daily_cap: int, price_usd_per_mtok: array{in: int|float, out: int|float}, min_age: int, monthly_spend_cap_usd: int|float, paid_tier: bool, transcribe_enabled: bool, transcribe_max_minutes: int, models: array<string, string>, prices: array<string, array{in: int|float, out: int|float, audio_in: int|float}>} $ra */
        return $ra;
    }

    /** Tuổi tối thiểu thật sự dùng: không bao giờ dưới 18. @param array{min_age: int} $cd */
    public static function tuoiToiThieu(array $cd): int
    {
        return max(self::TUOI_SAN, $cd['min_age']);
    }

    public static function hopLe(string $khoa, mixed $giaTri): bool
    {
        $so = fn (mixed $v, float $tu, float $den) => (is_int($v) || is_float($v)) && $v >= $tu && $v <= $den;
        $nguyen = fn (mixed $v, int $tu, int $den) => is_int($v) && $v >= $tu && $v <= $den;

        return match ($khoa) {
            'enabled' => is_bool($giaTri),
            'audience' => in_array($giaTri, self::AI_DUNG, true),
            'provider' => in_array($giaTri, self::NHA_CUNG_CAP, true),
            'default_model' => is_string($giaTri) && preg_match('/^[A-Za-z0-9._-]{1,60}$/', $giaTri) === 1,
            'rpm_cap' => $nguyen($giaTri, 1, 10000),
            'rpd_cap' => $nguyen($giaTri, 1, 1000000),
            'max_concurrent' => $nguyen($giaTri, 1, 10),
            'daily_spend_cap_usd' => $so($giaTri, 0.1, 1000),
            'trial_daily_cap' => $nguyen($giaTri, 0, 500),
            'price_usd_per_mtok' => is_array($giaTri) && array_keys($giaTri) === ['in', 'out'] && $so($giaTri['in'], 0, 1000) && $so($giaTri['out'], 0, 1000),
            'min_age' => $nguyen($giaTri, 0, 120),
            'monthly_spend_cap_usd' => $so($giaTri, 0.1, 10000),
            'paid_tier' => is_bool($giaTri),
            'transcribe_enabled' => is_bool($giaTri),
            'transcribe_max_minutes' => $nguyen($giaTri, 1, 30),
            'models' => is_array($giaTri) && self::modelsHopLe($giaTri),
            'prices' => is_array($giaTri) && self::pricesHopLe($giaTri),
            default => false,
        };
    }

    /**
     * Lưu những ô có trong $thayDoi và hợp lệ; ô lạ hoặc sai thì bỏ qua (trang quản trị đã báo lỗi từng ô trước khi gọi).
     *
     * @param  array<string, mixed>  $thayDoi
     */
    public static function luu(array $thayDoi, ?int $nguoiSua): void
    {
        $dong = [];

        foreach ($thayDoi as $khoa => $giaTri) {
            if ($khoa !== 'min_age' && array_key_exists($khoa, self::MAC_DINH) && self::hopLe($khoa, $giaTri)) {
                $dong[] = ['name' => 'ai.'.$khoa, 'value' => json_encode($giaTri), 'is_secret' => 0, 'updated_at' => now()->getTimestamp(), 'updated_by' => $nguoiSua];
            }
        }

        if ($dong !== []) {
            DB::table('settings')->upsert($dong, ['name'], ['value', 'updated_at', 'updated_by']);
        }
    }

    /** Model của một loại lượt AI: model riêng nếu có, không thì model mặc định. @param array<string, mixed> $cd kết quả của tatCa() */
    public static function model(array $cd, string $loai): string
    {
        $rieng = is_array($cd['models'] ?? null) ? ($cd['models'][$loai] ?? null) : null;

        return is_string($rieng) ? $rieng : (is_string($cd['default_model'] ?? null) ? $cd['default_model'] : self::MAC_DINH['default_model']);
    }

    /**
     * Giá của một model (USD cho 1 triệu token): bảng giá riêng nếu có, không thì giá mặc định, giá âm thanh vào bằng giá vào.
     *
     * @param  array<string, mixed>  $cd  kết quả của tatCa()
     * @return array{in: int|float, out: int|float, audio_in: int|float}
     */
    public static function gia(array $cd, string $model): array
    {
        $bang = is_array($cd['prices'] ?? null) ? $cd['prices'] : [];

        if (is_array($bang[$model] ?? null) && self::pricesHopLe([$model => $bang[$model]])) {
            /** @var array{in: int|float, out: int|float, audio_in: int|float} $g */
            $g = $bang[$model];

            return $g;
        }

        $mac = is_array($cd['price_usd_per_mtok'] ?? null) && self::hopLe('price_usd_per_mtok', $cd['price_usd_per_mtok'])
            ? $cd['price_usd_per_mtok'] : self::MAC_DINH['price_usd_per_mtok'];

        return ['in' => $mac['in'], 'out' => $mac['out'], 'audio_in' => $mac['in']];
    }

    /** @param array<mixed> $m */
    private static function modelsHopLe(array $m): bool
    {
        foreach ($m as $loai => $model) {
            if (! in_array($loai, self::LOAI_GOI_MODEL, true) || ! is_string($model) || preg_match(self::MAU_MODEL, $model) !== 1) {
                return false;
            }
        }

        return true;
    }

    /** @param array<mixed> $p */
    private static function pricesHopLe(array $p): bool
    {
        if (count($p) > self::GIA_TOI_DA) {
            return false;
        }

        $so = fn (mixed $v) => (is_int($v) || is_float($v)) && $v >= 0 && $v <= 1000;

        foreach ($p as $model => $g) {
            if (! is_string($model) || preg_match(self::MAU_MODEL, $model) !== 1 || ! is_array($g)
                || array_keys($g) !== ['in', 'out', 'audio_in'] || ! $so($g['in']) || ! $so($g['out']) || ! $so($g['audio_in'])) {
                return false;
            }
        }

        return true;
    }

    /**
     * Đọc ô "Model riêng cho từng chức năng": mỗi dòng "loại = model". Sai thì trả chuỗi báo lỗi có số dòng.
     *
     * @return array<string, string>|string
     */
    public static function docModels(string $chu): array|string
    {
        $ra = [];

        foreach (preg_split('/\R/', $chu) ?: [] as $i => $dong) {
            $dong = trim($dong);
            $so = $i + 1;

            if ($dong === '') {
                continue;
            }

            $phan = array_map('trim', explode('=', $dong, 2));

            if (count($phan) !== 2 || $phan[0] === '' || $phan[1] === '') {
                return "Dòng {$so}: cần dạng \"loại = model\".";
            }

            [$loai, $model] = $phan;

            if (! in_array($loai, self::LOAI_GOI_MODEL, true)) {
                return "Dòng {$so}: loại \"{$loai}\" không có.";
            }

            if (isset($ra[$loai])) {
                return "Dòng {$so}: loại \"{$loai}\" ghi hai lần.";
            }

            if (preg_match(self::MAU_MODEL, $model) !== 1) {
                return "Dòng {$so}: tên model chỉ gồm chữ, số, dấu chấm, gạch ngang, gạch dưới (tối đa 60 ký tự).";
            }

            $ra[$loai] = $model;
        }

        return $ra;
    }

    /** @param array<string, string> $m */
    public static function xuatModels(array $m): string
    {
        return implode("\n", array_map(fn ($loai, $model) => "{$loai} = {$model}", array_keys($m), $m));
    }

    /**
     * Đọc ô "Giá theo model": mỗi dòng "model = giá vào, giá ra, giá âm thanh vào" (dấu chấm thập phân). Sai thì trả chuỗi báo lỗi có số dòng.
     *
     * @return array<string, array{in: int|float, out: int|float, audio_in: int|float}>|string
     */
    public static function docPrices(string $chu): array|string
    {
        $ra = [];

        foreach (preg_split('/\R/', $chu) ?: [] as $i => $dong) {
            $dong = trim($dong);
            $so = $i + 1;

            if ($dong === '') {
                continue;
            }

            $phan = array_map('trim', explode('=', $dong, 2));

            if (count($phan) !== 2 || $phan[0] === '') {
                return "Dòng {$so}: cần dạng \"model = giá vào, giá ra, giá âm thanh vào\".";
            }

            [$model, $giaChu] = $phan;

            if (preg_match(self::MAU_MODEL, $model) !== 1) {
                return "Dòng {$so}: tên model chỉ gồm chữ, số, dấu chấm, gạch ngang, gạch dưới (tối đa 60 ký tự).";
            }

            if (isset($ra[$model])) {
                return "Dòng {$so}: model \"{$model}\" ghi hai lần.";
            }

            $cacSo = array_map('trim', explode(',', $giaChu));

            if (count($cacSo) !== 3) {
                return "Dòng {$so}: cần đúng ba giá (vào, ra, âm thanh vào), cách nhau bằng dấu phẩy.";
            }

            $gia = [];

            foreach ($cacSo as $c) {
                if (preg_match('/^\d{1,4}(\.\d{1,6})?$/', $c) !== 1 || (float) $c > 1000) {
                    return "Dòng {$so}: giá phải là số từ 0 đến 1000, dấu chấm thập phân.";
                }

                $f = (float) $c;
                $gia[] = floor($f) === $f ? (int) $f : $f;
            }

            $ra[$model] = ['in' => $gia[0], 'out' => $gia[1], 'audio_in' => $gia[2]];

            if (count($ra) > self::GIA_TOI_DA) {
                return 'Tối đa '.self::GIA_TOI_DA.' model.';
            }
        }

        return $ra;
    }

    /** @param array<string, array{in: int|float, out: int|float, audio_in: int|float}> $p */
    public static function xuatPrices(array $p): string
    {
        $chu = fn (int|float $v) => rtrim(rtrim(number_format((float) $v, 6, '.', ''), '0'), '.');

        return implode("\n", array_map(fn ($model, $g) => "{$model} = {$chu($g['in'])}, {$chu($g['out'])}, {$chu($g['audio_in'])}", array_keys($p), $p));
    }
}
