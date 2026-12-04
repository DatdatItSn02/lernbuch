{{-- Đổi tiếng giao diện: mỗi tiếng một nút, tên viết bằng chính tiếng đó; tiếng đang dùng có aria-current.
     Mặc định là form POST /ngon-ngu (có CSRF). Có $duong (tiếng → URL, trang công khai và "/vi", "/en"): link thường. --}}
@props(['duong' => null])
@php
    $lop = fn (string $ma) => 'inline-flex min-h-11 items-center underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus '
        .(app()->getLocale() === $ma ? 'font-semibold text-ink underline' : 'text-ink-2 hover:text-tim hover:underline');
@endphp
<nav aria-label="{{ __('Ngôn ngữ') }}" {{ $attributes->class('text-label') }}>
    @if (is_array($duong))
        <ul class="flex flex-wrap items-center gap-x-4">
            @foreach ($duong as $ma => $url)
                <li><a href="{{ $url }}" lang="{{ $ma }}" hreflang="{{ $ma }}" @if (app()->getLocale() === $ma) aria-current="true" @endif class="{{ $lop($ma) }}">{{ \App\Support\NgonNgu::TEN_RIENG[$ma] ?? $ma }}</a></li>
            @endforeach
        </ul>
    @else
        <form method="POST" action="{{ route('ngon-ngu') }}" class="flex flex-wrap items-center gap-x-4">
            @csrf
            @foreach (\App\Support\NgonNgu::giaoDien() as $ma)
                <button type="submit" name="ma" value="{{ $ma }}" lang="{{ $ma }}"
                    @if (app()->getLocale() === $ma) aria-current="true" @endif
                    class="{{ $lop($ma) }}">{{ \App\Support\NgonNgu::TEN_RIENG[$ma] ?? $ma }}</button>
            @endforeach
        </form>
    @endif
</nav>
