<x-filament-panels::page>
    <div style="display: grid; gap: .75rem; max-width: 42rem">
        <p data-giao-dien="{{ $giaoDien }}">
            Người học đang thấy: <strong>{{ $giaoDien === 'l' ? 'giao diện L' : 'giao diện cũ (Vở ô li)' }}</strong>.
        </p>
        <p>Giao diện L đang làm dần: đợt này mới đổi màu, phông và bo góc; bố cục các màn đổi ở các đợt sau. Trang quản trị không đổi.</p>
        <p>
            <a href="{{ route('giao-dien', ['ma' => 'l']) }}" style="text-decoration: underline">Xem thử giao diện L trên trình duyệt này</a>
            ·
            <a href="{{ route('giao-dien', ['ma' => 'chung']) }}" style="text-decoration: underline">Thôi xem thử</a>
        </p>
        <p>Xem thử chỉ đổi trình duyệt đang dùng, không ảnh hưởng người khác; trang công khai cho máy tìm kiếm luôn theo giao diện chung.</p>
        @if ($sua !== null)
            <p style="font-size: .875rem; opacity: .8">Đổi lần cuối: {{ $sua['ten'] }}, {{ \Illuminate\Support\Carbon::createFromTimestamp($sua['luc'], 'Asia/Ho_Chi_Minh')->format('d/m/Y H:i') }} (giờ Việt Nam).</p>
        @endif
    </div>
</x-filament-panels::page>
