{{-- Trang từ công khai (G5 tuần 2): từ, dạng khác, cấp, nghĩa, một câu ví dụ, từ cùng chủ đề. --}}
@php
    use App\Support\CongKhai\CongKhai;
    $mauMaoTu = ['der' => 'text-der', 'die' => 'text-die', 'das' => 'text-das'];
    $dong = array_filter([$the['collection'], $the['level'] !== null ? __('Trình độ :cap', ['cap' => $the['level']]) : null, $the['topic'] !== null ? __('Chủ đề: :ten', ['ten' => $the['topic']]) : null]);
@endphp
@extends('layouts.cong-khai', [
    'tieuDe' => __(':tu: nghĩa tiếng Việt, câu ví dụ', ['tu' => $the['front']]),
    'moTa' => __(':tu nghĩa là “:nghia”. Xem câu ví dụ và học từ này bằng thẻ ôn theo lịch trên Lernbuch.', ['tu' => $the['front'], 'nghia' => $the['meaning']]),
    'dayDu' => CongKhai::duongThe($tieng, $the['id'], $the['front']),
    'cacTieng' => $the['alternates'],
])

@section('noi-dung')
    <h1 lang="de" class="text-headline font-bold break-words">
        @if ($the['article'] !== null)<span class="{{ $mauMaoTu[$the['article']] ?? '' }}">{{ $the['article'] }}</span> @endif{{ $the['word'] }}
    </h1>
    @if ($dong !== [])
        <p class="mt-2 text-label text-ink-2">{{ implode(' · ', $dong) }}</p>
    @endif

    @if ($the['forms'] !== null)
        <h2 class="mt-8 text-title font-bold">{{ __('Dạng khác') }}</h2>
        <p lang="de" class="mt-2 text-body">{{ $the['forms'] }}</p>
    @endif

    <h2 class="mt-8 text-title font-bold">{{ __('Nghĩa') }}</h2>
    <ul class="mt-2 space-y-1 text-body">
        @foreach ($the['meanings'] as $i => $n)
            <li lang="{{ $n['lang'] }}" class="{{ $i > 0 ? 'text-ink-2' : 'font-semibold' }} {{ $n['lang'] === 'zh' ? 'font-zh' : '' }}">{{ $n['text'] }}</li>
        @endforeach
    </ul>

    @if ($the['example'] !== null)
        <h2 class="mt-8 text-title font-bold">{{ __('Câu ví dụ') }}</h2>
        <div class="mt-2 border-l-[3px] border-line-strong py-0.5 pl-3">
            <p lang="de" class="font-semibold break-words">{{ $the['example']['sentence'] }}</p>
            @if ($the['example']['translation'] !== null)
                <p lang="{{ $tieng }}" class="text-ink-2">{{ $the['example']['translation'] }}</p>
            @endif
        </div>
    @endif

    <p class="mt-8 text-body">{{ __('Học từ này trong app: nghe phát âm, lật thẻ, ôn theo lịch.') }}</p>

    @if ($the['neighbors'] !== [])
        <h2 class="mt-8 text-title font-bold">{{ __('Từ cùng chủ đề') }}</h2>
        <ul class="mt-2 flex flex-wrap gap-x-5 text-body">
            @foreach ($the['neighbors'] as $n)
                <li><a lang="de" href="{{ $n['url'] }}" class="inline-flex min-h-11 items-center text-tim underline underline-offset-4 hover:text-tim-strong">{{ $n['front'] }}</a></li>
            @endforeach
        </ul>
    @endif
@endsection
