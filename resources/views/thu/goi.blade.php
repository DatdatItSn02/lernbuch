{{-- Giao diện L, đợt 17c: khung chung của ba thư về gói (sắp hết hạn, đã hết hạn, sắp mở bán): logo, một h1, một ô sự việc,
     một nút, chân. Biến: $tg (tua, xem_truoc, o (danh sách câu), nut, url, chan). --}}
@extends('thu.khung', ['chan' => $tg['chan']])

@section('xem-truoc'){{ $tg['xem_truoc'] }}@endsection

@section('than')
<tr><td style="padding:18px 24px 0;">
    <h1 style="margin:0;font-size:22px;line-height:1.3;font-weight:700;color:#1d253d;">{{ $tg['tua'] }}</h1>
    <div style="margin:14px 0 0;padding:12px 14px;border-radius:8px;background:#fdebd3;font-size:15px;line-height:1.5;color:#1d253d;">
        @foreach ($tg['o'] as $cau)
            <p style="margin:0 0 6px;">{{ $cau }}</p>
        @endforeach
    </div>
</td></tr>
<tr><td style="padding:20px 24px 0;">
    <a href="{{ $tg['url'] }}" style="display:block;padding:14px;border-radius:10px;background:#1d253d;color:#fbf8f3;text-align:center;font-weight:700;font-size:15px;text-decoration:none;">{{ $tg['nut'] }}</a>
</td></tr>
@endsection
