{{-- Trang bài ngữ pháp công khai (G5 tuần 2; làm lại 27/12/2026, docs/viec-trang-cong-khai.md): bài ở giữa, bên cạnh là các phần của bài và
     nút vào đúng bài đó trong app. Bài chưa hiện đủ: CongKhai::bai đã cắt còn phần mở đầu, chỉ tên các phần còn lại là có ở đây. --}}
@php
    use App\Support\CongKhai\CongKhai;
    use App\Support\NgonNgu;

    $ten = $bai['ten'];
    $dongPhu = array_filter([$bai['level'], $bai['chapter']]);
    $tieuDe = $bai['level'] !== null ? __(':ten · Ngữ pháp tiếng Đức :cap', ['ten' => $ten['chinh'], 'cap' => $bai['level']]) : __(':ten · Ngữ pháp tiếng Đức', ['ten' => $ten['chinh']]);
@endphp
@extends('layouts.cong-khai', [
    'tieuDe' => $tieuDe,
    'moTa' => __('Bài ngữ pháp tiếng Đức: :ten. Có ví dụ và bài tập trên Lernbuch.', ['ten' => trim($ten['chinh'].($ten['phu'] !== '' ? ' · '.$ten['phu'] : ''))]),
    'dayDu' => CongKhai::duongBai($tieng, $bai['slug']),
    'cacTieng' => collect(NgonNgu::giaoDien())->mapWithKeys(fn (string $l) => [$l => CongKhai::duongBai($l, $bai['slug'])])->all(),
    'rong' => true,
    'nutCuoi' => false,
])

@section('noi-dung')
    <div class="lb-ck-doc">
        <div class="lb-ck-doc-dau">
            <a class="lb-ck-ve" href="{{ CongKhai::duongMucLuc($tieng) }}"><x-hinh ten="arrow-left" />{{ __('Mọi bài ngữ pháp') }}</a>
            <h1 @if ($ten['duc']) lang="de" @endif>{{ $ten['chinh'] }}</h1>
            @if ($dongPhu !== [])
                <p>{{ implode(' · ', $dongPhu) }}</p>
            @endif
        </div>

        <article class="lb-ck-doc-bai">
            @if ($bai['machine'])
                <p class="mb-4 rounded-md bg-sunken px-4 py-2 text-label">{{ __('Bản dịch máy, chưa duyệt.') }}</p>
            @endif
            @include('cong-khai._khoi', ['khoi' => $bai['blocks'], 'tieng' => $tieng, 'tenBai' => $ten['chinh'], 'chuong' => $bai['chuong']])
        </article>

        <aside class="lb-ck-doc-ben" aria-labelledby="h-phan" @unless ($bai['full']) data-mo-dau @endunless>
            <h2 id="h-phan">{{ __('Trong bài này') }}</h2>
            @if ($bai['parts'] !== [])
                <ol>
                    @foreach ($bai['parts'] as $i => $p)
                        <li>@if ($p['co'])<a href="#phan-{{ $i + 1 }}">{{ $p['ten'] }}</a>@else<span>{{ $p['ten'] }}<span class="sr-only"> ({{ __('trong app') }})</span></span>@endif</li>
                    @endforeach
                </ol>
            @endif
            <a class="lb-ck-nut lb-ck-nut-chinh" href="{{ url('/app/ngu-phap/'.$bai['slug']) }}">{{ $bai['full'] ? __('Làm bài tập trong app') : __('Đọc tiếp trong app') }}<x-hinh ten="arrow-right" /></a>
        </aside>

        @if ($bai['prev'] || $bai['next'])
            <nav class="lb-ck-doc-ke" aria-label="{{ __('Bài trước') }} · {{ __('Bài sau') }}">
                @if ($bai['prev'])
                    <a href="{{ $bai['prev']['url'] }}"><small><x-hinh ten="arrow-left" />{{ __('Bài trước') }}</small><b @if ($bai['prev']['ten']['duc']) lang="de" @endif>{{ $bai['prev']['ten']['chinh'] }}</b></a>
                @endif
                @if ($bai['next'])
                    <a class="sau" href="{{ $bai['next']['url'] }}"><small>{{ __('Bài sau') }}<x-hinh ten="arrow-right" /></small><b @if ($bai['next']['ten']['duc']) lang="de" @endif>{{ $bai['next']['ten']['chinh'] }}</b></a>
                @endif
            </nav>
        @endif
    </div>
@endsection
