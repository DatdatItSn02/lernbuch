{{-- Giao diện L, đợt 17c: thư biên lai (docs/viec-giao-dien-l-dot-17.md mục 5). Không có tên, địa chỉ, số điện thoại,
     mã số thuế người bán. Biến: $bl (mảng do App\Notifications\DonDaThanhToan dựng). --}}
@extends('thu.khung', ['chan' => $bl['chan']])

@section('xem-truoc'){{ $bl['xem_truoc'] }}@endsection

@section('than')
<tr><td style="padding:18px 24px 0;">
    <h1 style="margin:0;font-size:22px;line-height:1.3;font-weight:700;color:#1d253d;">{{ $bl['tua'] }}</h1>
    <p style="margin:6px 0 0;font-size:36px;line-height:1.15;font-weight:800;color:#1d253d;">{{ $bl['tong'] }}</p>
    <p style="margin:14px 0 0;padding:12px 14px;border-radius:8px;background:#fdebd3;font-size:15px;line-height:1.5;color:#1d253d;"><strong>{{ $bl['mo_dam'] }}</strong> {{ $bl['mo'] }}</p>
</td></tr>
<tr><td style="padding:16px 24px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:15px;">
        @foreach ($bl['dong'] as [$ten, $gia])
            <tr>
                <td style="padding:9px 0;border-bottom:1px solid #ebe6dd;color:#5b6070;vertical-align:top;">{{ $ten }}</td>
                <td align="right" style="padding:9px 0 9px 12px;border-bottom:1px solid #ebe6dd;font-weight:600;color:#1d253d;vertical-align:top;">{{ $gia }}</td>
            </tr>
        @endforeach
        <tr>
            <td style="padding:10px 0;border-top:1.5px solid #1d253d;font-weight:800;font-size:16px;color:#1d253d;">{{ $bl['tong_ten'] }}</td>
            <td align="right" style="padding:10px 0 10px 12px;border-top:1.5px solid #1d253d;font-weight:800;font-size:16px;color:#1d253d;">{{ $bl['tong'] }}</td>
        </tr>
    </table>
</td></tr>
<tr><td style="padding:20px 24px 0;">
    <a href="{{ $bl['url'] }}" style="display:block;padding:14px;border-radius:10px;background:#1d253d;color:#fbf8f3;text-align:center;font-weight:700;font-size:15px;text-decoration:none;">{{ $bl['nut'] }}</a>
</td></tr>
@endsection
