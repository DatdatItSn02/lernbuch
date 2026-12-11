@php
    use App\Http\Middleware\KhachXemThu;
    use App\Support\CongKhai\CongKhai;
    use App\Support\NgonNgu;
    use App\Support\QuanTri\DangNhapWebsite;
    use App\Support\TaiKhoan\TranDangKy;
    use App\Support\TrangChu;

    $dangNhapBat = DangNhapWebsite::bat();
    $nguoi = auth()->user();
    $daVao = $nguoi !== null && ! KhachXemThu::la($nguoi);
    $so = TrangChu::soLieu();
    $tachNghin = app()->getLocale() === 'vi' ? '.' : ',';
    $s = fn (int $n) => number_format($n, 0, ',', $tachNghin);
    $diem = [
        __('Thẻ từ có lịch ôn tự điều chỉnh theo trí nhớ của bạn.'),
        __('Bài ngữ pháp theo chương, mỗi chương có bài tập.'),
        __('Nhiều cách luyện: lật thẻ, trắc nghiệm, gõ từ, nghe, xếp câu, ghép cặp.'),
        __('Học được khi mất mạng; tiến độ tự gửi khi có mạng lại.'),
        __('Giao diện tiếng Anh hoặc tiếng Việt; nghĩa của từ bằng tiếng Việt, Anh, Trung.'),
    ];
    $nutChinh = 'inline-flex min-h-11 items-center rounded-md bg-tim px-5 text-label font-semibold text-on-tim transition-colors duration-200 hover:bg-tim-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
    // G5 tuần 2: "/vi", "/en" là trang chủ theo tiếng (TrangChuController); "/" theo tiếng người xem
    $tiengDuong = $tiengDuong ?? null;
    $giaoDien = \App\Support\GiaoDien::cuaRequest(request());
    $dayDu = $tiengDuong !== null ? CongKhai::duongChu($tiengDuong) : url('/');
    $cacTieng = collect(NgonNgu::giaoDien())->mapWithKeys(fn (string $l) => [$l => CongKhai::duongChu($l)])->all();
    $nutPhu = 'inline-flex min-h-11 items-center rounded-md border border-line bg-sheet px-5 text-label font-semibold text-tim transition-colors duration-200 hover:bg-tim-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
@endphp
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}"@if ($giaoDien === 'l') data-skin="l"@endif>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ __('Lernbuch: học tiếng Đức cho người Việt') }}</title>
    <meta name="description" content="{{ __('Học tiếng Đức từ A1 đến B2: từ vựng, ngữ pháp và bài tập trong một cuốn sổ.') }}">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Lernbuch">
    <meta property="og:title" content="{{ __('Lernbuch: học tiếng Đức cho người Việt') }}">
    <meta property="og:description" content="{{ __('Học tiếng Đức từ A1 đến B2: từ vựng, ngữ pháp và bài tập trong một cuốn sổ.') }}">
    <meta property="og:url" content="{{ $dayDu }}">
    <meta property="og:locale" content="{{ app()->getLocale() === 'vi' ? 'vi_VN' : 'en_US' }}">
    <link rel="canonical" href="{{ $dayDu }}">
    @foreach ($cacTieng as $l => $u)
        <link rel="alternate" hreflang="{{ $l }}" href="{{ $u }}">
    @endforeach
    <link rel="alternate" hreflang="x-default" href="{{ url('/') }}">
    <link rel="manifest" href="/manifest.webmanifest">
    <meta name="theme-color" content="{{ \App\Support\GiaoDien::mauThanh($giaoDien) }}">
    @vite(['resources/css/app.css'])
</head>
<body class="min-h-screen bg-paper text-ink antialiased selection:bg-tim-tint">
    <header class="bg-box text-on-box">
        <div class="mx-auto max-w-2xl px-6 py-3">
            <p class="text-title font-extrabold">Lernbuch <span class="ml-1 align-middle text-label font-semibold opacity-80">Beta</span></p>
        </div>
    </header>
    <main class="relative mx-auto max-w-2xl py-14 pr-6 pl-16">
        <span aria-hidden="true" class="absolute inset-y-0 left-10 w-[1.5px] bg-pen opacity-45"></span>
        <h1 class="text-headline font-bold text-balance">{{ __('Học tiếng Đức từ A1 đến B2: từ vựng, ngữ pháp và bài tập trong một cuốn sổ.') }}</h1>

        <ul class="mt-8 space-y-4 text-body" aria-label="{{ __('Có gì trong sổ') }}">
            @foreach ($diem as $dong)
                <li class="relative">
                    {{-- Dấu tích bút đỏ ở lề vở: bút đỏ chỉ dùng để chấm --}}
                    <svg aria-hidden="true" class="absolute top-1 -left-11 size-5 text-pen" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 10.5 8 15 16.5 4.5"/></svg>
                    {{ $dong }}
                </li>
            @endforeach
        </ul>

        <p class="mt-8 text-body text-ink-2" data-so-lieu>{{ __('Trong sổ hiện có :the thẻ từ, :bai bài ngữ pháp và :cau câu bài tập.', ['the' => $s($so['the']), 'bai' => $s($so['bai']), 'cau' => $s($so['cau'])]) }}</p>

        @if (CongKhai::bat())
            <p class="mt-8 text-body"><a class="font-semibold text-tim underline underline-offset-4 hover:text-tim-strong" href="{{ CongKhai::duongMucLuc(app()->getLocale()) }}">{{ __('Xem ngữ pháp tiếng Đức') }}</a></p>
        @endif

        <p class="mt-8 text-body font-semibold">{{ __('Bản beta: miễn phí, mở đủ chức năng. Tiến độ của bạn được giữ.') }}</p>

        <div class="mt-5 flex flex-wrap items-center gap-3">
            @if ($daVao)
                <a class="{{ $nutChinh }}" href="{{ route('app') }}">{{ __('Mở app học') }}</a>
            @elseif (! $dangNhapBat)
                <a class="{{ $nutChinh }}" href="{{ route('app') }}">{{ __('Xem thử ngay') }}</a>
            @else
                @if (TranDangKy::conCho())
                    <a class="{{ $nutChinh }}" href="{{ route('register') }}">{{ __('Tạo tài khoản') }}</a>
                @else
                    <p class="text-body" data-du-cho>{{ __('auth.beta_du_cho') }}</p>
                @endif
                <a class="{{ $nutPhu }}" href="{{ route('login') }}">{{ __('Đăng nhập') }}</a>
            @endif
        </div>
    </main>
    <footer class="mx-auto max-w-2xl pr-6 pb-8 pl-16 text-label text-ink-2">
        @if ($tiengDuong !== null)
            <x-doi-ngon-ngu :duong="$cacTieng" />
        @else
            <x-doi-ngon-ngu />
        @endif
        <nav aria-label="{{ __('Pháp lý') }}" class="mt-2 flex flex-wrap gap-x-4 text-label">
            <a href="{{ route('cong-khai.gia', ['tieng' => app()->getLocale() === 'vi' ? 'vi' : 'en']) }}" class="inline-flex min-h-11 items-center text-ink-2 underline-offset-4 hover:text-tim hover:underline">{{ __('gia.tieuDe') }}</a>
            <a href="{{ route('dieu-khoan') }}" class="inline-flex min-h-11 items-center text-ink-2 underline-offset-4 hover:text-tim hover:underline">{{ __('Điều khoản') }}</a>
            <a href="{{ route('quyen-rieng-tu') }}" class="inline-flex min-h-11 items-center text-ink-2 underline-offset-4 hover:text-tim hover:underline">{{ __('Quyền riêng tư') }}</a>
        </nav>
        {{-- Giữ nguyên "Bản <tên bản>" ở mọi tiếng: bước deploy dò chữ này để biết web đã chạy bản mới --}}
        <p class="mt-2">Bản {{ config('app.release') }}</p>
    </footer>
</body>
</html>
