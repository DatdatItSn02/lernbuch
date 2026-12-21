{!! $bl['tua'] !!}: {!! $bl['tong'] !!}

{!! $bl['mo_dam'] !!} {!! $bl['mo'] !!}

@foreach ($bl['dong'] as [$ten, $gia])
{!! $ten !!}: {!! $gia !!}
@endforeach
{!! $bl['tong_ten'] !!}: {!! $bl['tong'] !!}

{!! $bl['nut'] !!}: {!! $bl['url'] !!}

@foreach ($bl['chan'] as $doan)
{!! $doan !!}
@endforeach
