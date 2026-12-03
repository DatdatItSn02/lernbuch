<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ __('Lernbuch: học tiếng Đức cho người Việt') }}</title>
    <link rel="manifest" href="/manifest.webmanifest">
    <meta name="theme-color" content="#2d2364">
    @vite(['resources/css/app.css'])
</head>
<body class="min-h-screen bg-paper text-ink antialiased">
    <header class="bg-box text-on-box">
        <p class="mx-auto max-w-2xl px-6 py-3 text-label">{{ __('Bản đang xây dựng') }}</p>
    </header>
    <main class="relative mx-auto max-w-2xl py-14 pr-6 pl-16">
        <span aria-hidden="true" class="absolute inset-y-0 left-10 w-[1.5px] bg-pen opacity-45"></span>
        <h1 class="text-display font-extrabold">Lernbuch</h1>
        <p class="mt-4 text-title font-semibold">{{ __('Học tiếng Đức cho người Việt, từ A1 đến B2. Trang đang được xây dựng.') }}</p>
        <p class="mt-6 text-ink-2" lang="de">Ich möchte zwei Brötchen. Die Straße ist schön. Äpfel, Übung, Größe.</p>
        <p class="mt-2 text-ink-2" lang="vi">Chữ có dấu: ắ ằ ẳ ẵ ặ · ế ề ể ễ ệ · ố ồ ổ ỗ ộ · ư ơ đ · Ä Ö Ü ẞ</p>
        <p class="mt-10">
            <a class="inline-flex min-h-11 items-center rounded-md bg-tim px-5 text-label font-semibold text-on-tim transition-colors duration-200 hover:bg-tim-strong" href="{{ route('app') }}">{{ __('Mở app học') }}</a>
        </p>
    </main>
    <footer class="mx-auto max-w-2xl pr-6 pb-8 pl-16 text-label text-ink-2">
        <x-doi-ngon-ngu />
        <nav aria-label="{{ __('Pháp lý') }}" class="mt-2 flex flex-wrap gap-x-4 text-label">
            <a href="{{ route('dieu-khoan') }}" class="inline-flex min-h-11 items-center text-ink-2 underline-offset-4 hover:text-tim hover:underline">{{ __('Điều khoản') }}</a>
            <a href="{{ route('quyen-rieng-tu') }}" class="inline-flex min-h-11 items-center text-ink-2 underline-offset-4 hover:text-tim hover:underline">{{ __('Quyền riêng tư') }}</a>
        </nav>
        {{-- Giữ nguyên "Bản <tên bản>" ở mọi tiếng: bước deploy dò chữ này để biết web đã chạy bản mới --}}
        <p class="mt-2">Bản {{ config('app.release') }}</p>
    </footer>
</body>
</html>
