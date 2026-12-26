{{-- Ghi nguồn và giấy phép (Đức–Anh đợt 1): nguồn nội dung có lời ghi công (vd Wiktionary, CC BY-SA 4.0), và mô hình tạo giọng đọc khi web
     đã bật giọng Lernbuch (docs/viec-giong-lernbuch.md). Biến: $tieng, $ds. --}}
@php
    use App\Support\AmThanh;
    use App\Support\NgonNgu;

    $duong = fn (string $l) => route('cong-khai.nguon', ['tieng' => $l]);
    $link = 'font-semibold text-tim underline underline-offset-4 hover:text-tim-strong';
@endphp
@extends('layouts.cong-khai', [
    'tieuDe' => __('nguon.tieuDe'),
    'moTa' => __('nguon.moTa'),
    'dayDu' => $duong($tieng),
    'cacTieng' => collect(NgonNgu::giaoDien())->mapWithKeys(fn (string $l) => [$l => $duong($l)])->all(),
])

@section('noi-dung')
    <h1 class="text-headline font-bold">{{ __('nguon.tieuDe') }}</h1>
    <p class="mt-2 text-body text-ink-2">{{ __('nguon.moTa') }}</p>

    @if ($ds->isEmpty() && ! AmThanh::coBoGiong())
        <p class="mt-8">{{ __('nguon.trong') }}</p>
    @else
        <ul class="mt-8 space-y-6">
            @foreach ($ds as $n)
                <li>
                    <h2 class="text-title font-bold break-words">{{ $n->name }}</h2>
                    @if (filled($n->license))
                        <p class="mt-1 text-label text-ink-2">{{ __('nguon.giayPhep') }}: {{ $n->license }}</p>
                    @endif
                    <p class="mt-2 break-words">{{ $n->attribution }}</p>
                    @if (filled($n->url) && str_starts_with((string) $n->url, 'http'))
                        <p class="mt-1"><a href="{{ $n->url }}" rel="noopener" class="{{ $link }} break-all">{{ $n->url }}</a></p>
                    @endif
                </li>
            @endforeach
            @if (AmThanh::coBoGiong())
                <li>
                    <h2 class="text-title font-bold break-words">{{ __('nguon.giongTen') }}</h2>
                    <p class="mt-1 text-label text-ink-2">{{ __('nguon.giayPhep') }}: BigScience Open RAIL-M</p>
                    <p class="mt-2 break-words">{{ __('nguon.giongMoTa') }}</p>
                    <p class="mt-1"><a href="{{ AmThanh::NGUON_GIONG }}" rel="noopener" class="{{ $link }} break-all">{{ AmThanh::NGUON_GIONG }}</a></p>
                </li>
            @endif
        </ul>
    @endif
@endsection
