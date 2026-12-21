{{-- Giao diện L, đợt 17c: khung thư HTML dùng chung (biên lai, ba thư về gói). Bảng một cột rộng tối đa 560px, chữ hệ thống,
     không phông tải về, không ảnh nền; mọi kiểu viết thẳng trong thẻ vì nhiều app đọc thư bỏ thẻ <style>.
     Mục: xem-truoc (dòng xem trước, ẩn), than (thân thư); biến $chan (câu chân, mỗi phần tử một đoạn). --}}
@php
    $mau = ['muc' => '#1d253d', 'phu' => '#5b6070', 'ke' => '#ebe6dd', 'nen' => '#f3efe9', 'giay' => '#fffdfb', 'ngai' => '#fbf8f3', 'mo' => '#fdebd3'];
    $chu = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
@endphp
<!DOCTYPE html>
<html lang="{{ app()->getLocale() }}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>{{ $subject ?? 'Lernbuch' }}</title>
</head>
<body style="margin:0;padding:0;background:{{ $mau['nen'] }};font-family:{{ $chu }};color:{{ $mau['muc'] }};">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">@yield('xem-truoc')</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:{{ $mau['nen'] }};">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:{{ $mau['giay'] }};border:1px solid #e3ddd3;border-radius:12px;">
<tr><td style="padding:22px 24px 0;">
    <table role="presentation" cellpadding="0" cellspacing="0"><tr>
        <td style="padding-right:8px;vertical-align:middle;"><img src="{{ asset('icons/icon-192.png') }}" width="28" height="28" alt="Lernbuch" style="display:block;border-radius:6px;border:0;"></td>
        <td style="vertical-align:middle;font-size:17px;font-weight:800;color:{{ $mau['muc'] }};">Lernbuch</td>
    </tr></table>
</td></tr>
@yield('than')
<tr><td style="padding:20px 24px 24px;font-size:13px;line-height:1.55;color:{{ $mau['phu'] }};">
    @foreach ($chan ?? [] as $doan)
        <p style="margin:0 0 8px;">{{ $doan }}</p>
    @endforeach
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
