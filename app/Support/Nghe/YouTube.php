<?php

namespace App\Support\Nghe;

/** Mã video từ link YouTube (G5 tuần 3). Chỉ đọc chuỗi, máy chủ không gọi YouTube. */
final class YouTube
{
    private const MAY_CHU = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com', 'youtu.be'];

    private const MA = '/^[A-Za-z0-9_-]{11}$/';

    public static function ma(string $url): ?string
    {
        $url = trim($url);

        if (! preg_match('#^https?://#i', $url)) {
            return null;
        }

        $p = parse_url($url);

        if (! is_array($p) || ! isset($p['host']) || ! in_array(strtolower($p['host']), self::MAY_CHU, true)) {
            return null;
        }

        $duong = $p['path'] ?? '/';
        $ma = null;

        if (strtolower($p['host']) === 'youtu.be') {
            $ma = explode('/', ltrim($duong, '/'))[0];
        } elseif (rtrim($duong, '/') === '/watch') {
            parse_str($p['query'] ?? '', $q);
            $ma = is_string($q['v'] ?? null) ? $q['v'] : null;
        } elseif (preg_match('#^/(?:shorts|embed|live)/([^/]+)/?$#', $duong, $m) === 1) {
            $ma = $m[1];
        }

        return is_string($ma) && preg_match(self::MA, $ma) === 1 ? $ma : null;
    }
}
