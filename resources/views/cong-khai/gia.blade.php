{{-- Bảng giá công khai (cổng mở bán 1.3; làm lại 27/12/2026, docs/viec-trang-cong-khai.md). Hai gói đặt cạnh nhau: bậc thang ảnh cho thấy
     mỗi gói đi được tới đâu, dưới là các điều khác nhau xếp thẳng hàng; nhiều kỳ hạn thì chọn kỳ bằng ô chọn (:has), giá đổi theo.
     Một nút chính: mua Premium khi đang bán, không thì vào học miễn phí. Ba điều về thanh toán, rồi bảng đủ 12 mục gập lại.
     Người bán không ghi ở đây (người dùng 27/12/2026), còn ở Điều khoản. Trang không có script.
     Biến: $tieng, $bang, $hoanNgay, $boCongThuong (link thông báo website, rỗng thì không hiện). --}}
@php
    use App\Http\Middleware\KhachXemThu;
    use App\Support\Goi\GiaGoi;
    use App\Support\NgonNgu;
    use App\Support\QuanTri\DangNhapWebsite;
    use App\Support\TaiKhoan\TranDangKy;
    use App\Support\TrangChu;

    $duong = fn (string $l) => route('cong-khai.gia', ['tieng' => $l]);
    $tien = fn (int $n) => number_format($n, 0, ',', '.');
    $free = $bang['compare']['free'];
    $prem = $bang['compare']['premium'];
    $dangBan = $bang['offers'] !== [];
    $macDinh = GiaGoi::kyMacDinh($bang['offers']);
    // "tháng" cho một tháng, "6 tháng" cho sáu tháng
    $chuKy = fn (array $g) => in_array($g['period_unit'], ['day', 'month', 'year', 'lifetime'], true)
        ? ($g['period_count'] === 1 || $g['period_unit'] === 'lifetime' ? __('gia.motKy.'.$g['period_unit']) : trans_choice('gia.chuKy.'.$g['period_unit'], $g['period_count'], ['n' => $g['period_count']]))
        : $g['period_count'].' '.$g['period_unit'];
    $soKy = fn (array $g) => in_array($g['period_unit'], ['day', 'month', 'year', 'lifetime'], true)
        ? trans_choice('gia.chuKy.'.$g['period_unit'], $g['period_count'], ['n' => $g['period_count']]) : $chuKy($g);

    // Bậc thang: các cấp có chương trong khoá học (chưa có chương nào thì đủ sáu), sáng tới cấp mà gói mở
    $caps = TrangChu::soLieu()['caps'] ?: array_keys(TrangChu::CAP);
    $capMo = fn (?array $goi) => array_map('intval', is_array($goi['entitlements']['levels'] ?? null) ? $goi['entitlements']['levels'] : []);
    $capTen = fn (?array $goi, int $khong) => TrangChu::tenCap($capMo($goi) === [] ? $khong : max($capMo($goi)));

    // Gói miễn phí mở cấp nào thì ghi cấp đó (người dùng 27/12: Free mở tới B2), không ghi cố định A1
    $capFree = GiaGoi::khoangCap($capMo($free), __('gia.capDen'));
    $chuFree = $capFree === '' ? __('gia.chiBaiMau') : __('gia.noiDungFree', ['cap' => $capFree]);

    // Các điều của một gói, hai gói cùng thứ tự để đọc ngang được
    $chuDieu = function (array $x) use ($chuFree): string {
        [$ma, $n] = $x;

        return match (true) {
            $ma === 'noiDungFree' => $chuFree,
            $ma === 'noiDung' => __('gia.dieuNoiDung', ['cap' => TrangChu::tenCap($n)]),
            $ma === 'offline' => __('gia.ql.offline'),
            $n < 0 => __("gia.dieu.{$ma}VoHan"),
            default => trans_choice("gia.dieu.{$ma}", $n, ['n' => number_format($n, 0, ',', '.')]),
        };
    };

    // Bảng đủ: hai nhóm, nhóm sau là số lượt mỗi ngày
    $oSo = function (mixed $v): string {
        $n = is_numeric($v) ? (int) $v : 0;

        return $n < 0 ? __('gia.khongGioiHan') : ($n === 0 ? __('gia.khong') : number_format($n, 0, ',', '.'));
    };
    $nhomHang = [
        __('gia.nhomHoc') => [
            'noiDung' => fn (array $q, bool $p) => $p ? __('gia.noiDungPremium') : $chuFree,
            'modes' => fn (array $q) => is_array($q['modes'] ?? null) ? (string) count($q['modes']) : '0',
            ...(config('app.tai_ve') ? ['offline' => fn (array $q) => __(($q['offline'] ?? false) === true ? 'gia.co' : 'gia.khong')] : []),
            'custom_decks' => null, 'dictation_links' => null, 'exam_prep' => null,
        ],
        __('gia.nhomAi') => array_fill_keys(['ai_daily', 'pron_daily', 'writing_daily', 'speaking_daily', 'transcribe_daily', 'subtitle_fetches'], null),
    ];

    // Vào học miễn phí: đang xem thử hay đã đăng nhập thì vào thẳng app, không thì tạo tài khoản (hết chỗ thì đăng nhập)
    $nguoi = auth()->user();
    $vaoThang = ($nguoi !== null && ! KhachXemThu::la($nguoi)) || ! DangNhapWebsite::bat();
    $nutFree = $vaoThang ? [route('app'), __('gia.nutFree')] : (TranDangKy::conCho() ? [route('register'), __('gia.taoTaiKhoan')] : [route('login'), __('gia.dangNhap')]);
@endphp
@extends('layouts.cong-khai', [
    'tieuDe' => __('gia.tieuDe'),
    'moTa' => __('gia.moTa'),
    'dayDu' => $duong($tieng),
    'cacTieng' => collect(NgonNgu::giaoDien())->mapWithKeys(fn (string $l) => [$l => $duong($l)])->all(),
    'rong' => true,
    'nutCuoi' => false,
])

@section('noi-dung')
    <h1 class="lb-ck-tua">{{ __('gia.tua') }}</h1>

    <div class="lb-ck-goi">
        <section class="lb-ck-goi-free" aria-labelledby="goi-free">
            <x-bac-thang :cac="$caps" :mo="$capMo($free)" co="(min-width: 900px) 472px, 45vw" tai="eager" />
            <div class="lb-ck-goi-chu">
                <div class="lb-ck-goi-dau">
                    <h2 id="goi-free">{{ __('gia.free') }}</h2>
                    <p class="lb-ck-gia"><b>{{ __('gia.tien', ['gia' => '0']) }}</b></p>
                </div>
                <ul>
                    @foreach (GiaGoi::cacDieu($free['entitlements'], false) as $x)
                        <li><x-hinh ten="check" />{{ $chuDieu($x) }}</li>
                    @endforeach
                </ul>
                <a class="lb-ck-nut @unless ($dangBan) lb-ck-nut-chinh @endunless" href="{{ $nutFree[0] }}">{{ $nutFree[1] }}</a>
            </div>
        </section>

        @if ($prem)
            <section class="lb-ck-goi-prem" aria-labelledby="goi-prem">
                <x-bac-thang :cac="$caps" :mo="$capMo($prem)" co="(min-width: 900px) 472px, 100vw" tai="eager" />
                <div class="lb-ck-goi-chu">
                    <div class="lb-ck-goi-dau">
                        <h2 id="goi-prem">Premium</h2>
                        @if ($dangBan)
                            <div class="lb-ck-cac-gia">
                                @foreach ($bang['offers'] as $i => $g)
                                    @php($thang = GiaGoi::giaThang($g))
                                    <p class="lb-ck-gia" data-o="{{ $i }}" @if (count($bang['offers']) === 1) data-mot @endif>
                                        <b>{{ __('gia.tien', ['gia' => $tien($g['price'])]) }}</b> <span>/ {{ $chuKy($g) }}</span>
                                        @if ($g['compare_at_price'] !== null && $g['compare_at_price'] > $g['price'])
                                            <small><span class="sr-only">{{ __('gia.giaCu') }}: </span><s>{{ __('gia.tien', ['gia' => $tien($g['compare_at_price'])]) }}</s></small>
                                        @endif
                                        @if ($thang !== null && $thang !== $g['price'])
                                            <small>{{ __('gia.moiThang', ['gia' => $tien($thang)]) }}</small>
                                        @endif
                                    </p>
                                @endforeach
                            </div>
                        @endif
                    </div>
                    @if (! $dangBan)
                        <p class="lb-ck-sap">{{ __('gia.sapBan') }}</p>
                    @elseif (count($bang['offers']) > 1)
                        <fieldset class="lb-ck-ky">
                            <legend class="sr-only">{{ __('gia.chonKy') }}</legend>
                            @foreach ($bang['offers'] as $i => $g)
                                @php($pt = GiaGoi::tietKiem($g, $bang['offers']))
                                <label data-ky="{{ $g['code'] }}"><input type="radio" name="ky" value="{{ $i }}" class="sr-only" @checked($g['code'] === $macDinh)>{{ \Illuminate\Support\Str::ucfirst($soKy($g)) }}@if ($pt !== null)<small>{{ __('gia.tietKiem', ['n' => $pt]) }}</small>@endif</label>
                            @endforeach
                        </fieldset>
                    @endif
                    <ul>
                        @foreach (GiaGoi::cacDieu($prem['entitlements'], true) as $x)
                            <li><x-hinh ten="check" />{{ $chuDieu($x) }}</li>
                        @endforeach
                    </ul>
                    @if ($dangBan)
                        <a class="lb-ck-nut lb-ck-nut-chinh" href="{{ url('/app/goi') }}">{{ __('gia.nutPrem') }}<x-hinh ten="arrow-right" /></a>
                    @endif
                </div>
            </section>
        @endif
    </div>

    <ul class="lb-ck-tin">
        <li><x-hinh ten="qr-code" /><b>{{ __('gia.traQr') }}</b><span>{{ __('gia.traQrPhu') }}</span></li>
        <li><x-hinh ten="calendar-off" /><b>{{ __('gia.khongGiaHan') }}</b><span>{{ __('gia.khongGiaHanPhu') }}</span></li>
        <li><x-hinh ten="rotate-ccw" /><b>{{ __('gia.hoanTien', ['n' => $hoanNgay]) }}</b><span><a href="{{ route('dieu-khoan') }}">{{ __('gia.xemDieuKhoan') }}</a></span></li>
    </ul>

    <details class="lb-ck-so">
        <summary>{{ __('gia.xemBang') }}<x-hinh ten="chevron-down" /></summary>
        <table>
            <caption class="sr-only">{{ __('gia.free') }}, Premium</caption>
            <thead>
                <tr>
                    <th scope="col"><span class="sr-only">{{ __('gia.cotQuyenLoi') }}</span></th>
                    <th scope="col">{{ __('gia.free') }}</th>
                    @if ($prem)<th scope="col">Premium</th>@endif
                </tr>
            </thead>
            @foreach ($nhomHang as $tenNhom => $cacHang)
                <tbody>
                    <tr class="nhom"><th scope="rowgroup" colspan="{{ $prem ? 3 : 2 }}">{{ $tenNhom }}</th></tr>
                    @foreach ($cacHang as $ma => $o)
                        @php($o ??= fn (array $q) => $oSo($q[$ma] ?? 0))
                        <tr>
                            <th scope="row">{{ __('gia.ql.'.$ma) }}</th>
                            <td>{{ $o($free['entitlements'], false) }}</td>
                            @if ($prem)<td>{{ $o($prem['entitlements'], true) }}</td>@endif
                        </tr>
                    @endforeach
                </tbody>
            @endforeach
        </table>
    </details>

    @if ($boCongThuong !== '')
        <p class="lb-ck-bct"><a href="{{ $boCongThuong }}" rel="noopener">{{ __('gia.daThongBao') }}</a></p>
    @endif
@endsection
