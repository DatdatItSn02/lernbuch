<x-filament-panels::page>
    <div style="display: grid; gap: 2rem; max-width: 48rem">
        <section style="display: grid; gap: .5rem">
            <p data-trang-thai="{{ $bat ? 'bat' : 'tat' }}">
                @if ($bat)
                    Đang <strong>mở đủ chức năng</strong>: mọi người dùng quyền lợi của gói {{ $goiMo }} (hoặc gói của họ nếu tốt hơn).
                @else
                    Đang <strong>tắt</strong>: mỗi người dùng đúng quyền lợi của gói mình; ai chưa có gói dùng gói Free.
                @endif
            </p>
            @if ($bat && ! $choTat)
                <p>Chưa tắt được: app chưa có màn khoá và mời nâng cấp (G4 tuần 2). Nút tắt mở ở cổng mở bán.</p>
            @endif
            @if ($sua !== null)
                <p style="font-size: .875rem; opacity: .8">Đổi lần cuối: {{ $sua['ten'] }}, {{ \Illuminate\Support\Carbon::createFromTimestamp($sua['luc'], 'Asia/Ho_Chi_Minh')->format('d/m/Y H:i') }} (giờ Việt Nam).</p>
            @endif
        </section>

        <section style="display: grid; gap: .75rem">
            <h2 style="font-weight: 600; font-size: 1.125rem">Nếu tắt</h2>
            <p data-ve-free="{{ $xem['ve_free'] }}">
                {{ $xem['ve_free'] }} trên {{ $xem['nguoi'] }} tài khoản người học sẽ dùng quyền lợi Free; {{ $xem['co_goi'] }} người đang có gói Premium giữ nguyên.
            </p>
            <table style="width: 100%; border-collapse: collapse">
                <thead>
                    <tr style="text-align: left; border-bottom: 1px solid rgb(0 0 0 / .1)"><th style="padding: .25rem 0">Quyền lợi</th><th>Hạn Free</th><th>Số người đang vượt</th></tr>
                </thead>
                <tbody>
                    @foreach ($xem['vuot'] as $ma => $v)
                        <tr style="border-bottom: 1px solid rgb(0 0 0 / .05)" data-vuot="{{ $ma }}:{{ $v['nguoi'] }}">
                            <td style="padding: .625rem 0">{{ $tenQuyenLoi[$ma] ?? $ma }}</td>
                            <td>{{ $v['limit'] === -1 ? 'không giới hạn' : $v['limit'] }}</td>
                            <td>{{ $v['nguoi'] }}</td>
                        </tr>
                    @endforeach
                </tbody>
            </table>
            <p style="font-size: .875rem; opacity: .8">Họ giữ nguyên cái đã có, chỉ không tạo thêm được.</p>
        </section>

        <section style="display: grid; gap: .75rem">
            <h2 style="font-weight: 600; font-size: 1.125rem">Nội dung người Free dùng được</h2>
            <table style="width: 100%; border-collapse: collapse">
                <thead>
                    <tr style="text-align: left; border-bottom: 1px solid rgb(0 0 0 / .1)"><th style="padding: .25rem 0">Loại</th><th>Free dùng được</th></tr>
                </thead>
                <tbody>
                    @foreach ($xem['noi_dung'] as $kind => $n)
                        <tr style="border-bottom: 1px solid rgb(0 0 0 / .05)" data-noi-dung="{{ $kind }}:{{ $n['free'] }}/{{ $n['tong'] }}">
                            <td style="padding: .625rem 0">{{ $n['ten'] }}</td>
                            <td>
                                {{ $n['free'] }} / {{ $n['tong'] }}
                                @if ($n['free'] === 0 && $n['tong'] > 0)
                                    <strong> · người Free không có gì</strong>
                                @endif
                            </td>
                        </tr>
                    @endforeach
                </tbody>
            </table>
            <p style="font-size: .875rem; opacity: .8">Bài có cấp A1 thì Free luôn dùng được. Chủ đề từ vựng không có cấp: chỉ chủ đề đặt "Free" ở trang Chủ đề.</p>
        </section>
    </div>
</x-filament-panels::page>
