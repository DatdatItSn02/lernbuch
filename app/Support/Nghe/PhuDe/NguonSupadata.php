<?php

namespace App\Support\Nghe\PhuDe;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Supadata, GET /transcript (đã kiểm tài liệu 05/12/2026: https://docs.supadata.ai/get-transcript, https://docs.supadata.ai/errors).
 * Chỉ gửi địa chỉ video dựng từ mã đã kiểm; mode=native (phụ đề có sẵn, 1 lượt), không bao giờ auto hay generate (AI chép tốn
 * 2 lượt mỗi phút). Khoá đi trong đầu x-api-key, không vào log; log chỉ có mã trạng thái và mã video, không có chữ phụ đề.
 */
final class NguonSupadata implements NguonPhuDe
{
    public const THAN_TOI_DA = 2 * 1024 * 1024;

    public function __construct(private readonly string $khoa, private readonly string $goc, private readonly int $choGiay) {}

    public function lay(string $videoId, string $ngonNgu): KetQuaPhuDe
    {
        try {
            $r = Http::withHeaders(['x-api-key' => $this->khoa, 'Accept' => 'application/json'])
                ->connectTimeout(min(5, $this->choGiay))->timeout($this->choGiay)
                ->get(rtrim($this->goc, '/').'/transcript', [
                    'url' => 'https://www.youtube.com/watch?v='.$videoId,
                    'lang' => $ngonNgu,
                    'text' => 'false',
                    'mode' => 'native',
                ]);
        } catch (ConnectionException) {
            Log::warning('Supadata không trả lời', ['video' => $videoId]);

            return KetQuaPhuDe::loi('error');
        }

        $ma = $r->status();

        if ($ma !== 200) {
            Log::warning('Supadata từ chối', ['status' => $ma, 'video' => $videoId]);
        }

        return match (true) {
            $ma === 206 => KetQuaPhuDe::loi('none', 1),
            in_array($ma, [403, 404], true) => KetQuaPhuDe::loi('video'),
            in_array($ma, [401, 402], true) => KetQuaPhuDe::loi('config'),
            $ma === 429 => KetQuaPhuDe::loi('limit'),
            $ma === 200 => self::docTraLoi($r->body()),
            default => KetQuaPhuDe::loi('error'),
        };
    }

    /** Thân trả lời 200 (text=false): {lang, availableLangs, content: [{text, offset, duration, lang}]}, thời gian tính bằng ms. */
    public static function docTraLoi(string $than): KetQuaPhuDe
    {
        if (strlen($than) > self::THAN_TOI_DA) {
            return KetQuaPhuDe::loi('error');
        }

        $j = json_decode($than, true);

        if (! is_array($j) || ! is_array($j['content'] ?? null)) {
            return KetQuaPhuDe::loi('error');
        }

        $manh = [];

        foreach ($j['content'] as $c) {
            $dau = is_array($c) ? ($c['offset'] ?? null) : null;
            $dai = is_array($c) ? ($c['duration'] ?? null) : null;

            if (! is_array($c) || ! is_string($c['text'] ?? null) || ! is_numeric($dau) || ! is_numeric($dai) || $dau < 0 || $dai < 0) {
                continue;
            }

            $manh[] = ['start_ms' => (int) $dau, 'end_ms' => (int) $dau + (int) $dai, 'text' => $c['text']];
        }

        if ($manh === []) {
            return KetQuaPhuDe::loi('none', 1);
        }

        $lang = is_string($j['lang'] ?? null) ? $j['lang'] : '';

        return KetQuaPhuDe::ok($lang, $manh);
    }
}
