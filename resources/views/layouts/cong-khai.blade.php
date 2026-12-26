{{-- Trang công khai cho tìm kiếm (G5 tuần 2; làm lại khung 27/12/2026, docs/viec-trang-cong-khai.md). Không @vite (nonce đổi mỗi lần làm
     ETag đổi), không script, không phiên: mọi tương tác bằng <details>, ô chọn và :has(). CSS riêng: resources/css/cong-khai.css.
     Biến: $tieng, $tieuDe, $moTa, $dayDu (URL của trang), $cacTieng (tiếng → URL). Mọi chữ từ database in bằng {{ }}.
     $rong: khung rộng (mục lục ngữ pháp, bảng giá), không thì khung vừa để đọc; $nutCuoi = false: bỏ nút "Học miễn phí" ở cuối trang
     (trang đã có nút chính của mình); $khongMucLuc: trang kết quả tìm, không cho máy tìm kiếm ghi. --}}
@php
    use App\Support\CongKhai\CongKhai;
    use App\Support\GiaoDien;
    use App\Support\QuanTri\DangNhapWebsite;

    $mac = $cacTieng['en'] ?? (array_values($cacTieng)[0] ?? $dayDu);
    $moTa = \Illuminate\Support\Str::limit(trim(preg_replace('/\s+/u', ' ', $moTa)), 157);
    $giaoDien = GiaoDien::chung();
    $linkNho = 'inline-flex min-h-11 items-center text-ink-2 underline-offset-4 hover:text-tim hover:underline';
    // Nút ở đầu trang như trang giới thiệu: đang xem thử thì vào thẳng app, bật đăng nhập rồi thì tới trang đăng nhập
    $vao = DangNhapWebsite::bat() ? [route('login'), __('Đăng nhập')] : [route('app'), __('Xem thử ngay')];
    $muc = array_filter([
        CongKhai::bat() ? [CongKhai::duongMucLuc($tieng), __('Ngữ pháp')] : null,
        [route('cong-khai.gia', ['tieng' => $tieng]), __('gia.menu')],
    ]);
@endphp
<!DOCTYPE html>
<html lang="{{ $tieng }}"@if ($giaoDien === 'l') data-skin="l"@endif>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $tieuDe }}</title>
    <meta name="description" content="{{ $moTa }}">
    @if ($khongMucLuc ?? false)
        <meta name="robots" content="noindex, follow">
    @endif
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
    <meta name="theme-color" content="{{ GiaoDien::mauThanh($giaoDien) }}">
    <link rel="stylesheet" href="{{ \Illuminate\Support\Facades\Vite::asset('resources/css/app.css') }}">
    <link rel="stylesheet" href="{{ \Illuminate\Support\Facades\Vite::asset('resources/css/cong-khai.css') }}">
</head>
<body class="lb-ck min-h-screen bg-paper text-ink antialiased">
    <header class="lb-dau lb-ck-dau">
        <div class="lb-ck-khung">
            <a href="{{ CongKhai::duongChu($tieng) }}" class="lb-logo">Lernbuch</a>
            <nav aria-label="{{ __('Điều hướng chính') }}">
                @foreach ($muc as [$href, $chu])
                    <a href="{{ $href }}" @if (str_starts_with($dayDu, $href)) aria-current="{{ $dayDu === $href ? 'page' : 'true' }}" @endif>{{ $chu }}</a>
                @endforeach
                <a class="lb-ck-vao" href="{{ $vao[0] }}">{{ $vao[1] }}</a>
            </nav>
        </div>
    </header>
    <main class="lb-vo lb-ck-khung @unless ($rong ?? false) lb-ck-hep @endunless">
        @yield('noi-dung')
        @if ($nutCuoi ?? true)
            <p class="mt-12">
                <a class="lb-ck-nut lb-ck-nut-chinh" href="{{ CongKhai::duongChu($tieng) }}">{{ __('Học miễn phí với Lernbuch') }}<x-hinh ten="arrow-right" /></a>
            </p>
        @endif
    </main>
    <footer class="lb-vo lb-ck-khung lb-ck-chan text-label text-ink-2">
        <nav aria-label="{{ __('Pháp lý') }}" class="flex flex-wrap gap-x-5">
            @foreach ($muc as [$href, $chu])
                <a href="{{ $href }}" class="{{ $linkNho }}">{{ $chu }}</a>
            @endforeach
            <a href="{{ route('dieu-khoan') }}" class="{{ $linkNho }}">{{ __('Điều khoản') }}</a>
            <a href="{{ route('quyen-rieng-tu') }}" class="{{ $linkNho }}">{{ __('Quyền riêng tư') }}</a>
        </nav>
        <x-doi-ngon-ngu :duong="$cacTieng" />
    </footer>
</body>
</html>
