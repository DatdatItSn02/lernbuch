{{-- Bảng giá công khai (cổng mở bán 1.3): bảng Free và Premium cùng 12 hàng và cách ghi số như màn Gói của app (screens/Goi.tsx),
     các gói đang bán hoặc câu "sắp mở bán", ba câu về thanh toán, người bán. Biến: $tieng, $bang, $nguoiBan, $hoanNgay. --}}
@php
    use App\Support\CongKhai\CongKhai;
    use App\Support\NgonNgu;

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
    $nut = 'inline-flex min-h-11 items-center rounded-md bg-tim px-5 text-label font-semibold text-on-tim transition-colors duration-200 hover:bg-tim-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
    $link = 'font-semibold text-tim underline underline-offset-4 hover:text-tim-strong';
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

    <table class="mt-8 w-full table-fixed border-collapse text-left">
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

    <section class="mt-10">
        <h2 class="text-title font-bold">{{ __('gia.cacGoi') }}</h2>
        @if ($bang['offers'] === [])
            <p class="mt-2">{{ __('gia.sapBan') }}</p>
        @else
            <ul class="mt-3 space-y-3">
                @foreach ($bang['offers'] as $g)
                    <li class="flex flex-wrap items-baseline gap-x-3">
                        <span class="font-semibold">{{ $g['name'] }}</span>
                        <span>{{ __('gia.gia', ['gia' => $tien($g['price']), 'chuKy' => $chuKy($g)]) }}</span>
                        @if ($g['compare_at_price'] !== null && $g['compare_at_price'] > $g['price'])
                            <span class="text-ink-2"><span class="sr-only">{{ __('gia.giaCu') }}: </span><s>{{ $tien($g['compare_at_price']) }}</s></span>
                        @endif
                    </li>
                @endforeach
            </ul>
            <p class="mt-5"><a class="{{ $nut }}" href="{{ url('/app/goi') }}">{{ __('gia.vaoApp') }}</a></p>
        @endif
        <p class="mt-5 text-ink-2">{{ __('gia.thanhToan', ['n' => $hoanNgay]) }} <a href="{{ route('dieu-khoan') }}" class="{{ $link }}">{{ __('gia.xemDieuKhoan') }}</a></p>
    </section>

    @if ($nguoiBan)
        <p class="mt-8 text-label text-ink-2">
            {{ __('gia.nguoiBan') }}: {{ implode(', ', array_filter([$nguoiBan['name'], $nguoiBan['address'], $nguoiBan['tax_id']])) }}
            @if ($nguoiBan['bct_url'] !== '')
                · <a href="{{ $nguoiBan['bct_url'] }}" rel="noopener" class="{{ $link }}">{{ __('gia.daThongBao') }}</a>
            @endif
        </p>
    @endif
@endsection
