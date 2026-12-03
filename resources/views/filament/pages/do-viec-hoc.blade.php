@php
    $o = 'padding: 0 .75rem; height: 2.25rem; text-align: right; border-bottom: 1px solid rgb(127 127 127 / .25); white-space: nowrap;';
    $oTrai = 'padding: 0 .75rem; height: 2.25rem; text-align: left; border-bottom: 1px solid rgb(127 127 127 / .25); white-space: nowrap;';
    // Tiêu đề cột: không đệm trên, cao hơn ô dữ liệu, chữ nằm đáy (mẫu thong-ke-ai)
    $dau = 'padding: 0 .75rem .5rem; height: 2.75rem; vertical-align: bottom; text-align: right; border-bottom: 1px solid rgb(127 127 127 / .25); white-space: nowrap;';
    $dauTrai = 'padding: 0 .75rem .5rem; height: 2.75rem; vertical-align: bottom; text-align: left; border-bottom: 1px solid rgb(127 127 127 / .25); white-space: nowrap;';
    $so = fn (int $n) => number_format($n, 0, ',', '.');
    $phan = fn (?float $x) => $x === null ? 'chưa đủ ngày' : number_format($x * 100, 1, ',', '.').' %';
    $p = $d['pheu'];
    $tl = fn (int $n) => $p['dang_ky'] > 0 ? number_format($n / $p['dang_ky'] * 100, 1, ',', '.').' %' : 'Không';
    $tb = $d['trung_binh'];
@endphp
<x-filament-panels::page>
    <p>Chỉ đếm người học: không tính nhân viên, khách xem thử, tài khoản thử, người đã xoá. Một ngày học là ngày có chấm thẻ hoặc làm bài tập. Số liệu tính lại mỗi 10 phút.</p>

    <section aria-labelledby="dvh-tong">
        <h2 id="dvh-tong" style="font-weight: 600; font-size: 1.125rem">Tóm tắt</h2>
        <dl style="display: flex; flex-wrap: wrap; gap: 2rem; margin-top: .5rem">
            <div>
                <dt>Người học mới 7 ngày</dt>
                <dd style="font-size: 1.5rem; font-weight: 700" data-so="moi-7">{{ $so($d['moi']['bay_ngay']) }}</dd>
            </div>
            <div>
                <dt>Người học mới 30 ngày</dt>
                <dd style="font-size: 1.5rem; font-weight: 700" data-so="moi-30">{{ $so($d['moi']['ba_muoi_ngay']) }}</dd>
            </div>
            <div>
                <dt>Thẻ mỗi ngày học (trung vị)</dt>
                <dd style="font-size: 1.5rem; font-weight: 700">{{ $tb['the_moi_ngay'] === null ? 'Không' : number_format($tb['the_moi_ngay'], 1, ',', '.') }}</dd>
            </div>
            <div>
                <dt>Ngày học đạt mục tiêu</dt>
                <dd style="font-size: 1.5rem; font-weight: 700">{{ $tb['dat_muc_tieu'] === null ? 'Không' : $phan($tb['dat_muc_tieu']) }}</dd>
            </div>
        </dl>
        <p style="margin-top: .5rem">Phút học mỗi ngày học (trung vị, 30 ngày): {{ $tb['phut_moi_ngay'] === null ? 'Không' : number_format($tb['phut_moi_ngay'], 1, ',', '.') }}</p>
    </section>

    <section aria-labelledby="dvh-quay-lai" tabindex="0" style="overflow-x: auto">
        <h2 id="dvh-quay-lai" style="font-weight: 600; font-size: 1.125rem">Quay lại theo tuần đăng ký</h2>
        <table style="width: 100%; border-collapse: collapse; margin-top: .5rem; font-size: .875rem">
            <caption style="text-align: left; padding-bottom: .5rem">D1: học lại ngày hôm sau. D7: học lại trong ngày thứ 7 tới 13 sau ngày đăng ký. Tuần theo giờ UTC, mới trước.</caption>
            <thead>
                <tr>
                    <th scope="col" style="{{ $dauTrai }}">Tuần</th>
                    <th scope="col" style="{{ $dau }}">Đăng ký</th>
                    <th scope="col" style="{{ $dau }}">D1</th>
                    <th scope="col" style="{{ $dau }}">D7</th>
                </tr>
            </thead>
            <tbody>
                @foreach ($d['quay_lai'] as $t)
                    <tr data-tuan="{{ $t['tuan'] }}">
                        <th scope="row" style="{{ $oTrai }} font-weight: 400">{{ $t['tuan'] }}</th>
                        <td style="{{ $o }}">{{ $so($t['so_nguoi']) }}</td>
                        <td style="{{ $o }}">{{ $t['so_nguoi'] === 0 ? 'Không' : $phan($t['d1']) }}</td>
                        <td style="{{ $o }}">{{ $t['so_nguoi'] === 0 ? 'Không' : $phan($t['d7']) }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </section>

    <section aria-labelledby="dvh-pheu" tabindex="0" style="overflow-x: auto">
        <h2 id="dvh-pheu" style="font-weight: 600; font-size: 1.125rem">Phễu 30 ngày</h2>
        <table style="width: 100%; border-collapse: collapse; margin-top: .5rem; font-size: .875rem">
            <caption style="text-align: left; padding-bottom: .5rem">Người đăng ký trong 30 ngày qua, đi tới bước nào. Tỉ lệ so với số đăng ký.</caption>
            <thead>
                <tr>
                    <th scope="col" style="{{ $dauTrai }}">Bước</th>
                    <th scope="col" style="{{ $dau }}">Người</th>
                    <th scope="col" style="{{ $dau }}">Tỉ lệ</th>
                </tr>
            </thead>
            <tbody>
                @foreach ([['Đăng ký', $p['dang_ky']], ['Xác minh email', $p['xac_minh']], ['Có ngày học đầu tiên', $p['hoc_1']], ['Có ngày học thứ hai', $p['hoc_2']]] as [$ten, $n])
                    <tr>
                        <th scope="row" style="{{ $oTrai }} font-weight: 400">{{ $ten }}</th>
                        <td style="{{ $o }}">{{ $so($n) }}</td>
                        <td style="{{ $o }}">{{ $tl($n) }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </section>

    <section aria-labelledby="dvh-ngay" tabindex="0" style="overflow-x: auto">
        <h2 id="dvh-ngay" style="font-weight: 600; font-size: 1.125rem">Người học mỗi ngày (30 ngày)</h2>
        <table style="width: 100%; border-collapse: collapse; margin-top: .5rem; font-size: .875rem">
            <caption style="text-align: left; padding-bottom: .5rem">Số người có ngày học, theo ngày ở múi giờ của từng người (có thể lệch vài giờ giữa các múi giờ). Mới trước.</caption>
            <thead>
                <tr>
                    <th scope="col" style="{{ $dauTrai }}">Ngày</th>
                    <th scope="col" style="{{ $dau }}">Người học</th>
                </tr>
            </thead>
            <tbody>
                @foreach ($d['hang_ngay'] as $n)
                    <tr>
                        <th scope="row" style="{{ $oTrai }} font-weight: 400">{{ $n['ngay'] }}</th>
                        <td style="{{ $o }}">{{ $so($n['nguoi']) }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </section>
</x-filament-panels::page>
