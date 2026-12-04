<x-filament-panels::page>
    <div style="display: grid; gap: .75rem; max-width: 42rem">
        <p data-trang-thai="{{ $bat ? 'bat' : 'tat' }}">
            @if ($bat)
                Đăng nhập đang <strong>bật</strong>: người học phải đăng ký, đăng nhập mới vào được app.
            @else
                Đăng nhập đang <strong>tắt</strong>: ai cũng vào xem thử được bằng tài khoản khách dùng chung, không cần tài khoản.
            @endif
        </p>
        @if ($nguon === 'env')
            <p>Đang theo cấu hình ban đầu của máy chủ; sau lần đổi đầu tiên sẽ theo lựa chọn ở đây.</p>
        @endif
        <p data-tran="{{ $tran }}">
            @if ($tran === 0)
                Trần số tài khoản: không giới hạn ({{ $soNguoiHoc }} tài khoản người học).
            @else
                Đã có {{ $soNguoiHoc }}/{{ $tran }} tài khoản người học (không tính nhân viên, khách xem thử, tài khoản thử).
            @endif
        </p>
        <p>Đổi ở đây có hiệu lực ngay, không cần deploy. Trang quản trị không phụ thuộc vào lựa chọn này.</p>
        @if ($sua !== null)
            <p style="font-size: .875rem; opacity: .8">Đổi lần cuối: {{ $sua['ten'] }}, {{ \Illuminate\Support\Carbon::createFromTimestamp($sua['luc'], 'Asia/Ho_Chi_Minh')->format('d/m/Y H:i') }} (giờ Việt Nam).</p>
        @endif
    </div>
</x-filament-panels::page>
