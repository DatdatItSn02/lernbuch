{{-- Trang ngữ pháp công khai (G5 tuần 2; làm lại 27/12/2026, docs/viec-trang-cong-khai.md). Đầu trang tối: ô tìm. Dưới đó tám mẫu câu tô màu,
     mỗi mẫu một chủ đề; rồi mọi bài theo sáu chặng, chọn chặng trên bậc thang ảnh (ô chọn, :has). Có $thema hay $q thì chỉ hiện kết quả.
     Trang không có script. Mọi link bài nằm sẵn trong HTML cho máy tìm kiếm. Biến: $tieng, $nhom, $thema, $q, $ketQua. --}}
@php
    use App\Support\Chang;
    use App\Support\CongKhai\CongKhai;
    use App\Support\CongKhai\MucLucNguPhap;
    use App\Support\NgonNgu;
    use App\Support\TrangChu;

    $goc = CongKhai::duongMucLuc($tieng);
    // Mẫu của tám chủ đề: v = động từ, der/die/das = màu của giống, m = chỗ đổi đuôi (nét bút dạ)
    $mau = [
        'artikel' => '<span class="text-der">der</span> <span class="text-die">die</span> <span class="text-das">das</span>',
        'kasus' => 'de<mark>r</mark> de<mark>n</mark> de<mark>m</mark>',
        'wortstellung' => 'Heute <b>lerne</b> ich',
        'nebensatz' => 'weil ich <b>lerne</b>',
        'vergangenheit' => 'ich <b>habe</b> <b>gelernt</b>',
        'adjektiv' => 'ein klein<mark>es</mark> Haus',
        'praeposition' => '<mark>mit</mark> dem Zug',
        'konjunktiv' => 'ich <b>hätte</b> gern',
    ];
    $tenChuDe = [
        'artikel' => __('Mạo từ và giống'), 'kasus' => __('Các cách'), 'wortstellung' => __('Trật tự từ'), 'nebensatz' => __('Câu phụ'),
        'vergangenheit' => __('Kể chuyện đã qua'), 'adjektiv' => __('Đuôi tính từ'), 'praeposition' => __('Giới từ'), 'konjunktiv' => __('Ước muốn và giả định'),
    ];
    // Mỗi chặng học gì, để chọn chặng khỏi phải mở từng danh sách
    $hoc = [
        1 => __('Câu đầu tiên, der die das, gọi món'), 2 => __('Kể chuyện đã qua, weil và dass'), 3 => __('Mệnh đề quan hệ, câu bị động'),
        4 => __('Lời dẫn gián tiếp, câu dài'), 5 => __('Văn trang trọng và học thuật'), 6 => __('Diễn đạt lại, sắc thái, ẩn ý'),
    ];
    $coKetQua = $thema !== null || $q !== '';
    $chang = array_values(array_filter($nhom, fn (array $n) => $n['cap'] !== null && Chang::co($n['cap'])));
    $khac = array_values(array_filter($nhom, fn (array $n) => $n['cap'] === null || ! Chang::co($n['cap'])));
@endphp
@extends('layouts.cong-khai', [
    'tieuDe' => __('Ngữ pháp tiếng Đức').' · Lernbuch',
    'moTa' => __('Ngữ pháp tiếng Đức từ A1 đến C2, xếp theo chủ đề và theo chặng, có ví dụ cho từng bài.'),
    'dayDu' => $goc,
    'cacTieng' => collect(NgonNgu::giaoDien())->mapWithKeys(fn (string $l) => [$l => CongKhai::duongMucLuc($l)])->all(),
    'rong' => true,
    'nutCuoi' => false,
    'khongMucLuc' => $coKetQua,
])

@section('noi-dung')
    <div class="lb-ck-toi @if ($coKetQua) lb-ck-toi-gon @endif">
        {{-- Ảnh ở nửa phải của khối đầu, chỉ máy tính; chữ và ô tìm đứng cạnh, không đè lên --}}
        @if (! $coKetQua)
            <img class="lb-ck-toi-anh" src="{{ asset('anh/bia/ch-57-600.jpg') }}" srcset="{{ asset('anh/bia/ch-57-600.jpg') }} 600w, {{ asset('anh/bia/ch-57-1200.jpg') }} 1200w" sizes="(min-width: 900px) 50vw, 1px" alt="" decoding="async" loading="lazy">
        @endif
        <h1>{{ __('Ngữ pháp tiếng Đức') }}</h1>
        <form action="{{ $goc }}" method="get" role="search" class="lb-ck-tim">
            <x-hinh ten="search" />
            <input type="search" name="q" value="{{ $q }}" maxlength="{{ MucLucNguPhap::TIM_TOI_DA }}" autocomplete="off" enterkeyhint="search"
                   aria-label="{{ __('Tìm bài ngữ pháp') }}" placeholder="{{ __('Dativ, weil, bị động …') }}">
            <button type="submit">{{ __('Tìm bài') }}</button>
        </form>
    </div>

    @if ($coKetQua)
        @php($so = MucLucNguPhap::soBai($ketQua))
        <section class="lb-ck-ket-qua" aria-labelledby="h-kq">
            <a class="lb-ck-ve" href="{{ $goc }}"><x-hinh ten="arrow-left" />{{ __('Mọi chủ đề') }}</a>
            @if ($thema !== null)
                <p class="lb-ck-mau" lang="de" style="view-transition-name: mau-{{ $thema }}">{!! $mau[$thema] !!}</p>
            @endif
            <h2 id="h-kq">
                @if ($thema !== null)
                    {{ $tenChuDe[$thema] }}
                @else
                    {{ $so > 0 ? __('Bài có „:chu“', ['chu' => $q]) : __('Chưa có bài nào về „:chu“', ['chu' => $q]) }}
                @endif
            </h2>
            @if ($so === 0)
                <p>{{ __('Thử gõ tên tiếng Đức, như Dativ hay Perfekt, hoặc chọn một chủ đề.') }}</p>
            @endif
            @foreach ($ketQua as $n)
                <h3>{{ $n['cap'] !== null ? TrangChu::tenCap($n['cap']) : __('Tra cứu') }}</h3>
                @include('cong-khai._danh-sach-bai', ['bai' => $n['bai']])
            @endforeach
        </section>
    @endif

    @if (! $coKetQua || $so === 0)
        <section aria-labelledby="h-cd" class="@if (! $coKetQua) lb-ck-de-len @endif">
            <h2 id="h-cd" class="sr-only">{{ __('Chủ đề') }}</h2>
            <ul class="lb-ck-tuong">
                @foreach ($mau as $ma => $cau)
                    <li style="--i: {{ $loop->index }}"><a href="{{ $goc }}?thema={{ $ma }}"><span class="lb-ck-mau" lang="de" style="view-transition-name: mau-{{ $ma }}">{!! $cau !!}</span><span class="ten">{{ $tenChuDe[$ma] }}<x-hinh ten="arrow-right" /></span></a></li>
                @endforeach
            </ul>
        </section>
    @endif

    @if (! $coKetQua)
        @if (count($chang) > 1)
            <section class="lb-ck-leo" aria-labelledby="h-ch">
                <div class="lb-ck-leo-chu">
                    <h2 id="h-ch">{{ __('Mọi bài, từ câu đầu tiên') }}</h2>
                    <div class="lb-ck-cac-hoc">
                        @foreach ($chang as $n)
                            <p data-cap="{{ $n['cap'] }}" id="hoc-{{ $n['cap'] }}">{{ $hoc[$n['cap']] ?? '' }}</p>
                        @endforeach
                    </div>
                </div>
                <x-bac-thang :cac="array_column($chang, 'cap')" ten="chang" :nhan="__('Các chặng')" :mo-ta="fn (int $cap) => 'hoc-'.$cap" co="(min-width: 768px) 720px, 100vw" />
                @foreach ($chang as $n)
                    <div class="lb-ck-cap" data-cap="{{ $n['cap'] }}">
                        <h3 class="sr-only">{{ TrangChu::tenCap($n['cap']) }}</h3>
                        @include('cong-khai._danh-sach-bai', ['bai' => $n['bai']])
                    </div>
                @endforeach
            </section>
        @else
            @foreach ($chang as $n)
                <section class="lb-ck-nhom" aria-labelledby="h-cap-{{ $n['cap'] }}">
                    <h2 id="h-cap-{{ $n['cap'] }}">{{ TrangChu::tenCap($n['cap']) }}</h2>
                    @include('cong-khai._danh-sach-bai', ['bai' => $n['bai']])
                </section>
            @endforeach
        @endif
        @foreach ($khac as $n)
            <section class="lb-ck-nhom" aria-labelledby="h-khac">
                <h2 id="h-khac">{{ __('Chuyên đề và tra cứu') }}</h2>
                @include('cong-khai._danh-sach-bai', ['bai' => $n['bai']])
            </section>
        @endforeach
    @endif
@endsection
