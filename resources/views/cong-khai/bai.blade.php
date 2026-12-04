{{-- Trang bài ngữ pháp công khai (G5 tuần 2). Bài chưa hiện đủ: CongKhai::bai đã cắt còn phần mở đầu trước khi tới đây. --}}
@php
    use App\Support\CongKhai\CongKhai;
    use App\Support\NgonNgu;
    $ten = $bai['ten'];
    $nutChinh = 'inline-flex min-h-11 items-center rounded-md border border-line bg-sheet px-5 text-label font-semibold text-tim transition-colors duration-200 hover:bg-tim-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
    $link = 'inline-flex min-h-11 items-center text-tim underline underline-offset-4 hover:text-tim-strong';
    $dongPhu = array_filter([$ten['phu'], $bai['level'], $bai['chapter']['name'] ?? null]);
    $tieuDe = $bai['level'] !== null ? __(':ten · Ngữ pháp tiếng Đức :cap', ['ten' => $ten['chinh'], 'cap' => $bai['level']]) : __(':ten · Ngữ pháp tiếng Đức', ['ten' => $ten['chinh']]);
@endphp
@extends('layouts.cong-khai', [
    'tieuDe' => $tieuDe,
    'moTa' => __('Bài ngữ pháp tiếng Đức: :ten. Có ví dụ và bài tập trên Lernbuch.', ['ten' => trim($ten['chinh'].' '.($ten['phu'] ?? ''))]),
    'dayDu' => CongKhai::duongBai($tieng, $bai['slug']),
    'cacTieng' => collect(NgonNgu::giaoDien())->mapWithKeys(fn (string $l) => [$l => CongKhai::duongBai($l, $bai['slug'])])->all(),
])

@section('noi-dung')
    <nav aria-label="{{ __('Ngữ pháp tiếng Đức') }}" class="text-label">
        <a href="{{ CongKhai::duongMucLuc($tieng) }}" class="{{ $link }}">{{ __('Mọi bài ngữ pháp') }}</a>
    </nav>
    <h1 @if ($ten['duc']) lang="de" @endif class="mt-2 text-headline font-bold text-balance break-words">{{ $ten['chinh'] }}</h1>
    @if ($dongPhu !== [])
        <p class="mt-2 text-label text-ink-2">{{ implode(' · ', $dongPhu) }}</p>
    @endif
    @if ($bai['machine'])
        <p class="mt-4 rounded-md border border-line bg-sunken px-4 py-2 text-label">{{ __('Bản dịch máy, chưa duyệt.') }}</p>
    @endif

    <div class="mt-4 text-body">
        @include('cong-khai._khoi', ['khoi' => $bai['blocks'], 'tieng' => $tieng])
    </div>

    @unless ($bai['full'])
        <div class="mt-8 rounded-md border border-line bg-sheet px-5 py-4" data-mo-dau>
            <p class="text-body">{{ $bai['rest'] > 0 ? __('Đây là phần mở đầu. Bài còn :n phần nữa trong app.', ['n' => $bai['rest']]) : __('Đây là phần mở đầu của bài.') }}</p>
            <p class="mt-3"><a class="{{ $nutChinh }}" href="{{ CongKhai::duongChu($tieng) }}">{{ __('Đọc cả bài và làm bài tập trong app') }}</a></p>
        </div>
    @endunless

    <nav aria-label="{{ __('Bài trước') }} · {{ __('Bài sau') }}" class="mt-10 flex flex-wrap justify-between gap-4 border-t border-line pt-3 text-label">
        @if ($bai['prev'])
            <a href="{{ $bai['prev']['url'] }}" class="{{ $link }}">← {{ __('Bài trước') }}: {{ $bai['prev']['ten']['chinh'] }}</a>
        @endif
        @if ($bai['next'])
            <a href="{{ $bai['next']['url'] }}" class="{{ $link }}">{{ __('Bài sau') }}: {{ $bai['next']['ten']['chinh'] }} →</a>
        @endif
    </nav>
@endsection
