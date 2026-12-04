@php
    use App\Support\QuanTri\PromptAi;
    use App\Support\QuanTri\ThongKeAi;
    $o = 'padding: 0 .75rem; height: 2.25rem; text-align: right; border-bottom: 1px solid rgb(127 127 127 / .25); white-space: nowrap;';
    $oTrai = 'padding: 0 .75rem; height: 2.25rem; text-align: left; border-bottom: 1px solid rgb(127 127 127 / .25); white-space: nowrap;';
    // Tiêu đề cột: không đệm trên, cao hơn ô dữ liệu, chữ nằm đáy (mọi ô cùng một đệm thì bảng đơn điệu, khó tách đầu bảng)
    $dau = 'padding: 0 .75rem .5rem; height: 2.75rem; vertical-align: bottom; text-align: right; border-bottom: 1px solid rgb(127 127 127 / .25); white-space: nowrap;';
    $dauTrai = 'padding: 0 .75rem .5rem; height: 2.75rem; vertical-align: bottom; text-align: left; border-bottom: 1px solid rgb(127 127 127 / .25); white-space: nowrap;';
    $so = fn (int $n) => number_format($n, 0, ',', '.');
@endphp
<x-filament-panels::page>
    <p>Ngày tính theo giờ Thái Bình Dương (America/Los_Angeles), giống trần mỗi ngày của Google. Chi phí là chi phí quy đổi theo giá trả tiền.</p>

    <section aria-labelledby="tk-hom-nay">
        <h2 id="tk-hom-nay" style="font-weight: 600; font-size: 1.125rem">Hôm nay</h2>
        <dl style="display: flex; flex-wrap: wrap; gap: 2rem; margin-top: .5rem">
            <div>
                <dt>Lượt tới nhà cung cấp</dt>
                <dd style="font-size: 1.5rem; font-weight: 700">{{ $so($homNay['luot']) }} / {{ $so($homNay['tran_luot']) }}</dd>
            </div>
            <div>
                <dt>Chi phí (USD)</dt>
                <dd style="font-size: 1.5rem; font-weight: 700">{{ ThongKeAi::usd($homNay['chi_phi_micro']) }} / {{ number_format($homNay['tran_chi_phi_usd'], 2, ',', '.') }}</dd>
            </div>
            <div>
                <dt>Tháng này (USD)</dt>
                <dd style="font-size: 1.5rem; font-weight: 700">{{ ThongKeAi::usd($thangNay['chi_phi_micro']) }} / {{ number_format($thangNay['tran_usd'], 2, ',', '.') }}</dd>
            </div>
        </dl>
        <p style="margin-top: .5rem">Chấm phát âm hôm nay: {{ $so($homNay['phat_am_luot']) }} lượt · tháng này: {{ number_format($homNay['phat_am_phut_thang'], 1, ',', '.') }} phút</p>
    </section>

    <section aria-labelledby="tk-ngay" tabindex="0" style="overflow-x: auto">
        <h2 id="tk-ngay" style="font-weight: 600; font-size: 1.125rem">30 ngày gần nhất</h2>
        <table style="width: 100%; border-collapse: collapse; margin-top: .5rem; font-size: .875rem">
            <caption style="text-align: left; padding-bottom: .5rem">Mỗi dòng một ngày, mới trước. Thời gian chờ (ms) chỉ tính lượt thành công không lấy từ cache.</caption>
            <thead>
                <tr>
                    <th scope="col" style="{{ $dauTrai }}">Ngày</th>
                    <th scope="col" style="{{ $dau }}">Lượt</th>
                    <th scope="col" style="{{ $dau }}">Thành công</th>
                    <th scope="col" style="{{ $dau }}">Từ cache</th>
                    <th scope="col" style="{{ $dau }}">Lỗi</th>
                    <th scope="col" style="{{ $dau }}">Bị chặn</th>
                    <th scope="col" style="{{ $dau }}">Hết lượt</th>
                    <th scope="col" style="{{ $dau }}">Token vào</th>
                    <th scope="col" style="{{ $dau }}">Token ra</th>
                    <th scope="col" style="{{ $dau }}">Chi phí (USD)</th>
                    <th scope="col" style="{{ $dau }}">Chờ trung bình</th>
                    <th scope="col" style="{{ $dau }}">Chờ lâu nhất</th>
                </tr>
            </thead>
            <tbody>
                @foreach ($ngay as $d)
                    <tr>
                        <th scope="row" style="{{ $oTrai }} font-weight: 400">{{ $d['ngay'] }}</th>
                        <td style="{{ $o }}">{{ $so($d['luot']) }}</td>
                        <td style="{{ $o }}">{{ $so($d['ok']) }}</td>
                        <td style="{{ $o }}">{{ $so($d['cache']) }}</td>
                        <td style="{{ $o }}">{{ $so($d['loi']) }}</td>
                        <td style="{{ $o }}">{{ $so($d['chan']) }}</td>
                        <td style="{{ $o }}">{{ $so($d['het_luot']) }}</td>
                        <td style="{{ $o }}">{{ $so($d['token_vao']) }}</td>
                        <td style="{{ $o }}">{{ $so($d['token_ra']) }}</td>
                        <td style="{{ $o }}">{{ ThongKeAi::usd($d['chi_phi_micro']) }}</td>
                        <td style="{{ $o }}">{{ $d['cho_tb'] !== null ? $so($d['cho_tb']) : '—' }}</td>
                        <td style="{{ $o }}">{{ $d['cho_max'] !== null ? $so($d['cho_max']) : '—' }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </section>

    <section aria-labelledby="tk-loai" tabindex="0" style="overflow-x: auto">
        <h2 id="tk-loai" style="font-weight: 600; font-size: 1.125rem">Theo loại, 7 ngày gần nhất</h2>
        @if ($loai === [])
            <p style="margin-top: .5rem">Chưa có lượt hỏi AI nào trong 7 ngày qua.</p>
        @else
            <table style="width: 100%; border-collapse: collapse; margin-top: .5rem; font-size: .875rem">
                <thead>
                    <tr>
                        <th scope="col" style="{{ $dauTrai }}">Loại</th>
                        <th scope="col" style="{{ $dau }}">Lượt</th>
                        <th scope="col" style="{{ $dau }}">Từ cache</th>
                        <th scope="col" style="{{ $dau }}">Lỗi</th>
                        <th scope="col" style="{{ $dau }}">Chi phí (USD)</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach ($loai as $d)
                        <tr>
                            <th scope="row" style="{{ $oTrai }} font-weight: 400">{{ PromptAi::tenLoai($d['kind']) }}</th>
                            <td style="{{ $o }}">{{ $so($d['luot']) }}</td>
                            <td style="{{ $o }}">{{ $so($d['cache']) }}</td>
                            <td style="{{ $o }}">{{ $so($d['loi']) }}</td>
                            <td style="{{ $o }}">{{ ThongKeAi::usd($d['chi_phi_micro']) }}</td>
                        </tr>
                    @endforeach
                </tbody>
            </table>
        @endif
    </section>

    <section aria-labelledby="tk-thang">
        <h2 id="tk-thang" style="font-weight: 600; font-size: 1.125rem">Theo tháng và chức năng</h2>
        <p style="margin-top: .5rem">Chỉ tính lượt tới nhà cung cấp (không kể cache). Số người không kể lượt không có người học (dịch máy, chạy thử prompt, đo lời thoại).</p>
        @foreach ($thang as $t)
            <div tabindex="0" style="overflow-x: auto; margin-top: 1rem">
                <h3 style="font-weight: 600">Tháng {{ $t['thang'] }}</h3>
                @if ($t['dong'] === [])
                    <p style="margin-top: .25rem">Chưa có lượt nào.</p>
                @else
                    <table style="width: 100%; border-collapse: collapse; margin-top: .25rem; font-size: .875rem">
                        <thead>
                            <tr>
                                <th scope="col" style="{{ $dauTrai }}">Loại</th>
                                <th scope="col" style="{{ $dau }}">Lượt</th>
                                <th scope="col" style="{{ $dau }}">Số người</th>
                                <th scope="col" style="{{ $dau }}">Chi phí (USD)</th>
                                <th scope="col" style="{{ $dau }}">Mỗi người (USD)</th>
                            </tr>
                        </thead>
                        <tbody>
                            @foreach ($t['dong'] as $d)
                                <tr>
                                    <th scope="row" style="{{ $oTrai }} font-weight: 400">{{ PromptAi::tenLoai($d['kind']) }}</th>
                                    <td style="{{ $o }}">{{ $so($d['luot']) }}</td>
                                    <td style="{{ $o }}">{{ $so($d['nguoi']) }}</td>
                                    <td style="{{ $o }}">{{ ThongKeAi::usd($d['chi_phi_micro']) }}</td>
                                    <td style="{{ $o }}">{{ $d['moi_nguoi_micro'] !== null ? ThongKeAi::usd($d['moi_nguoi_micro']) : '—' }}</td>
                                </tr>
                            @endforeach
                            <tr>
                                <th scope="row" style="{{ $oTrai }}">Tổng</th>
                                <td style="{{ $o }} font-weight: 600">{{ $so($t['tong']['luot']) }}</td>
                                <td style="{{ $o }} font-weight: 600">{{ $so($t['tong']['nguoi']) }}</td>
                                <td style="{{ $o }} font-weight: 600">{{ ThongKeAi::usd($t['tong']['chi_phi_micro']) }}</td>
                                <td style="{{ $o }} font-weight: 600">{{ $t['tong']['moi_nguoi_micro'] !== null ? ThongKeAi::usd($t['tong']['moi_nguoi_micro']) : '—' }}</td>
                            </tr>
                        </tbody>
                    </table>
                @endif
            </div>
        @endforeach
    </section>
</x-filament-panels::page>
