{{-- Xem trước vị trí nhãn từ và điểm giữ (trang sửa ảnh mỗi ngày); chỉ để nhìn, trình đọc màn hình bỏ qua. --}}
@if ($src)
    <div aria-hidden="true" style="position: relative; max-width: 40rem; aspect-ratio: {{ (int) $rong }} / {{ max(1, (int) $cao) }};">
        <img src="{{ $src }}" alt="" style="display: block; width: 100%; height: 100%; border-radius: 0.5rem;">
        <span style="position: absolute; left: {{ $fx }}%; top: {{ $fy }}%; width: 2.25rem; height: 2.25rem; transform: translate(-50%, -50%); border: 2px dashed #fff; border-radius: 9999px; box-shadow: 0 0 0 2px rgb(0 0 0 / 0.45);"></span>
        @foreach ($tu as $i => $w)
            <span style="position: absolute; left: {{ (int) ($w['x'] ?? 50) }}%; top: {{ (int) ($w['y'] ?? 50) }}%; transform: translate(-50%, -50%); display: grid; place-items: center; width: 1.5rem; height: 1.5rem; border-radius: 9999px; background: #fff; color: #111; font-size: 0.75rem; font-weight: 700; box-shadow: 0 1px 3px rgb(0 0 0 / 0.5);">{{ $loop->iteration }}</span>
        @endforeach
    </div>
    <p class="fi-sc-text" style="margin-top: 0.5rem; font-size: 0.875rem;">Chấm số là vị trí từng từ theo thứ tự; vòng nét đứt là điểm giữ khi cắt ảnh.</p>
@endif
