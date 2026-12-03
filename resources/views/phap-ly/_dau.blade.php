{{-- Phần đầu chung của hai trang pháp lý: phiên bản, dòng "bản nháp" khi config('phap_ly.nhap') bật. --}}
<p class="mt-2 text-label text-ink-2">{{ $nhanPhienBan }} {{ $phienBan }}</p>
@if ($nhap)
    <p class="mt-4 rounded-md border border-line bg-tim-tint px-4 py-3 text-body">{{ $nhanNhap }}</p>
@endif
