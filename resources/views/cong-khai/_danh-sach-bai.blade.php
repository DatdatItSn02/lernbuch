{{-- Danh sách bài ngữ pháp: ý chính là tên, các ý còn lại một dòng mờ bên dưới. Biến: $bai (MucLucNguPhap). --}}
<ul class="lb-ck-ds">
    @foreach ($bai as $b)
        <li><a href="{{ $b['url'] }}"><b @if ($b['duc']) lang="de" @endif>{{ $b['chinh'] }}</b>@if ($b['phu'] !== '')<span>{{ $b['phu'] }}</span>@endif</a></li>
    @endforeach
</ul>
