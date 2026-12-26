{{-- Xem trước vị trí nhãn từ và điểm giữ (trang sửa ảnh mỗi ngày); chỉ để nhìn, trình đọc màn hình bỏ qua. --}}
@if ($src)
    <div aria-hidden="true" style="position: relative; max-width: 40rem; aspect-ratio: {{ (int) $rong }} / {{ max(1, (int) $cao) }};">
        <img src="{{ $src }}" alt="" style="display: block; width: 100%; height: 100%; border-radius: 0.5rem;">
        <span style="position: absolute; left: {{ $fx }}%; top: {{ $fy }}%; width: 2.25rem; height: 2.25rem; transform: translate(-50%, -50%); border: 2px dashed #fff; border-radius: 9999px; box-shadow: 0 0 0 2px rgb(0 0 0 / 0.45);"></span>
        @foreach ($tu as $i => $w)
            <span style="position: absolute; left: {{ (int) ($w['x'] ?? 50) }}%; top: {{ (int) ($w['y'] ?? 50) }}%; transform: translate(-50%, -50%); display: grid; place-items: center; width: 1.5rem; height: 1.5rem; border-radius: 9999px; background: #fff; color: #111; font-size: 0.75rem; font-weight: 700; box-shadow: 0 1px 3px rgb(0 0 0 / 0.5);">{{ $loop->iteration }}</span>
            {{-- Nhãn đứng cạnh vật: ô chữ cùng số, mép gần vật ở đúng label, toả ra xa vật (như datNhan của resources/js/app/lib/anhNgay.ts) --}}
            @if (filled($w['label_x'] ?? null) && filled($w['label_y'] ?? null))
                @php
                    $dx = ((int) $w['label_x'] - (int) ($w['x'] ?? 50)) * (int) $rong;
                    $dy = ((int) $w['label_y'] - (int) ($w['y'] ?? 50)) * (int) $cao;
                    $doi = abs($dx) >= abs($dy) ? ($dx < 0 ? '-100%, -50%' : '0, -50%') : ($dy < 0 ? '-50%, -100%' : '-50%, 0');
                @endphp
                <span style="position: absolute; left: {{ (int) $w['label_x'] }}%; top: {{ (int) $w['label_y'] }}%; transform: translate({{ $doi }}); padding: 0.125rem 0.5rem; border-radius: 0.375rem; background: rgb(20 24 40 / 0.92); color: #fff; font-size: 0.75rem; font-weight: 700; white-space: nowrap;">{{ $loop->iteration }} {{ $w['front'] ?? '' }}</span>
            @endif
        @endforeach
    </div>
    <p class="fi-sc-text" style="margin-top: 0.5rem; font-size: 0.875rem;">Chấm số là tâm của vật theo thứ tự từ; ô chữ là nhãn đứng cạnh vật (không có thì nhãn đứng ngay trên chấm); vòng nét đứt là điểm giữ khi cắt ảnh.</p>
@endif
