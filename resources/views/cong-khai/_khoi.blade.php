{{-- Các khối của bài ngữ pháp cho trang công khai (G5 tuần 2), theo components/KhoiNguPhap.tsx của app, khác ba điểm: không tô
     đậm, không tách câu (chỉ xuống dòng theo \n), không có nút Hỏi AI. Biến: $khoi, $tieng. Mọi chữ in bằng {{ }}, trừ khối md (Str::markdown, thoát HTML). --}}
@php
    use App\Support\CongKhai\ChuNguPhap;

    // Gom li, kv liền nhau thành một nhóm
    $nhom = [];
    foreach ($khoi as $k) {
        if (! is_array($k) || ! isset($k['t'])) {
            continue;
        }
        $cuoi = count($nhom) - 1;
        if (in_array($k['t'], ['li', 'kv'], true) && $cuoi >= 0 && $nhom[$cuoi]['t'] === $k['t'] && isset($nhom[$cuoi]['ds'])) {
            $nhom[$cuoi]['ds'][] = $k;
        } else {
            $nhom[] = in_array($k['t'], ['li', 'kv'], true) ? ['t' => $k['t'], 'ds' => [$k]] : $k;
        }
    }
    // Chữ của khối: một thứ tiếng thì giữ, nhiều thứ tiếng thì chọn một
    $chu = fn (?string $x) => ChuNguPhap::chonTieng(ChuNguPhap::tachTieng((string) $x), $tieng);
    $chuL = fn (mixed $L) => is_array($L) ? ChuNguPhap::chonTieng($L, $tieng) : null;
    $hop = ['tip' => __('Mẹo'), 'recap' => __('Nhắc lại'), 'note' => __('Lưu ý')];
@endphp
@foreach ($nhom as $k)
    @php $langKhoi = ($k['vi'] ?? false) ? 'vi' : null; @endphp
    @switch($k['t'])
        @case('li')
            <ul class="mt-3 list-disc space-y-1 pl-6">
                @foreach ($k['ds'] as $x)
                    @php $c = $chu($x['x'] ?? ''); @endphp
                    <li @if ($c && $c['lang']) lang="{{ $c['lang'] }}" @elseif ($x['vi'] ?? false) lang="vi" @endif>
                        @foreach (ChuNguPhap::cacDong($c['text'] ?? '') as $d)<span class="block">{{ $d }}</span>@endforeach
                    </li>
                @endforeach
            </ul>
            @break
        @case('kv')
            <dl class="mt-3 grid gap-x-5 gap-y-2 sm:grid-cols-[minmax(0,12rem)_1fr]">
                @foreach ($k['ds'] as $x)
                    @php $kh = $chu($x['k'] ?? ''); $c = $chu($x['x'] ?? ''); @endphp
                    <dt @if ($x['vi'] ?? false) lang="vi" @endif class="font-semibold">{{ $kh['text'] ?? '' }}</dt>
                    <dd @if ($c && $c['lang']) lang="{{ $c['lang'] }}" @elseif ($x['vi'] ?? false) lang="vi" @endif class="mb-1 sm:mb-0">
                        @foreach (ChuNguPhap::cacDong($c['text'] ?? '') as $d)<span class="block">{{ $d }}</span>@endforeach
                    </dd>
                @endforeach
            </dl>
            @break
        @case('h2')
            <h2 @if ($langKhoi) lang="vi" @endif class="mt-8 border-b border-line pb-1 text-title font-bold">{{ ChuNguPhap::tieuDePhan((string) ($k['x'] ?? '')) }}</h2>
            @break
        @case('h3')
            @php $c = $chu(ChuNguPhap::tieuDeNho((string) ($k['x'] ?? ''))); @endphp
            <h3 @if ($c && $c['lang']) lang="{{ $c['lang'] }}" @elseif ($langKhoi) lang="vi" @endif class="mt-5 font-bold">{{ $c['text'] ?? '' }}</h3>
            @break
        @case('p')
            @php $c = $chu($k['x'] ?? ''); @endphp
            <div @if ($c && $c['lang']) lang="{{ $c['lang'] }}" @elseif ($langKhoi) lang="vi" @endif class="mt-3">
                @foreach (ChuNguPhap::cacDong($c['text'] ?? '') as $d)<span class="block">{{ $d }}</span>@endforeach
            </div>
            @break
        @case('tip')
        @case('recap')
        @case('note')
            @php $c = $chu($k['x'] ?? ''); @endphp
            <aside class="mt-4 rounded-md bg-sunken px-4 py-3">
                <p class="text-label font-bold">{{ $hop[$k['t']] }}</p>
                <div @if ($c && $c['lang']) lang="{{ $c['lang'] }}" @elseif ($langKhoi) lang="vi" @endif class="mt-1">
                    @foreach (ChuNguPhap::cacDong($c['text'] ?? '') as $d)<span class="block">{{ $d }}</span>@endforeach
                </div>
            </aside>
            @break
        @case('tipl')
            @php $c = $chuL($k['L'] ?? null); @endphp
            @if ($c)
                <aside class="mt-4 rounded-md bg-sunken px-4 py-3">
                    <p class="text-label font-bold">{{ $hop['tip'] }}</p>
                    <div lang="{{ $c['lang'] }}" class="mt-1">
                        @foreach (ChuNguPhap::cacDong($c['text']) as $d)<span class="block">{{ $d }}</span>@endforeach
                    </div>
                </aside>
            @endif
            @break
        @case('fm')
            @php $c = $chuL($k['L'] ?? null); @endphp
            <div class="mt-4 border-y-[1.5px] border-line-strong py-3">
                <p lang="de" class="text-title font-bold break-words">{{ $k['x'] ?? '' }}</p>
                @if ($c)<p lang="{{ $c['lang'] }}" class="text-ink-2">{{ $c['text'] }}</p>@endif
            </div>
            @break
        @case('ex')
            @php
                $c = isset($k['L']) ? $chuL($k['L']) : (isset($k['tr']) ? $chu($k['tr']) : null);
                $langDich = $c && $c['lang'] ? $c['lang'] : $langKhoi;
            @endphp
            <div class="mt-2 border-l-[3px] border-line-strong py-0.5 pl-3">
                <p lang="de" class="font-semibold break-words">
                    @foreach (explode("\n", (string) ($k['x'] ?? '')) as $n => $d)
                        <span class="block">@if ($n === 0 && filled($k['who'] ?? null))<span class="font-normal text-ink-2">{{ $k['who'] }} · </span>@endif{{ $d }}</span>
                    @endforeach
                </p>
                @if ($c)<p @if ($langDich) lang="{{ $langDich }}" @endif class="text-ink-2">{{ $c['text'] }}</p>@endif
            </div>
            @break
        @case('tbl')
            <div @if ($langKhoi) lang="vi" @endif class="mt-4 overflow-x-auto">
                <table class="border-collapse text-left">
                    <tbody>
                        @foreach (($k['rows'] ?? []) as $hang)
                            <tr>
                                @foreach ((is_array($hang) ? $hang : []) as $o)
                                    @php
                                        $o = is_array($o) ? $o : [$o, 1, 0];
                                        $gop = (int) ($o[1] ?? 1);
                                        $kieu = (int) ($o[2] ?? 0);
                                    @endphp
                                    @if ($kieu === 1)
                                        <th scope="col" @if ($gop > 1) colspan="{{ $gop }}" @endif class="border border-line bg-sunken px-3 py-1.5 align-top font-semibold">{{ (string) ($o[0] ?? '') }}</th>
                                    @elseif ($kieu === 2)
                                        <th scope="row" @if ($gop > 1) colspan="{{ $gop }}" @endif class="border border-line px-3 py-1.5 align-top font-semibold">{{ (string) ($o[0] ?? '') }}</th>
                                    @else
                                        <td @if ($gop > 1) colspan="{{ $gop }}" @endif class="border border-line px-3 py-1.5 align-top">{{ (string) ($o[0] ?? '') }}</td>
                                    @endif
                                @endforeach
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            </div>
            @break
        @case('md')
            {{-- Đức–Anh đợt 2: thân markdown của bài nhập từ khoá học; HTML trong chữ bị thoát, không nhận link nguy hiểm --}}
            <div class="lb-md mt-4 [&_table]:border-collapse [&_td]:border [&_td]:border-line [&_td]:px-3 [&_td]:py-1.5 [&_th]:border [&_th]:border-line [&_th]:px-3 [&_th]:py-1.5 [&_table]:block [&_table]:overflow-x-auto [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:mt-3 [&_blockquote]:border-l-[3px] [&_blockquote]:border-line-strong [&_blockquote]:pl-3">
                {!! \Illuminate\Support\Str::markdown((string) ($k['x'] ?? ''), ['html_input' => 'escape', 'allow_unsafe_links' => false]) !!}
            </div>
            @break
    @endswitch
@endforeach
