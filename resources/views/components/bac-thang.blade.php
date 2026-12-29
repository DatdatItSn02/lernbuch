{{-- Bậc thang của sáu chặng (App\Support\Chang): một dãy núi đi lên, mỗi bậc là một ô cửa nhìn vào cùng tấm ảnh, nên sườn núi nối liền
     từ A1 tới đỉnh ở C2. Dùng ở trang giới thiệu, ngữ pháp công khai (chọn được), bảng giá (chỉ xem). CSS: resources/css/bac-thang.css.
     $cac: các cấp có mặt, tăng dần; $ten: tên nhóm ô chọn, không có thì bậc thang chỉ để xem; $mo: các cấp sáng khi chỉ để xem;
     $moTa: hàm cấp → id của đoạn mô tả bậc đó (aria-describedby); $nhan: tên nhóm cho trình đọc; $co: thuộc tính sizes, bề rộng của cả
     bậc thang vì ảnh trải hết bề rộng đó; $tai: eager khi bậc thang nằm ngay màn đầu. --}}
@props(['cac', 'ten' => null, 'mo' => [], 'moTa' => null, 'nhan' => '', 'dau' => null, 'co' => '(min-width: 1120px) 1056px, 100vw', 'tai' => 'lazy'])
@php
    $the = $ten !== null ? 'fieldset' : 'div';
    $nui = \App\Support\Chang::DAY_NUI;
    $tep = implode(', ', array_map(fn (int $r) => \App\Support\Chang::dayNui($r)." {$r}w", $nui['rong']));
@endphp
<{{ $the }} {{ $attributes->class('lb-bac') }} @if ($ten === null) aria-hidden="true" @endif>
    @if ($ten !== null)
        <legend class="sr-only">{{ $nhan }}</legend>
    @endif
    @foreach ($cac as $i => $cap)
        <{{ $ten !== null ? 'label' : 'span' }} class="lb-bac-mot" style="--i: {{ $i }}" @if ($ten === null && in_array($cap, $mo, true)) data-mo @endif>
            @if ($ten !== null)
                <input type="radio" name="{{ $ten }}" value="{{ $cap }}" class="sr-only" @if ($moTa) aria-describedby="{{ $moTa($cap) }}" @endif @checked($i === 0)>
            @endif
            <span class="lb-bac-ten">{{ \App\Support\TrangChu::tenCap($cap) }}@if ($i === 0 && $dau) <small>{{ $dau }}</small>@endif</span>
            <span class="lb-bac-anh" style="--mau: {{ $nui['mau'] }}"><img src="{{ \App\Support\Chang::dayNui($nui['rong'][0]) }}" srcset="{{ $tep }}" sizes="{{ $co }}" alt="" width="{{ $nui['ti'][0] }}" height="{{ $nui['ti'][1] }}" loading="{{ $tai }}" decoding="async"></span>
        </{{ $ten !== null ? 'label' : 'span' }}>
    @endforeach
</{{ $the }}>
