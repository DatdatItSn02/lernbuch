@php($tien = fn ($v) => number_format((int) $v, 0, ',', '.').' đ')
<x-filament-panels::page>
    <div style="display: grid; gap: 2rem; max-width: 48rem">
        <form method="get" style="display: flex; gap: .75rem; align-items: end; flex-wrap: wrap">
            <label style="display: grid; gap: .25rem">
                <span style="font-weight: 600">Tháng (giờ Việt Nam)</span>
                <input type="month" name="thang" value="{{ $d['thang'] }}" style="min-height: 2.75rem; padding: 0 .75rem; border: 1px solid rgb(0 0 0 / .3); border-radius: .375rem; color: inherit; background: transparent">
            </label>
            <button type="submit" style="min-height: 2.75rem; padding: 0 1rem; border: 1px solid rgb(0 0 0 / .3); border-radius: .375rem; font-weight: 600">Xem</button>
        </form>

        <dl style="display: grid; grid-template-columns: max-content 1fr; gap: .5rem 1.5rem">
            <dt>Đơn đã thanh toán</dt><dd data-so-don="{{ $d['so_don'] }}">{{ $d['so_don'] }}</dd>
            <dt>Tiền vào (đã khớp đơn)</dt><dd data-tien-vao="{{ $d['tien_vao'] }}">{{ $tien($d['tien_vao']) }}</dd>
            <dt>Tiền hoàn trong tháng</dt><dd data-tien-hoan="{{ $d['tien_hoan'] }}">{{ $tien($d['tien_hoan']) }}</dd>
            <dt style="font-weight: 600">Thuần</dt><dd style="font-weight: 600" data-thuan="{{ $d['thuan'] }}">{{ $tien($d['thuan']) }}</dd>
            <dt>Giao dịch chưa khớp (mọi lúc)</dt><dd data-chua-khop="{{ $d['chua_khop'] }}">{{ $d['chua_khop'] }} khoản, {{ $tien($d['tien_chua_khop']) }}</dd>
        </dl>

        <section style="display: grid; gap: .75rem">
            <h2 style="font-weight: 600; font-size: 1.125rem">Theo gói</h2>
            @if ($d['theo_goi'] === [])
                <p>Chưa có đơn nào trong tháng.</p>
            @else
                <table style="width: 100%; border-collapse: collapse">
                    <thead>
                        <tr style="text-align: left; border-bottom: 1px solid rgb(0 0 0 / .1)"><th style="padding: .25rem 0">Gói</th><th>Số đơn</th><th>Tiền (theo đơn)</th></tr>
                    </thead>
                    <tbody>
                        @foreach ($d['theo_goi'] as $g)
                            <tr style="border-bottom: 1px solid rgb(0 0 0 / .05)"><td style="padding: .25rem 0">{{ $g['goi'] }}</td><td>{{ $g['so_don'] }}</td><td>{{ $tien($g['tien']) }}</td></tr>
                        @endforeach
                    </tbody>
                </table>
            @endif
        </section>
    </div>
</x-filament-panels::page>
