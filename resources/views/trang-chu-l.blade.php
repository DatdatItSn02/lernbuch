{{-- Trang chủ (giao diện L). Đợt 15 (docs/viec-giao-dien-l-dot-15.md, bản mẫu design/mau/trang-gioi-thieu.html): sáu khối
     (ảnh và câu trả lời tiếng Đức, thẻ lật từ ảnh của ngày, lộ trình, kỹ năng, dải câu tiếng Đức, kết). Số liệu: TrangChu::soLieu().
     Lộ trình và kỹ năng làm lại 27/12/2026 (docs/viec-trang-cong-khai.md): bậc thang ảnh, một câu nhiều cách học.
     CSS và script riêng: resources/js/trang-chu.ts (nạp resources/css/trang-chu.css). Không có script thì trang vẫn đủ. --}}
@php
    use App\Http\Middleware\KhachXemThu;
    use App\Support\AnhNgay\AnhNgay;
    use App\Support\Chang;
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

    // Khối 3: lộ trình là sáu bậc ảnh leo núi (App\Support\Chang), chỉ những cấp có chương
    $capCao = TrangChu::tenCap($so['capCao']);
    $dauHtml = $so['dau'] !== '' ? '<span lang="de">„'.e($so['dau']).'“</span>' : '';
    $chang = array_values(array_filter($so['caps'], fn (int $cap) => Chang::anh($cap) !== null));

    // Khối 4: một câu gọi món dưới tấm ảnh đĩa bánh, mỗi kỹ năng một cách nhìn câu đó; chỉ kỹ năng đang có nội dung, dưới ba thì ẩn cả khối
    $kyNang = array_values(array_filter([
        ['nghe', __('Nghe'), 'headphones', $so['nghe']],
        ['doc', __('Đọc'), 'book-open', $so['doc']],
        ['ngu-phap', __('Ngữ pháp'), 'blocks', $so['bai']],
        ['bai-tap', __('Bài tập'), 'list-checks', $so['cau']],
        ['viet', __('Viết'), 'pen-line', $so['viet']],
        ['noi', __('Nói'), 'mic', $so['noi']],
    ], fn (array $o) => $o[3] > 0));
    $tuaKyNang = [3 => __('Một câu, ba cách học'), 4 => __('Một câu, bốn cách học'), 5 => __('Một câu, năm cách học'), 6 => __('Một câu, sáu cách học')][count($kyNang)] ?? '';
    // Từng từ của câu: [chữ, nghĩa ở Đọc, lúc giọng đọc bắt đầu từ đó (ms, đo trên file đọc sẵn), lớp]
    $cauMon = 'Ich nehme eine Zimtschnecke und einen Kaffee.';
    $tuMon = [
        ['Ich', __('tôi'), 30, 'ich'], ['nehme', __('lấy'), 170, 'v'], ['eine', __('một'), 360, 'eine'], ['Zimtschnecke', __('bánh cuộn quế'), 600, 'z'],
        ['und', __('và'), 1400, ''], ['einen', __('một'), 1540, 'einen'], ['Kaffee.', __('cà phê'), 1780, ''],
    ];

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
                    <a href="{{ CongKhai::duongMucLuc(app()->getLocale()) }}">{{ __('Ngữ pháp') }}</a>
                @endif
                <a href="{{ route('cong-khai.gia', ['tieng' => $tieng]) }}">{{ __('gia.menu') }}</a>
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
                                    <b lang="de" @if (mb_strlen($goc) > 10) data-dai="{{ mb_strlen($goc) > 13 ? 2 : 1 }}" @endif>@if ($mao)<span class="{{ $mauMao[$mao] }}">{{ $mao }}</span> @endif{{ $goc }}</b>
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

        {{-- 3. Lộ trình: bậc thang ảnh từ thung lũng lên đỉnh núi. Chọn một bậc (ô chọn, CSS :has) thì chữ đổi theo; không cần script --}}
        @if ($chang !== [])
            <section class="lb-tc-leo" aria-labelledby="h-lo">
                <div class="lb-tc-khung lb-tc-leo-chu">
                    <h2 id="h-lo" data-hien>{{ __('Càng lên cao, càng nói được nhiều') }}</h2>
                    <div class="lb-tc-cac-o" data-hien style="--i:1">
                        @foreach ($chang as $cap)
                            @php($am = Chang::amThanh(Chang::CAU[$cap]))
                            <div class="lb-tc-o" data-o="{{ $cap }}" id="chang-{{ $cap }}">
                                <h3>{{ Chang::viec($cap) }}</h3>
                                <p class="lb-tc-cau" lang="de">{{ Chang::CAU[$cap] }}</p>
                                <p class="lb-tc-dich">{{ Chang::dich($cap) }}</p>
                                @if ($am)
                                    <button type="button" class="lb-tc-nghe" data-nghe="{{ $am }}"><x-hinh ten="volume-2" />{{ __('Nghe câu này') }}</button>
                                @endif
                            </div>
                        @endforeach
                    </div>
                </div>
                <x-bac-thang class="lb-tc-bac" data-hien :cac="$chang" ten="chang" :nhan="__('Các chặng')" :dau="__('Bắt đầu ở đây')" :mo-ta="fn (int $cap) => 'chang-'.$cap" />
            </section>
        @endif

        {{-- 4. Kỹ năng: một câu, mỗi kỹ năng một cách học câu đó. Câu vẽ bằng từng từ là hình (aria-hidden), trình đọc nghe câu trọn ở đoạn ẩn --}}
        @if ($tuaKyNang !== '')
            <section class="lb-tc-khung lb-tc-khoi" aria-labelledby="h-kn">
                <h2 id="h-kn" data-hien>{{ $tuaKyNang }}</h2>
                <div class="lb-tc-san" data-ky-nang data-hien style="--i:1">
                    <div class="lb-tc-san-anh" style="background-color: {{ $k04['mau'] }}">
                        <img src="{{ $bia('k04', 1200) }}" srcset="{{ $bia('k04', 600) }} 600w, {{ $bia('k04', 1200) }} 1200w" sizes="(min-width: 1120px) 1056px, 100vw" alt="" loading="lazy" decoding="async" width="{{ $k04['rong'] }}" height="{{ $k04['cao'] }}">
                    </div>
                    <fieldset class="lb-tc-chon" style="--so: {{ count($kyNang) }}">
                        <legend class="sr-only">{{ __('Chọn một kỹ năng') }}</legend>
                        @foreach ($kyNang as $i => [$ma, $nhan, $hinh])
                            <label style="--k: {{ $i }}"><input type="radio" name="ky" value="{{ $ma }}" class="sr-only" aria-describedby="ky-{{ $ma }}" @checked($i === 0)><x-hinh :ten="$hinh" /><span>{{ $nhan }}</span></label>
                        @endforeach
                    </fieldset>
                    <p class="sr-only"><span lang="de">{{ $cauMon }}</span> {{ __('Cho tôi một bánh cuộn quế và một cà phê.') }}</p>
                    <p class="lb-tc-loi" lang="de" aria-hidden="true">
                        <span class="lb-tc-t t-heute"><i class="vt">{{ __('vị trí :n', ['n' => 1]) }}</i><b>Heute</b></span>
                        @foreach ($tuMon as [$chu, $nghia, $luc, $lop])
                            <span class="lb-tc-t @if ($lop) t-{{ $lop }} @endif" data-luc="{{ $luc }}" style="--w: {{ $loop->index }}">@if ($lop === 'ich')<i class="vt">{{ __('vị trí :n', ['n' => 1]) }}</i><b class="hoa">Ich</b><b class="thuong">ich</b>@elseif ($lop === 'v')<i class="vt">{{ __('vị trí :n', ['n' => 2]) }}</i><b>nehme</b>@elseif ($lop === 'eine')<s>ein</s><b>eine</b>@elseif ($lop === 'z')<i class="am">Z = ts</i><b>Zimtschnecke</b>@elseif ($lop === 'einen')<b>einen</b><span class="trong"><u data-v="ein">ein</u><u data-v="eine">eine</u><u data-v="einen">einen</u></span>@else<b>{{ $chu }}</b>@endif<small lang="{{ $tieng }}">{{ $nghia }}</small></span>
                        @endforeach
                    </p>
                    <div class="lb-tc-cac-viec">
                        @foreach ($kyNang as [$ma])
                            <div class="lb-tc-viec" data-ky="{{ $ma }}" id="ky-{{ $ma }}">
                                @switch($ma)
                                    @case('nghe')
                                        @if ($am = Chang::amThanh($cauMon))
                                            <button type="button" class="lb-tc-lam lb-tc-lam-chinh" data-nghe="{{ $am }}" data-theo-chu><x-hinh ten="volume-2" />{{ __('Nghe câu này') }}</button>
                                        @endif
                                        <p>{{ __('Nghe trước, chữ hiện theo giọng đọc.') }}</p>
                                        @break
                                    @case('doc')
                                        <p>{{ __('Trong bài đọc, chạm từ nào là thấy nghĩa của từ đó.') }}</p>
                                        @break
                                    @case('ngu-phap')
                                        <label class="lb-tc-lam"><input type="checkbox" class="sr-only" data-dao><span class="lb-tc-gat"></span>{{ __('Đưa „heute“ lên đầu câu') }}</label>
                                        <p>{{ __('Đầu câu đổi, động từ vẫn đứng thứ hai.') }}</p>
                                        @break
                                    @case('bai-tap')
                                        <fieldset class="lb-tc-dap-an">
                                            <legend class="sr-only">{{ __('Chọn từ còn thiếu trước Kaffee') }}</legend>
                                            @foreach (['ein', 'eine', 'einen'] as $v)
                                                <label class="lb-tc-lam" lang="de"><input type="radio" name="dap" value="{{ $v }}" class="sr-only">{{ $v }}</label>
                                            @endforeach
                                        </fieldset>
                                        <div class="lb-tc-nhan">
                                            <p class="p-dau">{{ __('Chọn từ còn thiếu.') }}</p>
                                            <p class="p-ein" role="status">{{ __('Chưa đúng. Kaffee là der, và ở đây „ein“ phải thêm đuôi.') }}</p>
                                            <p class="p-eine" role="status">{{ __('Chưa đúng. „eine“ đi với từ die, còn Kaffee là der.') }}</p>
                                            <p class="p-einen" role="status">{{ __('Đúng rồi. Kaffee là der, nên ở đây là „einen“.') }}</p>
                                        </div>
                                        @break
                                    @case('viet')
                                        <label class="lb-tc-lam"><input type="checkbox" class="sr-only" data-cham><x-hinh ten="check" /><span class="l-chua">{{ __('Chấm câu này') }}</span><span class="l-roi">{{ __('Xem lại câu gốc') }}</span></label>
                                        <div class="lb-tc-nhan">
                                            <p class="p-chua">{{ __('Một người học vừa viết câu này.') }}</p>
                                            <p class="p-roi">{{ __('Zimtschnecke là die, nên „ein“ thành „eine“.') }}</p>
                                        </div>
                                        @break
                                    @case('noi')
                                        @if ($am = Chang::amThanh('die Zimtschnecke'))
                                            <button type="button" class="lb-tc-lam" data-nghe="{{ $am }}"><x-hinh ten="volume-2" />{{ __('Nghe mẫu') }}</button>
                                        @endif
                                        <p>{{ __('Ví dụ một lần chấm: chữ Z đọc là „ts“.') }}</p>
                                        @break
                                @endswitch
                            </div>
                        @endforeach
                    </div>
                </div>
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
        {{-- Ảnh cao tới 38rem mà tỉ lệ 3:2, nên màn hẹp cũng cần bản rộng cỡ 57rem mới nét --}}
        @php($anhKet = TrangChu::bia('dinh-nui'))
        <section class="lb-tc-ket" aria-labelledby="h-ket" @if ($anhKet) style="background-color: {{ $anhKet['mau'] }}" @endif>
            <img src="{{ $bia('dinh-nui', 1200) }}" srcset="{{ $bia('dinh-nui', 600) }} 600w, {{ $bia('dinh-nui', 1200) }} 1200w, {{ $bia('dinh-nui', 1920) }} 1920w" sizes="max(100vw, 57rem)" alt="" loading="lazy" decoding="async" style="object-position: {{ $anhKet['focus'][0] ?? 50 }}% {{ $anhKet['focus'][1] ?? 50 }}%">
            <div class="lb-tc-khung" data-hien>
                <h2 id="h-ket">
                    @if ($dauHtml !== '')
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
            @if (CongKhai::bat())
                <a href="{{ CongKhai::duongMucLuc(app()->getLocale()) }}" class="{{ $linkNho }}">{{ __('Ngữ pháp') }}</a>
            @endif
            <a href="{{ route('cong-khai.gia', ['tieng' => $tieng]) }}" class="{{ $linkNho }}">{{ __('gia.menu') }}</a>
            <a href="{{ route('dieu-khoan') }}" class="{{ $linkNho }}">{{ __('Điều khoản') }}</a>
            <a href="{{ route('quyen-rieng-tu') }}" class="{{ $linkNho }}">{{ __('Quyền riêng tư') }}</a>
        </nav>
        {{-- Giữ nguyên "Bản <tên bản>" ở mọi tiếng: bước deploy dò chữ này để biết web đã chạy bản mới --}}
        <p class="mt-2">Bản {{ config('app.release') }}</p>
    </footer>
</body>
</html>
