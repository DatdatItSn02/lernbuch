{{-- Trang lỗi của web (giao diện L, đợt 7), dùng khung trang tài khoản nên theo cả hai giao diện và hai tiếng.
     Laravel tìm errors::<mã> trước và có sẵn trang cho 401, 402, 403, 404, 419, 429, 500, 503, nên mỗi mã đó có một file gọi
     file này; mã khác vào 4xx, 5xx. Khung hỏng (vd mất database) thì Laravel tự rơi về trang lỗi mặc định của nó. --}}
@php
    // Đường dẫn không khớp route nào thì nhóm web không chạy, DatNgonNgu chưa đặt tiếng: đặt ở đây (cùng một hàm, gọi lại không sao)
    app()->setLocale(\App\Support\NgonNgu::cuaRequest(request()));
    $ma = isset($exception) && method_exists($exception, 'getStatusCode') ? $exception->getStatusCode() : 500;
    [$tieuDe, $loiGiai] = match (true) {
        $ma === 404 => [__('Không tìm thấy trang'), __('Đường dẫn này không có hoặc đã được đổi.')],
        $ma === 401, $ma === 403 => [__('Bạn không có quyền mở trang này'), __('Hãy đăng nhập bằng tài khoản có quyền, hoặc quay về trang chủ.')],
        $ma === 419 => [__('Trang đã hết hạn'), __('Trang mở quá lâu nên không gửi được. Hãy quay lại, tải lại trang rồi thử lần nữa.')],
        $ma === 429 => [__('Quá nhiều lần thử'), __('Hãy chờ một lát rồi thử lại.')],
        $ma === 503 => [__('Lernbuch đang bảo trì'), __('Lernbuch đang được cập nhật. Hãy quay lại sau ít phút.')],
        $ma >= 500 => [__('Có lỗi ở phía Lernbuch'), __('Lỗi này không phải do bạn. Hãy thử lại sau ít phút.')],
        default => [__('Không mở được trang'), __('Yêu cầu này không hợp lệ.')],
    };
    // Hết hạn, quá nhiều lần: việc cần làm là quay lại trang đang dở, không phải về trang chủ
    $quayLai = in_array($ma, [419, 429], true);
    $nutChinh = 'mt-8 inline-flex min-h-14 w-full items-center justify-center rounded-md bg-tim px-5 text-title font-bold text-on-tim transition-colors duration-200 hover:bg-tim-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
@endphp
@extends('layouts.tai-khoan')

@section('tieu-de', $tieuDe)
{{-- Trang lỗi có thể không có phiên đăng nhập (không có mã CSRF): ẩn form đổi tiếng của khung --}}
@section('an-doi-ngon-ngu', '1')

@section('noi-dung')
    <p class="mt-3 text-body text-ink-2">{{ $loiGiai }}</p>
    <p class="mt-2 text-label text-ink-2" data-ma-loi="{{ $ma }}">{{ __('Mã lỗi: :ma', ['ma' => $ma]) }}</p>
    @if ($quayLai)
        <a href="{{ url()->previous() }}" class="{{ $nutChinh }}">{{ __('Quay lại trang trước') }}</a>
        <p class="mt-4 text-center text-body">
            <a href="{{ route('home') }}" class="inline-flex min-h-11 items-center text-ink-2 underline underline-offset-4 hover:text-tim focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">{{ __('Về trang chủ') }}</a>
        </p>
    @else
        <a href="{{ route('home') }}" class="{{ $nutChinh }}">{{ __('Về trang chủ') }}</a>
    @endif
@endsection
