{{-- Mục lục ngữ pháp công khai (G5 tuần 2): theo cấp rồi theo chương, bài không thuộc chương ở nhóm cuối. --}}
@php
    use App\Support\CongKhai\CongKhai;
    use App\Support\NgonNgu;
@endphp
@extends('layouts.cong-khai', [
    'tieuDe' => __('Ngữ pháp tiếng Đức').' · Lernbuch',
    'moTa' => __('Ngữ pháp tiếng Đức từ A1 đến B2, có ví dụ cho từng bài.'),
    'dayDu' => CongKhai::duongMucLuc($tieng),
    'cacTieng' => collect(NgonNgu::giaoDien())->mapWithKeys(fn (string $l) => [$l => CongKhai::duongMucLuc($l)])->all(),
])

@section('noi-dung')
    <h1 class="text-headline font-bold">{{ __('Ngữ pháp tiếng Đức') }}</h1>
    <p class="mt-2 text-body text-ink-2">{{ __('Ngữ pháp tiếng Đức từ A1 đến B2, có ví dụ cho từng bài.') }}</p>
    @foreach ($nhom as $n)
        <section class="mt-8">
            <h2 class="text-title font-bold">@if ($n['cap'])<span class="mr-2 text-ink-2">{{ $n['cap'] }}</span>@endif{{ $n['ten'] }}</h2>
            <ul class="mt-2 space-y-1">
                @foreach ($n['bai'] as $b)
                    <li>
                        <a href="{{ $b['url'] }}" class="inline-flex min-h-11 flex-wrap items-baseline gap-x-2 py-1 underline-offset-4 hover:text-tim hover:underline">
                            <span @if ($b['ten']['duc']) lang="de" @endif class="font-semibold">{{ $b['ten']['chinh'] }}</span>
                            @if ($b['ten']['phu'])<span class="text-label text-ink-2">{{ $b['ten']['phu'] }}</span>@endif
                        </a>
                    </li>
                @endforeach
            </ul>
        </section>
    @endforeach
@endsection
