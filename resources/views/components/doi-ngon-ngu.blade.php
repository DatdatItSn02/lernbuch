{{-- Đổi tiếng giao diện (POST /ngon-ngu): mỗi tiếng một nút, tên viết bằng chính tiếng đó; nút của tiếng đang dùng có aria-current. --}}
<nav aria-label="{{ __('Ngôn ngữ') }}" {{ $attributes->class('text-label') }}>
    <form method="POST" action="{{ route('ngon-ngu') }}" class="flex flex-wrap items-center gap-x-4">
        @csrf
        @foreach (\App\Support\NgonNgu::giaoDien() as $ma)
            <button type="submit" name="ma" value="{{ $ma }}" lang="{{ $ma }}"
                @if (app()->getLocale() === $ma) aria-current="true" @endif
                class="inline-flex min-h-11 items-center underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus {{ app()->getLocale() === $ma ? 'font-semibold text-ink underline' : 'text-ink-2 hover:text-tim hover:underline' }}">{{ \App\Support\NgonNgu::TEN_RIENG[$ma] ?? $ma }}</button>
        @endforeach
    </form>
</nav>
