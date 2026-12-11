{{-- Trang chủ của giao diện L (đợt 2, docs/viec-giao-dien-l-dot-2.md mục 1.4). Giao diện cũ ở welcome.blade.php; TrangChuController chọn.
     Nhánh nút và số liệu như welcome. Ảnh nền tuỳ chọn: public/anh/trang-chu-l.jpg (không có thì nền xanh mực). --}}
@php
    use App\Http\Middleware\KhachXemThu;
    use App\Support\AnhNgay\AnhNgay;
    use App\Support\CongKhai\CongKhai;
    use App\Support\GiaoDien;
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
    $tiengDuong = $tiengDuong ?? null;
    $dayDu = $tiengDuong !== null ? CongKhai::duongChu($tiengDuong) : url('/');
    $cacTieng = collect(NgonNgu::giaoDien())->mapWithKeys(fn (string $l) => [$l => CongKhai::duongChu($l)])->all();
    $tiengGia = app()->getLocale() === 'vi' ? 'vi' : 'en';
    // Ảnh của ngày (đợt 3) làm ảnh nền; kho chưa có ảnh thì dùng file tuỳ chọn public/anh/trang-chu-l.jpg, không có nữa thì nền trơn
    $anhNgay = AnhNgay::homNay(AnhNgay::ngayCua(time(), (string) config('anh_ngay.mui_gio_khach')), app()->getLocale() === 'vi' ? 'vi' : 'en');
    $anh = is_file(public_path('anh/trang-chu-l.jpg')) ? asset('anh/trang-chu-l.jpg') : null;
    $nutChinh = 'inline-flex min-h-12 items-center rounded-md bg-nhan px-6 text-body font-semibold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-box';
    $nutPhu = 'inline-flex min-h-12 items-center rounded-md border border-on-box/70 px-5 text-body font-semibold text-on-box transition-colors duration-200 hover:bg-on-box/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-box';
    $nutThanh = 'inline-flex min-h-11 items-center rounded-md bg-tim px-4 text-label font-semibold text-on-tim transition-colors duration-200 hover:bg-tim-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
    $linkThanh = 'hidden min-h-11 items-center rounded-md px-3 text-label font-semibold text-ink hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus md:inline-flex';
    $linkNho = 'inline-flex min-h-11 items-center text-ink-2 underline-offset-4 hover:text-tim hover:underline';
@endphp
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" data-skin="l">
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
    <meta name="theme-color" content="{{ GiaoDien::mauThanh(GiaoDien::L) }}">
    @vite(['resources/css/app.css'])
</head>
<body class="min-h-screen bg-paper text-ink antialiased selection:bg-tim-tint">
    <header class="relative isolate flex min-h-[34rem] flex-col justify-end overflow-hidden bg-box text-on-box md:min-h-[44rem]">
        @if ($anhNgay !== null)
            <img src="{{ $anhNgay['src']['1920'] }}" srcset="{{ $anhNgay['src']['480'] }} 480w, {{ $anhNgay['src']['960'] }} 960w, {{ $anhNgay['src']['1920'] }} 1920w" sizes="100vw" alt="" fetchpriority="high" class="absolute inset-0 -z-10 size-full object-cover" style="object-position: {{ $anhNgay['focus']['x'] }}% {{ $anhNgay['focus']['y'] }}%">
            <span aria-hidden="true" class="absolute inset-x-0 bottom-0 -z-10 h-2/3 bg-linear-to-t from-box to-transparent"></span>
        @elseif ($anh !== null)
            <img src="{{ $anh }}" alt="" fetchpriority="high" class="absolute inset-0 -z-10 size-full object-cover">
            <span aria-hidden="true" class="absolute inset-x-0 bottom-0 -z-10 h-2/3 bg-linear-to-t from-box to-transparent"></span>
        @endif

        <div class="absolute inset-x-4 top-4 flex min-h-16 items-center gap-4 rounded-lg bg-paper px-4 text-ink shadow-raised md:inset-x-8 md:top-6 md:px-5">
            <p class="lb-logo text-title">Lernbuch <span class="ml-1 align-middle text-label font-semibold text-ink-2">Beta</span></p>
            <nav aria-label="{{ __('Điều hướng chính') }}" class="ml-auto flex items-center gap-1">
                @if (CongKhai::bat())
                    <a class="{{ $linkThanh }}" href="{{ CongKhai::duongMucLuc(app()->getLocale()) }}">{{ __('Xem ngữ pháp tiếng Đức') }}</a>
                @endif
                <a class="{{ $linkThanh }}" href="{{ route('cong-khai.gia', ['tieng' => $tiengGia]) }}">{{ __('gia.tieuDe') }}</a>
                @if ($daVao)
                    <a class="{{ $nutThanh }}" href="{{ route('app') }}">{{ __('Mở app học') }}</a>
                @elseif (! $dangNhapBat)
                    <a class="{{ $nutThanh }}" href="{{ route('app') }}">{{ __('Xem thử ngay') }}</a>
                @else
                    <a class="{{ $nutThanh }}" href="{{ route('login') }}">{{ __('Đăng nhập') }}</a>
                @endif
            </nav>
        </div>

        <div class="mx-auto w-full max-w-5xl px-6 pt-32 pb-10 md:px-8 md:pb-14">
            @if ($anhNgay !== null)
                <p class="text-label text-on-box">{{ __('Ảnh hôm nay') }}: {{ $anhNgay['title'] }}</p>
                <ul data-tu-anh class="mt-3 mb-6 flex flex-wrap gap-2">
                    @foreach ($anhNgay['words'] as $tu)
                        <li class="rounded-pill bg-paper px-3 py-1.5 text-label text-ink"><b lang="de" class="font-semibold">{{ $tu['front'] }}</b> {{ $tu['meaning'] }}</li>
                    @endforeach
                </ul>
            @endif
            <h1 class="text-display font-extrabold text-balance">{{ __('Sáng mai ở Đức, bạn sẽ nói gì?') }}</h1>
            <p class="mt-4 max-w-2xl text-title">{{ __('Học tiếng Đức từ A1 đến B2: thẻ từ hiện lại đúng lúc bạn sắp quên, ngữ pháp theo chương, bài tập có chấm.') }}</p>
            <div class="mt-7 flex flex-wrap items-center gap-3">
                @if ($daVao)
                    <a class="{{ $nutChinh }}" href="{{ route('app') }}">{{ __('Mở app học') }}</a>
                @elseif (! $dangNhapBat)
                    <a class="{{ $nutChinh }}" href="{{ route('app') }}">{{ __('Xem thử ngay') }}</a>
                @else
                    @if (TranDangKy::conCho())
                        <a class="{{ $nutChinh }}" href="{{ route('register') }}">{{ __('Tạo tài khoản') }}</a>
                    @else
                        <p class="text-body text-on-box" data-du-cho>{{ __('auth.beta_du_cho') }}</p>
                    @endif
                    <a class="{{ $nutPhu }}" href="{{ route('login') }}">{{ __('Đăng nhập') }}</a>
                @endif
            </div>
        </div>
    </header>

    <main class="mx-auto max-w-5xl px-6 py-14 md:px-8">
        <h2 class="text-headline font-bold">{{ __('Có gì trong sổ') }}</h2>
        <ul class="mt-6 grid gap-x-10 gap-y-4 text-body md:grid-cols-2">
            @foreach ($diem as $dong)
                <li class="flex gap-3">
                    <svg aria-hidden="true" class="mt-1 size-5 shrink-0 text-pen" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 10.5 8 15 16.5 4.5"/></svg>
                    <span>{{ $dong }}</span>
                </li>
            @endforeach
        </ul>

        <dl data-so-lieu class="mt-12 grid gap-6 border-y border-line py-6 sm:grid-cols-3">
            <div class="flex flex-col-reverse"><dt class="text-label text-ink-2">{{ __('thẻ từ') }}</dt><dd class="text-headline font-bold">{{ $s($so['the']) }}</dd></div>
            <div class="flex flex-col-reverse"><dt class="text-label text-ink-2">{{ __('bài ngữ pháp') }}</dt><dd class="text-headline font-bold">{{ $s($so['bai']) }}</dd></div>
            <div class="flex flex-col-reverse"><dt class="text-label text-ink-2">{{ __('câu bài tập') }}</dt><dd class="text-headline font-bold">{{ $s($so['cau']) }}</dd></div>
        </dl>

        <p class="mt-8 text-body font-semibold">{{ __('Bản beta: miễn phí, mở đủ chức năng. Tiến độ của bạn được giữ.') }}</p>
    </main>

    <footer class="mx-auto max-w-5xl px-6 pb-8 text-label text-ink-2 md:px-8">
        @if ($tiengDuong !== null)
            <x-doi-ngon-ngu :duong="$cacTieng" />
        @else
            <x-doi-ngon-ngu />
        @endif
        <nav aria-label="{{ __('Pháp lý') }}" class="mt-2 flex flex-wrap gap-x-4 text-label">
            <a href="{{ route('cong-khai.gia', ['tieng' => $tiengGia]) }}" class="{{ $linkNho }}">{{ __('gia.tieuDe') }}</a>
            <a href="{{ route('dieu-khoan') }}" class="{{ $linkNho }}">{{ __('Điều khoản') }}</a>
            <a href="{{ route('quyen-rieng-tu') }}" class="{{ $linkNho }}">{{ __('Quyền riêng tư') }}</a>
        </nav>
        {{-- Giữ nguyên "Bản <tên bản>" ở mọi tiếng: bước deploy dò chữ này để biết web đã chạy bản mới --}}
        <p class="mt-2">Bản {{ config('app.release') }}</p>
    </footer>
</body>
</html>
