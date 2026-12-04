<x-filament-panels::page>
    <div style="display: grid; gap: .75rem; max-width: 46rem">
        <p data-trang-thai="{{ $bat ? 'bat' : 'tat' }}">
            @if ($bat)
                Trang công khai đang <strong>bật</strong>: người chưa đăng nhập và máy tìm kiếm mở được trang từ, trang ngữ pháp.
            @else
                Trang công khai đang <strong>tắt</strong>: các trang từ, trang ngữ pháp và sitemap trả "không tìm thấy".
            @endif
        </p>
        <table style="border-collapse: collapse">
            <caption style="text-align: left; font-weight: 600; padding-bottom: .25rem">Số trang</caption>
            <tbody>
                @foreach ($dem['the'] as $tieng => $so)
                    <tr>
                        <th scope="row" style="text-align: left; padding: .25rem 1rem .25rem 0; font-weight: 400">Trang từ ({{ $tieng }})</th>
                        <td data-so-the="{{ $tieng }}" style="padding: .25rem 0">{{ number_format($so, 0, ',', '.') }}</td>
                    </tr>
                @endforeach
                <tr>
                    <th scope="row" style="text-align: left; padding: .25rem 1rem .25rem 0; font-weight: 400">Bài ngữ pháp hiện đủ</th>
                    <td data-bai-du style="padding: .25rem 0">{{ $dem['bai_du'] }}/{{ $dem['bai'] }}</td>
                </tr>
            </tbody>
        </table>
        <p>Sitemap: <code>{{ url('/sitemap.xml') }}</code></p>
        <p>Địa chỉ trong sitemap lấy theo tên miền đang dùng. Đổi tên miền thì cần chuyển hướng từ tên miền cũ.</p>
        @if ($sua !== null)
            <p style="font-size: .875rem; opacity: .8">Đổi lần cuối: {{ $sua['ten'] }}, {{ \Illuminate\Support\Carbon::createFromTimestamp($sua['luc'], 'Asia/Ho_Chi_Minh')->format('d/m/Y H:i') }} (giờ Việt Nam).</p>
        @endif
    </div>
</x-filament-panels::page>
