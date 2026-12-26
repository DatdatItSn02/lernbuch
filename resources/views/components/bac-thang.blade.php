{{-- Bậc thang ảnh của sáu chặng (App\Support\Chang), từ thung lũng lên đỉnh núi: trang giới thiệu, ngữ pháp công khai (chọn được),
     bảng giá (chỉ xem). CSS: resources/css/bac-thang.css.
     $cac: các cấp có mặt, tăng dần; $ten: tên nhóm ô chọn, không có thì bậc thang chỉ để xem; $mo: các cấp sáng khi chỉ để xem;
     $moTa: hàm cấp → id của đoạn mô tả bậc đó (aria-describedby); $nhan: tên nhóm cho trình đọc; $co: thuộc tính sizes, tính sao cho
     điện thoại và máy tính thường lấy bản 800px (bản 1600px nặng gấp bốn, chỉ màn rất nét mới cần); $tai: eager khi bậc thang nằm ngay
     màn đầu. --}}
@props(['cac', 'ten' => null, 'mo' => [], 'moTa' => null, 'nhan' => '', 'dau' => null, 'co' => '(min-width: 768px) 40vw, 240px', 'tai' => 'lazy'])
@php
    $the = $ten !== null ? 'fieldset' : 'div';
@endphp
<{{ $the }} {{ $attributes->class('lb-bac') }} @if ($ten === null) aria-hidden="true" @endif>
    @if ($ten !== null)
        <legend class="sr-only">{{ $nhan }}</legend>
    @endif
    @foreach ($cac as $i => $cap)
        @php($anh = \App\Support\Chang::anh($cap))
        <{{ $ten !== null ? 'label' : 'span' }} class="lb-bac-mot" style="--i: {{ $i }}; --mau: {{ $anh['mau'] }}" @if ($ten === null && in_array($cap, $mo, true)) data-mo @endif>
            @if ($ten !== null)
                <input type="radio" name="{{ $ten }}" value="{{ $cap }}" class="sr-only" @if ($moTa) aria-describedby="{{ $moTa($cap) }}" @endif @checked($i === 0)>
            @endif
            <span class="lb-bac-ten">{{ \App\Support\TrangChu::tenCap($cap) }}@if ($i === 0 && $dau) <small>{{ $dau }}</small>@endif</span>
            <span class="lb-bac-anh"><img src="{{ $anh['nho'] }}" srcset="{{ $anh['nho'] }} {{ $anh['rongNho'] }}w, {{ $anh['lon'] }} {{ $anh['rongLon'] }}w" sizes="{{ $co }}" alt="" loading="{{ $tai }}" decoding="async" style="object-position: {{ $anh['x'] }}% {{ $anh['y'] }}%"></span>
        </{{ $ten !== null ? 'label' : 'span' }}>
    @endforeach
</{{ $the }}>
