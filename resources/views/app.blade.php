@php($giaoDien = \App\Support\GiaoDien::cuaRequest(request()))
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}"@if ($giaoDien === 'l') data-skin="l"@endif>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, interactive-widget=resizes-content">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>Lernbuch</title>
    @if (\App\Support\AmThanh::coBoGiong())
    <meta name="giong-doc" content="{{ rtrim((string) config('app.audio.url'), '/') }}">
    @endif
    <link rel="manifest" href="/manifest.webmanifest">
    <meta name="theme-color" content="{{ \App\Support\GiaoDien::mauThanh($giaoDien) }}">
    <link rel="apple-touch-icon" href="/icons/icon-192.png">
    <script nonce="{{ \Illuminate\Support\Facades\Vite::cspNonce() }}">
        // Áp giao diện và cỡ chữ đã lưu trước khi vẽ, để người dùng giao diện tối không thấy nền sáng chớp lên
        try {
            var s = JSON.parse(localStorage.getItem('lernbuch.caidat.v1') || '{}'), h = document.documentElement;
            if (s.theme === 'light' || s.theme === 'dark') h.dataset.theme = s.theme;
            else if (s.theme === 'auto') h.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
            if (s.fontSize === 'sm' || s.fontSize === 'md' || s.fontSize === 'lg') h.dataset.fontSize = s.fontSize;
            if (s.highContrast === true) h.dataset.contrast = 'high';
            if (s.reducedMotion === true) h.dataset.motion = 'reduce';
        } catch (e) {}
    </script>
    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/app/main.tsx'])
</head>
<body class="min-h-screen bg-paper text-ink antialiased">
    <div id="app"></div>
    <noscript>{{ __('Bạn cần bật JavaScript để dùng app học.') }}</noscript>
</body>
</html>
