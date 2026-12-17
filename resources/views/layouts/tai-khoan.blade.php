@php($giaoDien = \App\Support\GiaoDien::cuaRequest(request()))
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}"@if ($giaoDien === 'l') data-skin="l"@endif>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>@yield('tieu-de') · Lernbuch</title>
    <link rel="manifest" href="/manifest.webmanifest">
    <meta name="theme-color" content="{{ \App\Support\GiaoDien::mauThanh($giaoDien) }}">
    @vite(['resources/css/app.css'])
</head>
<body class="min-h-screen bg-paper text-ink antialiased">
    <header class="lb-dau bg-box text-on-box">
        <div class="mx-auto flex min-h-14 max-w-xl items-center px-6">
            <a href="{{ route('home') }}" class="lb-logo text-title font-extrabold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-box">Lernbuch</a>
        </div>
    </header>
    <main class="lb-vo relative mx-auto max-w-xl py-10 pr-6 pl-14 sm:py-14">
        <span aria-hidden="true" class="lb-le absolute inset-y-0 left-8 w-[1.5px] bg-pen opacity-45"></span>
        <h1 class="text-headline font-bold">@yield('tieu-de')</h1>
        @if (session('status') && session('status') !== 'verification-link-sent')
            <p role="status" class="mt-4 rounded-md border border-line bg-tim-tint px-4 py-3 text-body">{{ session('status') }}</p>
        @endif
        @yield('noi-dung')
        {{-- Trang lỗi (errors/khung.blade.php) ẩn form đổi tiếng, chỉ giữ đường kẻ --}}
        @hasSection('an-doi-ngon-ngu')
            <div class="mt-10 border-t border-line pt-1"></div>
        @else
            <x-doi-ngon-ngu class="mt-10 border-t border-line pt-3" />
        @endif
        <nav aria-label="{{ __('Pháp lý') }}" class="mt-2 flex flex-wrap gap-x-4 text-label">
            <a href="{{ route('dieu-khoan') }}" class="inline-flex min-h-11 items-center text-ink-2 underline-offset-4 hover:text-tim hover:underline">{{ __('Điều khoản') }}</a>
            <a href="{{ route('quyen-rieng-tu') }}" class="inline-flex min-h-11 items-center text-ink-2 underline-offset-4 hover:text-tim hover:underline">{{ __('Quyền riêng tư') }}</a>
        </nav>
    </main>
</body>
</html>
