{{-- Trang công khai cho tìm kiếm (G5 tuần 2). Không @vite (nonce đổi mỗi lần làm ETag đổi), không script, không phiên.
     Biến: $tieng, $tieuDe, $moTa, $dayDu (URL của trang), $cacTieng (tiếng → URL). Mọi chữ từ database in bằng {{ }}. --}}
@php
    $mac = $cacTieng['en'] ?? (array_values($cacTieng)[0] ?? $dayDu);
    $moTa = \Illuminate\Support\Str::limit(trim(preg_replace('/\s+/u', ' ', $moTa)), 157);
    $nutChinh = 'inline-flex min-h-11 items-center rounded-md bg-tim px-5 text-label font-semibold text-on-tim transition-colors duration-200 hover:bg-tim-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
    $giaoDien = \App\Support\GiaoDien::chung();
    $linkNho = 'inline-flex min-h-11 items-center text-ink-2 underline-offset-4 hover:text-tim hover:underline';
@endphp
<!DOCTYPE html>
<html lang="{{ $tieng }}"@if ($giaoDien === 'l') data-skin="l"@endif>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $tieuDe }}</title>
    <meta name="description" content="{{ $moTa }}">
    <link rel="canonical" href="{{ $dayDu }}">
    @foreach ($cacTieng as $l => $u)
        <link rel="alternate" hreflang="{{ $l }}" href="{{ $u }}">
    @endforeach
    <link rel="alternate" hreflang="x-default" href="{{ $mac }}">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Lernbuch">
    <meta property="og:title" content="{{ $tieuDe }}">
    <meta property="og:description" content="{{ $moTa }}">
    <meta property="og:url" content="{{ $dayDu }}">
    <meta property="og:locale" content="{{ $tieng === 'vi' ? 'vi_VN' : 'en_US' }}">
    <meta name="theme-color" content="{{ \App\Support\GiaoDien::mauThanh($giaoDien) }}">
    <link rel="stylesheet" href="{{ \Illuminate\Support\Facades\Vite::asset('resources/css/app.css') }}">
</head>
<body class="min-h-screen bg-paper text-ink antialiased selection:bg-tim-tint">
    <header class="lb-dau bg-box text-on-box">
        <div class="mx-auto flex min-h-14 max-w-2xl flex-wrap items-center gap-x-5 px-6">
            <a href="{{ \App\Support\CongKhai\CongKhai::duongChu($tieng) }}" class="lb-logo text-title font-extrabold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-box">Lernbuch</a>
            <a href="{{ \App\Support\CongKhai\CongKhai::duongMucLuc($tieng) }}" class="inline-flex min-h-11 items-center text-label font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-box">{{ __('Ngữ pháp tiếng Đức') }}</a>
        </div>
    </header>
    <main class="lb-vo relative mx-auto max-w-2xl py-10 pr-6 pl-16 sm:py-14">
        <span aria-hidden="true" class="lb-le absolute inset-y-0 left-10 w-[1.5px] bg-pen opacity-45"></span>
        @yield('noi-dung')
        <p class="mt-10">
            <a class="{{ $nutChinh }}" href="{{ \App\Support\CongKhai\CongKhai::duongChu($tieng) }}">{{ __('Học miễn phí với Lernbuch') }}</a>
        </p>
    </main>
    <footer class="lb-vo mx-auto max-w-2xl pr-6 pb-8 pl-16 text-label text-ink-2">
        <x-doi-ngon-ngu :duong="$cacTieng" />
        <nav aria-label="{{ __('Pháp lý') }}" class="mt-2 flex flex-wrap gap-x-4 text-label">
            <a href="{{ route('cong-khai.gia', ['tieng' => $tieng]) }}" class="{{ $linkNho }}">{{ __('gia.tieuDe') }}</a>
            <a href="{{ route('dieu-khoan') }}" class="{{ $linkNho }}">{{ __('Điều khoản') }}</a>
            <a href="{{ route('quyen-rieng-tu') }}" class="{{ $linkNho }}">{{ __('Quyền riêng tư') }}</a>
        </nav>
    </footer>
</body>
</html>
