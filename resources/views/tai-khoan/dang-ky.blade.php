@extends('layouts.tai-khoan')

@section('tieu-de', __('Tạo tài khoản'))

@section('noi-dung')
    <p class="mt-3 text-body text-ink-2">{{ __('Miễn phí. Tiến độ được lưu trong tài khoản nên bạn học tiếp được trên mọi thiết bị.') }}</p>
    @unless (\App\Support\TaiKhoan\TranDangKy::conCho())
        {{-- Trần số tài khoản trong beta (cổng beta): form vẫn hiện, gửi đi thì báo lại câu này --}}
        <p role="status" class="mt-4 rounded-md border border-line bg-tim-tint px-4 py-3 text-body">{{ __('auth.beta_du_cho') }}</p>
    @endunless
    <x-nut-google />
    <form method="POST" action="{{ route('register.store') }}" class="mt-4" novalidate>
        @csrf
        <x-o-nhap name="name" :label="__('Tên của bạn')" autocomplete="name" autofocus required maxlength="100" />
        <x-o-nhap name="email" type="email" :label="__('Email')" autocomplete="email" required maxlength="191"
            :ghichu="__('Chúng tôi sẽ gửi link xác minh tới email này.')" />
        <x-o-nhap name="password" type="password" :label="__('Mật khẩu')" autocomplete="new-password" required
            :ghichu="__('Ít nhất 8 ký tự, có cả chữ và số.')" />
        <x-o-nhap name="password_confirmation" type="password" :label="__('Nhập lại mật khẩu')" autocomplete="new-password" required />
        <label class="mt-5 flex min-h-11 cursor-pointer items-start gap-3 text-body">
            <input type="checkbox" name="dong_y" value="1" required class="mt-0.5 size-5 shrink-0 accent-tim" @checked(old('dong_y'))
                @error('dong_y') aria-invalid="true" aria-describedby="dong_y-loi" @enderror>
            <span>{!! __('Tôi đồng ý với :dieu_khoan và :rieng_tu.', [
                'dieu_khoan' => '<a href="'.e(route('dieu-khoan')).'" target="_blank" rel="noopener" class="font-semibold text-tim underline underline-offset-4 hover:text-tim-strong">'.e(__('Điều khoản')).'</a>',
                'rieng_tu' => '<a href="'.e(route('quyen-rieng-tu')).'" target="_blank" rel="noopener" class="font-semibold text-tim underline underline-offset-4 hover:text-tim-strong">'.e(__('Quyền riêng tư')).'</a>',
            ]) !!}</span>
        </label>
        @error('dong_y')
            <p id="dong_y-loi" class="mt-1.5 text-label text-danger">{{ $message }}</p>
        @enderror
        <x-nut-chinh>{{ __('Tạo tài khoản') }}</x-nut-chinh>
    </form>
    <p class="mt-6 text-body text-ink-2">
        {{ __('Đã có tài khoản?') }}
        <a href="{{ route('login') }}" class="font-semibold text-tim underline underline-offset-4 hover:text-tim-strong">{{ __('Đăng nhập') }}</a>
    </p>
@endsection
