@extends('layouts.tai-khoan')

@section('tieu-de', __('thu.xoa_tai_khoan.trang_tieu_de'))

@section('noi-dung')
    @if ($trangThai === 'hoi')
        <p class="mt-3 text-body">{{ __('thu.xoa_tai_khoan.trang_hoi', ['email' => $email]) }}</p>
        <form method="POST" action="{{ $dich }}">
            <x-nut-chinh>{{ __('thu.xoa_tai_khoan.nut') }}</x-nut-chinh>
        </form>
    @else
        <p role="status" class="mt-4 rounded-md border border-line bg-tim-tint px-4 py-3 text-body">{{ __($trangThai === 'xong' ? 'thu.xoa_tai_khoan.trang_xong' : 'thu.xoa_tai_khoan.trang_khong_con') }}</p>
        <p class="mt-6 text-body">
            <a href="{{ route('login') }}" class="font-semibold text-tim underline underline-offset-4 hover:text-tim-strong">{{ __('thu.xoa_tai_khoan.trang_dang_nhap') }}</a>
        </p>
    @endif
@endsection
