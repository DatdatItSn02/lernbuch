{{-- Bảng giá công khai (cổng mở bán 1.3): bảng Free và Premium cùng 12 hàng và cách ghi số như màn Gói của app (screens/Goi.tsx),
     các gói đang bán hoặc câu "sắp mở bán", ba câu về thanh toán, người bán. Biến: $tieng, $bang, $nguoiBan, $hoanNgay.
     Giao diện L, đợt 17a: cùng thứ tự với màn Gói (screens/GoiL.tsx): ảnh đầu trang, các ô giá (không chọn được), năm điều
     Premium thêm (App\Support\Goi\GiaGoi), bảng so sánh gập, ô tin cậy, nút theo trạng thái như trang chủ; người bán ở chân. --}}
@php
    use App\Http\Middleware\KhachXemThu;
    use App\Support\Goi\GiaGoi;
    use App\Support\NgonNgu;
    use App\Support\QuanTri\DangNhapWebsite;
    use App\Support\TaiKhoan\TranDangKy;
    use App\Support\TrangChu;

    $duong = fn (string $l) => route('cong-khai.gia', ['tieng' => $l]);
    $oSo = function (mixed $v, bool $moiNgay): string {
        $n = is_numeric($v) ? (int) $v : 0;
        if ($n < 0) {
            return __('gia.khongGioiHan');
        }
        if ($n === 0) {
            return __('gia.khong');
        }

        return $moiNgay ? __('gia.moiNgay', ['n' => number_format($n, 0, ',', '.')]) : number_format($n, 0, ',', '.');
    };
    $hang = [
        ['noiDung', fn (array $q, bool $p) => __($p ? 'gia.noiDungPremium' : 'gia.noiDungFree')],
        ['modes', fn (array $q) => trans_choice('gia.soCheDo', $c = is_array($q['modes'] ?? null) ? count($q['modes']) : 0, ['n' => $c])],
        ['offline', fn (array $q) => __(($q['offline'] ?? false) === true ? 'gia.co' : 'gia.khong')],
    ];
    foreach (['custom_decks', 'dictation_links', 'exam_prep'] as $ma) {
        $hang[] = [$ma, fn (array $q) => $oSo($q[$ma] ?? 0, false)];
    }
    foreach (['ai_daily', 'pron_daily', 'writing_daily', 'speaking_daily', 'transcribe_daily', 'subtitle_fetches'] as $ma) {
        $hang[] = [$ma, fn (array $q) => $oSo($q[$ma] ?? 0, true)];
    }
    $chuKy = fn (array $g) => in_array($g['period_unit'], ['day', 'month', 'year', 'lifetime'], true)
        ? trans_choice('gia.chuKy.'.$g['period_unit'], $g['period_count'], ['n' => $g['period_count']])
        : $g['period_count'].' '.$g['period_unit'];
    $tien = fn (int $n) => number_format($n, 0, ',', '.');
    $free = $bang['compare']['free'];
    $prem = $bang['compare']['premium'];
    $link = 'font-semibold text-tim underline underline-offset-4 hover:text-tim-strong';
    $nutNhan = 'inline-flex min-h-12 items-center rounded-md bg-nhan px-6 font-bold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

    // Đợt 17a: cấp cao nhất của Premium, năm điều, ảnh đầu trang, nút theo trạng thái (như trang chủ)
    $cap = ['', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
    $capMax = $prem && is_array($prem['entitlements']['levels'] ?? null) && $prem['entitlements']['levels'] !== [] ? (int) max($prem['entitlements']['levels']) : 6;
    $dieu = $prem ? GiaGoi::namDieu($free['entitlements'], $prem['entitlements']) : [];
    $chuDieu = fn (array $x) => match ($x['loai']) {
        'noiDung' => [__('gia.dieuNoiDung', ['cap' => $cap[$x['cap']] ?? 'C2']), __('gia.dieuNoiDungFree')],
        'modes' => [__('gia.dieuModes', ['n' => $x['prem']]), __('gia.dieuModesFree', ['n' => $x['free']])],
        'offline' => [__('gia.dieuOffline'), null],
        'gioiHan' => [__('gia.dieuGioiHan'), __('gia.dieuGioiHanFree', ['a' => $x['free'][0], 'b' => $x['free'][1], 'c' => $x['free'][2]])],
        default => [$x['prem'] < 0 ? __('gia.dieuAiKhongGioiHan') : __('gia.dieuAi', ['n' => $x['prem']]), __('gia.dieuAiFree', ['n' => $x['free']])],
    };
    $anh = TrangChu::bia('dinh-nui');
    $nguoi = auth()->user();
    $daVao = $nguoi !== null && ! KhachXemThu::la($nguoi);
    $nutVao = [];
    if ($daVao || ! DangNhapWebsite::bat()) {
        $nutVao[] = [url('/app/goi'), __('gia.vaoApp'), 'chinh'];
    } else {
        if (TranDangKy::conCho()) {
            $nutVao[] = [route('register'), __('gia.taoTaiKhoan'), 'chinh'];
        }
        $nutVao[] = [route('login'), __('gia.dangNhap'), TranDangKy::conCho() ? 'phu' : 'chinh'];
    }
@endphp
@extends('layouts.cong-khai', [
    'tieuDe' => __('gia.tieuDe'),
    'moTa' => __('gia.moTa'),
    'dayDu' => $duong($tieng),
    'cacTieng' => collect(NgonNgu::giaoDien())->mapWithKeys(fn (string $l) => [$l => $duong($l)])->all(),
])

@section('noi-dung')
    <h1 class="text-headline font-bold">{{ __('gia.tieuDe') }}</h1>
    <p class="mt-2 text-body text-ink-2">{{ __('gia.moTa') }}</p>

    {{-- Ảnh đầu trang: câu chính của màn Gói --}}
    <div class="relative isolate mt-6 flex min-h-[200px] flex-col justify-end overflow-hidden rounded-lg p-5" style="background-color: {{ $anh['mau'] ?? '#22262f' }}">
        @if ($anh)
            <img src="{{ asset('anh/bia/dinh-nui-1200.jpg') }}" alt="" width="{{ $anh['rong'] }}" height="{{ $anh['cao'] }}" loading="lazy"
                 class="absolute inset-0 -z-20 size-full object-cover" style="object-position: {{ $anh['focus'][0] }}% {{ $anh['focus'][1] }}%">
        @endif
        <span aria-hidden="true" class="absolute inset-0 -z-10 bg-gradient-to-t from-[rgb(15_18_28/0.9)] via-[rgb(15_18_28/0.45)] to-transparent"></span>
        <p class="font-display text-[1.75rem] leading-tight font-extrabold text-[oklch(97.5%_0.008_75)]">{{ __('gia.tuaFree', ['cap' => $cap[$capMax] ?? 'C2']) }}</p>
        <p class="mt-1 text-[oklch(97.5%_0.008_75)] opacity-90">{{ __('gia.phuFree') }}</p>
    </div>

    <section class="mt-8" aria-labelledby="gia-cac-goi">
        <h2 id="gia-cac-goi" class="text-title font-bold">{{ __('gia.cacGoi') }}</h2>
        @if ($bang['offers'] === [])
            <p class="mt-2">{{ __('gia.sapBan') }}</p>
        @else
            <ul class="mt-3 grid gap-2.5">
                @foreach ($bang['offers'] as $g)
                    @php($pt = GiaGoi::tietKiem($g, $bang['offers']))
                    @php($thang = GiaGoi::giaThang($g))
                    <li data-ky="{{ $g['code'] }}" class="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-0.5 rounded-md border-[1.5px] border-line bg-sheet px-4 py-3.5">
                        <span class="font-semibold">
                            {{ $g['name'] }}
                            @if ($pt !== null)<span class="ml-1.5 inline-block rounded-sm bg-tim-tint px-2 py-0.5 text-label font-semibold">{{ __('gia.tietKiem', ['n' => $pt]) }}</span>@endif
                        </span>
                        <span class="row-span-2 text-right font-display text-[1.125rem] font-extrabold tabular-nums">
                            {{ __('gia.gia', ['gia' => $tien($g['price']), 'chuKy' => $chuKy($g)]) }}
                            @if ($g['compare_at_price'] !== null && $g['compare_at_price'] > $g['price'])
                                <span class="block text-label font-normal text-ink-2"><span class="sr-only">{{ __('gia.giaCu') }}: </span><s>{{ $tien($g['compare_at_price']) }}</s></span>
                            @endif
                            @if ($thang !== null && $thang !== $g['price'])
                                <small class="block font-sans text-label font-normal text-ink-2">{{ __('gia.moiThang', ['gia' => $tien($thang)]) }}</small>
                            @endif
                        </span>
                    </li>
                @endforeach
            </ul>
        @endif

        @if ($dieu !== [])
            <ul class="mt-6 grid gap-3" data-nam-dieu>
                @foreach ($dieu as $x)
                    @php([$chinh, $phu] = $chuDieu($x))
                    <li class="grid grid-cols-[1.5rem_1fr] items-start gap-2.5">
                        <svg aria-hidden="true" class="mt-0.5 size-5 text-pen" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 10 17.5 19 7"/></svg>
                        <span><b class="font-semibold">{{ $chinh }}</b>@if ($phu)<small class="block text-label text-ink-2">{{ $phu }}</small>@endif</span>
                    </li>
                @endforeach
            </ul>
        @endif

        <details class="mt-4">
            <summary class="inline-flex min-h-11 cursor-pointer items-center {{ $link }}">{{ __('gia.xemBang') }}</summary>
            <table class="mt-3 w-full table-fixed border-collapse text-left">
                <caption class="sr-only">{{ __('gia.tieuDe') }}</caption>
                <thead>
                    <tr class="border-b border-line">
                        <th scope="col" class="w-2/5 py-2 pr-3 text-label font-semibold text-ink-2">{{ __('gia.cotQuyenLoi') }}</th>
                        <th scope="col" class="py-2 pr-3 font-bold">{{ $free['name'] }}</th>
                        @if ($prem)<th scope="col" class="py-2 font-bold">{{ $prem['name'] }}</th>@endif
                    </tr>
                </thead>
                <tbody>
                    @foreach ($hang as [$ma, $o])
                        <tr class="border-b border-line align-top">
                            <th scope="row" class="py-2 pr-3 font-normal break-words">{{ __('gia.ql.'.$ma) }}</th>
                            <td class="py-2 pr-3 break-words">{{ $o($free['entitlements'], false) }}</td>
                            @if ($prem)<td class="py-2 break-words">{{ $o($prem['entitlements'], true) }}</td>@endif
                        </tr>
                    @endforeach
                </tbody>
            </table>
        </details>

        <p class="mt-3 rounded-md bg-sunken px-4 py-3.5 text-ink-2">
            <b class="text-ink">{{ __('gia.tinCayDam') }}</b> {{ __('gia.tinCay', ['n' => $hoanNgay]) }}
            <a href="{{ route('dieu-khoan') }}" class="{{ $link }}">{{ __('gia.xemDieuKhoan') }}</a>
        </p>

        @if ($bang['offers'] !== [])
            <p class="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
                @foreach ($nutVao as [$href, $chu, $kieu])
                    <a class="{{ $kieu === 'chinh' ? $nutNhan : $link.' inline-flex min-h-11 items-center' }}" href="{{ $href }}">{{ $chu }}</a>
                @endforeach
            </p>
        @endif
    </section>

    @if ($nguoiBan)
        <p class="mt-10 border-t border-line pt-4 text-label text-ink-2">
            {{ __('gia.nguoiBan') }}: {{ implode(', ', array_filter([$nguoiBan['name'], $nguoiBan['address'], $nguoiBan['tax_id']])) }}
            @if ($nguoiBan['bct_url'] !== '')
                · <a href="{{ $nguoiBan['bct_url'] }}" rel="noopener" class="{{ $link }}">{{ __('gia.daThongBao') }}</a>
            @endif
        </p>
    @endif
@endsection
