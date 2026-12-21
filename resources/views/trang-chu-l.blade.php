{{-- Trang chủ (giao diện L). Đợt 15 (docs/viec-giao-dien-l-dot-15.md, bản mẫu design/mau/trang-gioi-thieu.html): sáu khối
     (ảnh và câu trả lời tiếng Đức, thẻ lật từ ảnh của ngày, lộ trình, kỹ năng, dải câu tiếng Đức, kết). Số liệu: TrangChu::soLieu().
     CSS và script riêng: resources/js/trang-chu.ts (nạp resources/css/trang-chu.css). Không có script thì trang vẫn đủ. --}}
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
    $tieng = app()->getLocale() === 'vi' ? 'vi' : 'en';
    $tachNghin = $tieng === 'vi' ? '.' : ',';
    $s = fn (int $n) => number_format($n, 0, ',', $tachNghin);
    // Số đếm lên khi cuộn tới (trang-chu.ts); không có script thì hiện sẵn số đúng
    $dem = fn (int $n) => '<span data-dem="'.$n.'">'.$s($n).'</span>';
    $tiengDuong = $tiengDuong ?? null;
    $dayDu = $tiengDuong !== null ? CongKhai::duongChu($tiengDuong) : url('/');
    $cacTieng = collect(NgonNgu::giaoDien())->mapWithKeys(fn (string $l) => [$l => CongKhai::duongChu($l)])->all();
    $bia = fn (string $ten, int $co) => asset("anh/bia/{$ten}-{$co}.jpg");

    // Ảnh đầu trang: ảnh của ngày; không có thì ảnh tuỳ chọn public/anh/trang-chu-l.jpg; không nữa thì bìa k04 (trang luôn có ảnh)
    $anhNgay = AnhNgay::homNay(AnhNgay::ngayCua(time(), (string) config('anh_ngay.mui_gio_khach')), $tieng);
    $anhRieng = is_file(public_path('anh/trang-chu-l.jpg')) ? asset('anh/trang-chu-l.jpg') : null;
    $k04 = TrangChu::bia('k04') ?? ['focus' => [50, 50], 'mau' => '#c8af92', 'rong' => 1200, 'cao' => 800];

    // Câu trả lời tiếng Đức ở đầu trang (chạy chữ: trang-chu.ts đọc data-cau)
    $cau = [
        ['Guten Morgen!', __('Chào buổi sáng!')],
        ['Ein Brötchen, bitte.', __('Cho tôi một ổ bánh mì nhỏ.')],
        ['Wo ist der Bahnhof?', __('Nhà ga ở đâu?')],
        ['Ich komme aus Vietnam.', __('Tôi đến từ Việt Nam.')],
    ];

    // Khối 2: tối đa bốn từ của ảnh ngày (từ chính đứng đầu); không có thì ba từ cố định trên ảnh k04
    $tuNgay = collect($anhNgay['words'] ?? [])->sortByDesc(fn (array $w) => $w['main'] ? 1 : 0)->take(4)->values();
    if ($anhNgay !== null && $tuNgay->isNotEmpty()) {
        $anhThe = $anhNgay['src']['960'] ?? reset($anhNgay['src']);
        $the = $tuNgay->map(fn (array $w) => [
            'de' => $w['front'], 'nghia' => $w['meaning'],
            'x' => $w['x'] ?? $anhNgay['focus']['x'], 'y' => $w['y'] ?? $anhNgay['focus']['y'],
        ])->all();
        $tuaTu = count($the) === 1 ? __('Một từ trong tấm ảnh hôm nay') : __(':n từ trong tấm ảnh hôm nay', ['n' => count($the)]);
    } else {
        $anhThe = $bia('k04', 1200);
        $the = [
            ['de' => 'die Zimtschnecke', 'nghia' => __('bánh cuộn quế'), 'x' => 44, 'y' => 70],
            ['de' => 'der Teller', 'nghia' => __('cái đĩa'), 'x' => 96, 'y' => 74],
            ['de' => 'der Tisch', 'nghia' => __('cái bàn'), 'x' => 8, 'y' => 98],
        ];
        $tuaTu = __('Ba từ trong một tấm ảnh');
    }
    // "der Teller" → mạo từ tô màu riêng (lớp viết đủ để Tailwind thấy)
    $mauMao = ['der' => 'text-der', 'die' => 'text-die', 'das' => 'text-das'];
    $tachMaoTu = fn (string $tu) => preg_match('/^(der|die|das) (.+)$/u', $tu, $m) === 1 ? [$m[1], $m[2]] : [null, $tu];

    // Khối 3: lộ trình
    $capCao = TrangChu::tenCap($so['capCao']);
    $dau = $so['chuongDau'][0]['title'] ?? null;
    $dauHtml = $dau !== null ? '<span lang="de">„'.e($dau).'“</span>' : '';
    $viecCap = [
        1 => __('chào hỏi, gọi món'), 2 => __('kể chuyện hằng ngày'), 3 => __('đi làm, đi học nghề'),
        4 => __('tranh luận, viết thư dài'), 5 => __('học đại học'), 6 => __('đọc, nghe gần như mọi thứ'),
    ];

    // Khối 4: ô kỹ năng có số lớn hơn 0; dưới ba ô thì ẩn cả khối
    $kyNang = array_values(array_filter([
        ['lt-nghe', __('Nghe'), $so['nghe'], ':n bài, chép chính tả từng câu'],
        ['lt-ngu-phap', __('Ngữ pháp'), $so['bai'], ':n bài'],
        ['lt-bai-tap', __('Bài tập'), $so['cau'], ':n câu, máy chấm ngay'],
        ['lt-doc', __('Đọc'), $so['doc'], ':n bài đọc'],
        ['lt-viet', __('Viết'), $so['viet'], ':n đề'],
        ['lt-noi', __('Nói'), $so['noi'], ':n câu đọc theo'],
    ], fn (array $o) => $o[2] > 0));
    $cotDuoi = count($kyNang) > 3 ? intdiv(6, count($kyNang) - 3) : 2;

    // Dải câu tiếng Đức (trang trí)
    $bang = [
        ['Guten Tag!', 'Wie geht’s?', 'Danke schön!', 'Bis morgen!', 'Ich lerne Deutsch.', 'Alles klar!', 'Guten Appetit!'],
        ['Entschuldigung!', 'Wie bitte?', 'Sehr gern!', 'Viel Erfolg!', 'Schönen Feierabend!', 'Bis bald!', 'Genau!'],
    ];
    // Mỗi hàng lặp ba lần để đủ dài khi trôi
    $bang = array_map(fn (array $h) => implode('<i>·</i>', array_map('e', [...$h, ...$h, ...$h])), $bang);

    // Nút theo trạng thái (đầu trang và khối kết dùng chung)
    $nut = [];
    $duCho = false;
    if ($daVao) {
        $nut[] = [route('app'), __('Mở app học'), 'chinh'];
    } elseif (! $dangNhapBat) {
        $nut[] = [route('app'), __('Xem thử ngay'), 'chinh'];
    } else {
        if (TranDangKy::conCho()) {
            $nut[] = [route('register'), __('Tạo tài khoản'), 'chinh'];
        } else {
            $duCho = true;
        }
        $nut[] = [route('login'), __('Đăng nhập'), 'phu'];
    }
    $vao = $daVao ? [route('app'), __('Mở app học')] : (! $dangNhapBat ? [route('app'), __('Xem thử ngay')] : [route('login'), __('Đăng nhập')]);
    $muiTen = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>';
    $linkNho = 'inline-flex min-h-11 items-center text-ink-2 underline-offset-4 hover:text-tim hover:underline';
@endphp
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" data-skin="l">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ __('Lernbuch: học tiếng Đức cho người Việt') }}</title>
    <meta name="description" content="{{ __('Lộ trình tiếng Đức từ A1 đến C2: thẻ từ tự quay lại đúng lúc, nghe, ngữ pháp và bài tập có chấm.') }}">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Lernbuch">
    <meta property="og:title" content="{{ __('Lernbuch: học tiếng Đức cho người Việt') }}">
    <meta property="og:description" content="{{ __('Lộ trình tiếng Đức từ A1 đến C2: thẻ từ tự quay lại đúng lúc, nghe, ngữ pháp và bài tập có chấm.') }}">
    <meta property="og:url" content="{{ $dayDu }}">
    <meta property="og:locale" content="{{ $tieng === 'vi' ? 'vi_VN' : 'en_US' }}">
    <link rel="canonical" href="{{ $dayDu }}">
    @foreach ($cacTieng as $l => $u)
        <link rel="alternate" hreflang="{{ $l }}" href="{{ $u }}">
    @endforeach
    <link rel="alternate" hreflang="x-default" href="{{ url('/') }}">
    <link rel="manifest" href="/manifest.webmanifest">
    <meta name="theme-color" content="{{ GiaoDien::mauThanh(GiaoDien::L) }}">
    @vite(['resources/css/app.css', 'resources/js/trang-chu.ts'])
</head>
<body class="lb-tc min-h-screen bg-paper text-ink antialiased">
    {{-- Menu: ở đầu trang nằm trên ảnh, cuộn xuống thì nổi lên (html[data-cuon], trang-chu.ts) --}}
    <div class="lb-tc-menu">
        <div class="lb-tc-thanh">
            <p class="lb-logo">Lernbuch <small>Beta</small></p>
            <nav aria-label="{{ __('Điều hướng chính') }}">
                @if (CongKhai::bat())
                    <a href="{{ CongKhai::duongMucLuc(app()->getLocale()) }}">{{ __('Xem ngữ pháp tiếng Đức') }}</a>
                @endif
                <a href="{{ route('cong-khai.gia', ['tieng' => $tieng]) }}">{{ __('gia.tieuDe') }}</a>
                <a class="lb-tc-vao" href="{{ $vao[0] }}">{{ $vao[1] }}</a>
            </nav>
        </div>
    </div>

    <header class="lb-tc-dau">
        @if ($anhNgay !== null)
            <img src="{{ $anhNgay['src']['1920'] }}" srcset="{{ $anhNgay['src']['480'] }} 480w, {{ $anhNgay['src']['960'] }} 960w, {{ $anhNgay['src']['1920'] }} 1920w" sizes="100vw" alt="" fetchpriority="high" style="object-position: {{ $anhNgay['focus']['x'] }}% {{ $anhNgay['focus']['y'] }}%">
        @elseif ($anhRieng !== null)
            <img src="{{ $anhRieng }}" alt="" fetchpriority="high">
        @else
            <img src="{{ $bia('k04', 1200) }}" srcset="{{ $bia('k04', 600) }} 600w, {{ $bia('k04', 1200) }} 1200w" sizes="100vw" alt="" fetchpriority="high" style="object-position: 50% 62%; background-color: {{ $k04['mau'] }}">
        @endif
        <div class="lb-tc-khung lb-tc-chu">
            <h1 class="lb-tc-len">{{ __('Sáng mai ở Đức, bạn sẽ nói gì?') }}</h1>
            {{-- Dòng chạy chữ là trang trí; trình đọc màn hình đọc danh sách ẩn ngay sau --}}
            <div class="lb-tc-tra lb-tc-len" style="--i:1" aria-hidden="true" data-cau="{{ json_encode($cau, JSON_UNESCAPED_UNICODE) }}">
                <p class="lb-tc-dap" lang="de"><span data-dap>{{ $cau[0][0] }}</span><i class="lb-tc-tro"></i></p>
                <p class="lb-tc-nghia" data-nghia>{{ $cau[0][1] }}</p>
            </div>
            <ul class="sr-only">
                @foreach ($cau as [$de, $nghia])
                    <li><span lang="de">{{ $de }}</span> {{ $nghia }}</li>
                @endforeach
            </ul>
            <p class="lb-tc-gioi lb-tc-len" style="--i:2">
                @if ($so['capCao'] > 1)
                    {{ __('Lộ trình tiếng Đức từ A1 đến :cap. Mỗi ngày một bài ngắn, từ đã học tự quay lại đúng lúc bạn sắp quên.', ['cap' => $capCao]) }}
                @else
                    {{ __('Mỗi ngày một bài tiếng Đức ngắn, từ đã học tự quay lại đúng lúc bạn sắp quên.') }}
                @endif
            </p>
            <div class="lb-tc-hang-nut lb-tc-len" style="--i:3">
                @foreach ($nut as [$href, $chu, $kieu])
                    <a class="lb-tc-nut lb-tc-nut-{{ $kieu }}" href="{{ $href }}">{{ $chu }}@if ($kieu === 'chinh'){!! $muiTen !!}@endif</a>
                @endforeach
                @if ($duCho)
                    <p class="text-body" data-du-cho>{{ __('auth.beta_du_cho') }}</p>
                @endif
            </div>
            <a class="lb-tc-xuong" href="#tu-anh" aria-label="{{ __('Xem tiếp') }}"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="m6 13 6 6 6-6"/></svg></a>
        </div>
    </header>

    <main>
        {{-- 2. Từ trong tấm ảnh: thẻ lật bằng CSS (ô chọn ẩn trong nhãn) --}}
        <section id="tu-anh" class="lb-tc-khung lb-tc-khoi lb-tc-tu" aria-labelledby="h-tu">
            <div class="lb-tc-tu-chu" data-hien>
                <h2 id="h-tu">{{ $tuaTu }}</h2>
                <p class="lb-tc-dan">{!! __('Chạm vào thẻ để lật. Lernbuch có :n thẻ như thế.', ['n' => $dem($so['the'])]) !!}</p>
            </div>
            <div class="lb-tc-nhip" data-hien style="--i:3">
                <p>{{ __('Từ bạn vừa lật sẽ tự quay lại, mỗi lần một thưa hơn.') }}</p>
                <ol>
                    <li>{{ __('hôm nay') }}</li>
                    <li>{{ __('ngày mai') }}</li>
                    <li>{{ __('vài ngày sau') }}</li>
                    <li>{{ __('vài tuần sau') }}</li>
                </ol>
            </div>
            <div class="lb-tc-day-the" data-tu-anh style="--anh: url('{{ $anhThe }}')">
                @foreach ($the as $i => $t)
                    @php([$mao, $goc] = $tachMaoTu($t['de']))
                    <label class="lb-tc-the" data-hien style="--i:{{ $i + 1 }}">
                        <input type="checkbox" class="sr-only">
                        <span class="lb-tc-the-trong">
                            <span class="lb-tc-mat">
                                <span class="lb-tc-can" style="background-position: {{ $t['x'] }}% {{ $t['y'] }}%"></span>
                                <span class="lb-tc-mat-chu">
                                    <b lang="de">@if ($mao)<span class="{{ $mauMao[$mao] }}">{{ $mao }}</span> @endif{{ $goc }}</b>
                                    <small><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>{{ __('Chạm để xem nghĩa') }}</small>
                                </span>
                            </span>
                            <span class="lb-tc-mat lb-tc-mat-sau">
                                <span lang="de">{{ $t['de'] }}</span>
                                <strong>{{ $t['nghia'] }}</strong>
                            </span>
                        </span>
                    </label>
                @endforeach
            </div>
        </section>

        {{-- 3. Lộ trình --}}
        @if ($so['chuong'] > 0)
            <section class="lb-tc-khoi lb-tc-lo" aria-labelledby="h-lo">
                <div class="lb-tc-khung lb-tc-lo-dau" data-hien>
                    <div>
                        <h2 id="h-lo">
                            @if ($so['capCao'] > 1)
                                {!! __(':n chương, từ :dau tới :cap', ['n' => $s($so['chuong']), 'dau' => $dauHtml, 'cap' => e($capCao)]) !!}
                            @else
                                {!! __(':n chương, bắt đầu với :dau', ['n' => $s($so['chuong']), 'dau' => $dauHtml]) !!}
                            @endif
                        </h2>
                        <p class="lb-tc-dan">{{ __('Mỗi chương là một chuyện đời thường: chào hỏi, gia đình, bữa sáng, đi làm.') }}</p>
                    </div>
                    <div class="lb-tc-mui">
                        <button type="button" aria-label="{{ __('Chương trước') }}" data-cuon-dai="-1"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg></button>
                        <button type="button" aria-label="{{ __('Chương sau') }}" data-cuon-dai="1"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></button>
                    </div>
                </div>
                <ul class="lb-tc-dai" data-chuong tabindex="0" aria-label="{{ __('Các chương của chặng :cap', ['cap' => TrangChu::tenCap($so['caps'][0] ?? 1)]) }}">
                    @foreach ($so['chuongDau'] as $i => $c)
                        @php($b = TrangChu::bia(strtolower($c['code'])))
                        <li data-hien style="--i:{{ min($i, 5) }}@if ($b); background-color: {{ $b['mau'] }}@endif">
                            @if ($c['anh'])
                                <img src="{{ $bia(strtolower($c['code']), 600) }}" alt="" loading="lazy" decoding="async" width="{{ $b['rong'] ?? 1200 }}" height="{{ $b['cao'] ?? 800 }}" @if ($b) style="object-position: {{ $b['focus'][0] }}% {{ $b['focus'][1] }}%" @endif>
                            @endif
                            @if ($i === 0)
                                <span class="lb-tc-day">{{ __('Bắt đầu ở đây') }}</span>
                            @endif
                            <span class="lb-tc-ten"><small>{{ $c['code'] }}</small><b lang="de">{{ $c['title'] }}</b></span>
                        </li>
                    @endforeach
                </ul>
                <div class="lb-tc-khung">
                    <ol class="lb-tc-chang" aria-label="{{ __('Các chặng') }}" style="--so-chang: {{ max(1, count($so['caps'])) }}">
                        @foreach ($so['caps'] as $i => $cap)
                            <li data-hien style="--i:{{ $i }}"><b>{{ TrangChu::tenCap($cap) }}</b><span>{{ $viecCap[$cap] ?? '' }}</span></li>
                        @endforeach
                    </ol>
                    <p class="lb-tc-xep" data-hien>{{ __('Chưa biết mình đang ở chặng nào? Trong app có bài xếp trình độ.') }}</p>
                </div>
            </section>
        @endif

        {{-- 4. Kỹ năng --}}
        @if (count($kyNang) >= 3)
            <section class="lb-tc-khung lb-tc-khoi" aria-labelledby="h-kn">
                <h2 id="h-kn" data-hien>{{ __('Nghe, đọc, viết, nói ở cùng một chỗ') }}</h2>
                <ul class="lb-tc-luoi" data-ky-nang @if (count($kyNang) % 2 === 0) data-chan @endif style="--cot: {{ $cotDuoi }}">
                    @foreach ($kyNang as $i => [$ten, $nhan, $soO, $mau])
                        @php($b = TrangChu::bia($ten))
                        <li data-hien style="--i:{{ $i }}@if ($b); background-color: {{ $b['mau'] }}@endif">
                            <img src="{{ $bia($ten, $i === 0 ? 1200 : 600) }}" @if ($i === 0) srcset="{{ $bia($ten, 600) }} 600w, {{ $bia($ten, 1200) }} 1200w" sizes="(min-width: 768px) 50vw, 100vw" @endif alt="" loading="lazy" decoding="async" width="{{ $b['rong'] ?? 1200 }}" height="{{ $b['cao'] ?? 800 }}" @if ($b) style="object-position: {{ $b['focus'][0] }}% {{ $b['focus'][1] }}%" @endif>
                            <span class="lb-tc-ten"><b>{{ $nhan }}</b><span>{!! __($mau, ['n' => $dem($soO)]) !!}</span></span>
                        </li>
                    @endforeach
                </ul>
                <p class="lb-tc-them" data-hien>{{ __('Mất mạng vẫn học được: tiến độ tự gửi khi có mạng lại.') }}</p>
            </section>
        @endif

        {{-- 5. Dải câu tiếng Đức (trang trí) --}}
        <div class="lb-tc-bang" aria-hidden="true" lang="de">
            @foreach ($bang as $k => $hang)
                <p style="--huong: {{ $k === 0 ? -1 : 1 }}">{!! $hang !!}</p>
            @endforeach
        </div>

        {{-- 6. Kết --}}
        @php($xong = TrangChu::bia('xong'))
        <section class="lb-tc-ket" aria-labelledby="h-ket" @if ($xong) style="background-color: {{ $xong['mau'] }}" @endif>
            <img src="{{ $bia('xong', 1200) }}" srcset="{{ $bia('xong', 600) }} 600w, {{ $bia('xong', 1200) }} 1200w" sizes="100vw" alt="" loading="lazy" decoding="async" style="object-position: 52% 55%">
            <div class="lb-tc-khung" data-hien>
                <h2 id="h-ket">
                    @if ($dau !== null)
                        {!! __('Chương đầu tiên: :dau', ['dau' => $dauHtml]) !!}
                    @else
                        {{ __('Bắt đầu từ hôm nay') }}
                    @endif
                </h2>
                <p>{{ __('Bản beta: miễn phí, mở đủ chức năng. Tiến độ của bạn được giữ.') }}</p>
                <div class="lb-tc-hang-nut">
                    @foreach ($nut as [$href, $chu, $kieu])
                        <a class="lb-tc-nut lb-tc-nut-{{ $kieu }}" href="{{ $href }}">{{ $chu }}@if ($kieu === 'chinh'){!! $muiTen !!}@endif</a>
                    @endforeach
                    @if ($duCho)
                        <p class="text-body" data-du-cho>{{ __('auth.beta_du_cho') }}</p>
                    @endif
                </div>
            </div>
        </section>
    </main>

    <footer class="lb-tc-khung lb-tc-chan text-label text-ink-2">
        @if ($tiengDuong !== null)
            <x-doi-ngon-ngu :duong="$cacTieng" />
        @else
            <x-doi-ngon-ngu />
        @endif
        <nav aria-label="{{ __('Pháp lý') }}" class="mt-2 flex flex-wrap gap-x-4 text-label">
            <a href="{{ route('cong-khai.gia', ['tieng' => $tieng]) }}" class="{{ $linkNho }}">{{ __('gia.tieuDe') }}</a>
            <a href="{{ route('dieu-khoan') }}" class="{{ $linkNho }}">{{ __('Điều khoản') }}</a>
            <a href="{{ route('quyen-rieng-tu') }}" class="{{ $linkNho }}">{{ __('Quyền riêng tư') }}</a>
        </nav>
        {{-- Giữ nguyên "Bản <tên bản>" ở mọi tiếng: bước deploy dò chữ này để biết web đã chạy bản mới --}}
        <p class="mt-2">Bản {{ config('app.release') }}</p>
    </footer>
</body>
</html>
