@php
    $o = 'padding: 0 .75rem; height: 2.25rem; text-align: left; border-bottom: 1px solid rgb(127 127 127 / .25);';
    // Tiêu đề cột: không đệm trên, cao hơn ô dữ liệu, chữ nằm đáy (như trang Từ hay được tra)
    $dau = 'padding: 0 .75rem .5rem; height: 2.75rem; vertical-align: bottom; text-align: left; border-bottom: 1px solid rgb(127 127 127 / .25);';
@endphp
<x-filament-panels::page>
    <p>Chỗ nội dung còn thiếu hoặc lệch, chỉ tính nội dung đang xuất bản. Mỗi dòng kèm tối đa {{ \App\Support\QuanTri\KiemTraChatLuong::SO_MAU }} mẫu; bấm mẫu để mở trang sửa.</p>

    <div tabindex="0" role="region" aria-label="Bảng kiểm tra chất lượng" style="overflow-x: auto">
        <table style="width: 100%; border-collapse: collapse; font-size: .875rem">
            <caption style="text-align: left; padding-bottom: .75rem">Số 0 là đã ổn.</caption>
            <thead>
                <tr>
                    <th scope="col" style="{{ $dau }}">Kiểm tra</th>
                    <th scope="col" style="{{ $dau }} text-align: right">Số chỗ</th>
                    <th scope="col" style="{{ $dau }}">Mẫu</th>
                </tr>
            </thead>
            <tbody>
                @foreach ($ds as $d)
                    <tr data-ma="{{ $d['ma'] }}">
                        {{-- Ô không đệm dọc, cao bằng dòng (như tu-hay-tra): đệm dọc giống nhau ở mọi ô thì bộ dò báo monotonous-spacing --}}
                        <th scope="row" style="{{ $o }} font-weight: 600; vertical-align: top; line-height: 2.25rem">{{ $d['ten'] }}</th>
                        <td style="{{ $o }} text-align: right; vertical-align: top; line-height: 2.25rem; font-variant-numeric: tabular-nums">{{ number_format($d['so'], 0, ',', '.') }}</td>
                        <td style="{{ $o }} vertical-align: top; line-height: 2.25rem">
                            @if ($d['mau'] === [])
                                Không có
                            @else
                                <ul style="margin: 0; padding: 0; list-style: none">
                                    @foreach ($d['mau'] as $m)
                                        <li>
                                            @if ($m['url'] !== null)
                                                <a href="{{ $m['url'] }}" style="text-decoration: underline; text-underline-offset: 2px">{{ $m['nhan'] }}</a>
                                            @else
                                                {{ $m['nhan'] }}
                                            @endif
                                        </li>
                                    @endforeach
                                </ul>
                            @endif
                        </td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </div>
</x-filament-panels::page>
