@extends('layouts.tai-khoan')

@section('tieu-de', __('thu.nhac_hoc.trang_nut'))

@section('noi-dung')
    @if ($xong)
        <p role="status" class="mt-4 rounded-md border border-line bg-tim-tint px-4 py-3 text-body">{{ __('thu.nhac_hoc.trang_xong') }}</p>
    @else
        <p class="mt-3 text-body">{{ __('thu.nhac_hoc.trang_hoi', ['email' => $email]) }}</p>
        <form method="POST" action="{{ $dich }}">
            <x-nut-chinh>{{ __('thu.nhac_hoc.trang_nut') }}</x-nut-chinh>
        </form>
    @endif
@endsection
