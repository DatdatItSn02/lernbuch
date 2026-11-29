@php
    use App\Support\QuanTri\ThongKeAi;
    $soDep = fn (int $n) => number_format($n, 0, ',', '.');
    $o = 'padding: 0 .75rem; height: 2.25rem; text-align: right; border-bottom: 1px solid rgb(127 127 127 / .25); font-variant-numeric: tabular-nums;';
    // Tiêu đề cột: không đệm trên, cao hơn ô dữ liệu, chữ nằm đáy
    $dau = 'padding: 0 .75rem .5rem; height: 2.75rem; vertical-align: bottom; text-align: right; border-bottom: 1px solid rgb(127 127 127 / .25);';
@endphp
<x-filament-widgets::widget>
    <x-filament::section>
        <x-slot name="heading">Tổng quan</x-slot>

        @if ($canhBao !== [])
            <div role="alert" style="margin-bottom: 1rem">
                <h2 style="font-weight: 600">Cần xử lý</h2>
                <ul style="list-style: disc; padding-left: 1.25rem">
                    @foreach ($canhBao as $c)
                        <li style="padding: .25rem 0">{{ $c['chu'] }} <a href="{{ $c['url'] }}" style="text-decoration: underline; font-weight: 600">Mở trang xử lý</a></li>
                    @endforeach
                </ul>
            </div>
        @endif

        <div style="display: grid; gap: 1.5rem; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr))">
            @isset($so['nguoi_hoc'])
                <section aria-labelledby="tq-nguoi-hoc">
                    <h2 id="tq-nguoi-hoc" style="font-weight: 600">Người học</h2>
                    <p>Đăng ký mới hôm nay: <strong>{{ $soDep($so['nguoi_hoc']['moi_hom_nay']) }}</strong> · 7 ngày: <strong>{{ $soDep($so['nguoi_hoc']['moi_7_ngay']) }}</strong></p>
                    <div tabindex="0" role="region" aria-label="Số người có học 7 ngày" style="overflow-x: auto">
                        <table style="border-collapse: collapse; margin-top: .25rem; font-size: .875rem">
                            <caption style="text-align: left">Số người có học mỗi ngày (giờ Việt Nam)</caption>
                            <thead><tr>
                                @foreach ($so['nguoi_hoc']['hoc_theo_ngay'] as $ngay => $n)
                                    <th scope="col" style="{{ $dau }}">{{ $ngay }}</th>
                                @endforeach
                            </tr></thead>
                            <tbody><tr>
                                @foreach ($so['nguoi_hoc']['hoc_theo_ngay'] as $n)
                                    <td style="{{ $o }}">{{ $soDep($n) }}</td>
                                @endforeach
                            </tr></tbody>
                        </table>
                    </div>
                </section>
            @endisset

            @isset($so['ai'])
                <section aria-labelledby="tq-ai">
                    <h2 id="tq-ai" style="font-weight: 600">AI hôm nay (giờ Thái Bình Dương)</h2>
                    <p>Lượt: <strong>{{ $soDep($so['ai']['luot']) }} / {{ $soDep($so['ai']['tran_luot']) }}</strong></p>
                    <p>Chi phí (USD): <strong>{{ ThongKeAi::usd($so['ai']['chi_phi_micro']) }} / {{ number_format($so['ai']['tran_chi_phi_usd'], 2, ',', '.') }}</strong></p>
                    <p>Chấm phát âm: {{ $soDep($so['ai']['phat_am_luot']) }} lượt · tháng này {{ number_format($so['ai']['phat_am_phut_thang'], 1, ',', '.') }} phút</p>
                </section>
            @endisset

            @if (isset($so['bao_loi']) || isset($so['yeu_cau']))
                <section aria-labelledby="tq-ho-tro">
                    <h2 id="tq-ho-tro" style="font-weight: 600">Hỗ trợ</h2>
                    @isset($so['bao_loi'])
                        <p>Báo lỗi đang chờ: <strong>{{ $soDep($so['bao_loi']) }}</strong></p>
                    @endisset
                    @isset($so['yeu_cau'])
                        <p>Yêu cầu đang mở: <strong>{{ $soDep($so['yeu_cau']) }}</strong></p>
                    @endisset
                </section>
            @endif

            @isset($so['noi_dung'])
                <section aria-labelledby="tq-noi-dung">
                    <h2 id="tq-noi-dung" style="font-weight: 600">Nội dung</h2>
                    <p>Lượt nhập đang chờ: <strong>{{ $soDep($so['noi_dung']['luot_cho']) }}</strong></p>
                    <p>Từ đã xuất bản chưa có audio: <strong>{{ $soDep($so['noi_dung']['thieu_audio']) }}</strong></p>
                </section>
            @endisset
        </div>
    </x-filament::section>
</x-filament-widgets::widget>
