@php
    use App\Filament\Resources\NhatKyAis\NhatKyAiResource;
    $o = 'padding: 0 .75rem; height: 2.25rem; text-align: left; border-bottom: 1px solid rgb(127 127 127 / .25);';
    // Tiêu đề cột: không đệm trên, cao hơn ô dữ liệu, chữ nằm đáy
    $dau = 'padding: 0 .75rem .5rem; height: 2.75rem; vertical-align: bottom; text-align: left; border-bottom: 1px solid rgb(127 127 127 / .25);';
@endphp
<x-filament-panels::page>
    <p>Kết quả của Tra từ AI mà người học hay tra, gộp theo từ gốc. Từ chưa có thẻ thì tạo thẻ nháp, sửa lại, gắn chủ đề nhỏ rồi mới xuất bản: AI không tự đưa gì vào kho thẻ.</p>

    @if ($ds === [])
        <p>Chưa có lượt Tra từ AI nào.</p>
    @else
        <div tabindex="0" role="region" aria-label="Bảng từ hay được tra" style="overflow-x: auto">
            <table style="width: 100%; border-collapse: collapse; font-size: .875rem">
                <caption style="text-align: left; padding-bottom: .5rem">Xếp theo số lần tra, nhiều trước. Giờ Việt Nam.</caption>
                <thead>
                    <tr>
                        <th scope="col" style="{{ $dau }}">Từ</th>
                        <th scope="col" style="{{ $dau }}">Loại từ</th>
                        <th scope="col" style="{{ $dau }}">Nghĩa đầu</th>
                        <th scope="col" style="{{ $dau }} text-align: right">Số lần tra</th>
                        <th scope="col" style="{{ $dau }}">Lần gần nhất</th>
                        <th scope="col" style="{{ $dau }}">Thẻ</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach ($ds as $d)
                        <tr>
                            <th scope="row" lang="de" style="{{ $o }} font-weight: 600">{{ $d['tu'] }}</th>
                            <td style="{{ $o }}">{{ $d['pos'] !== '' ? $d['pos'] : 'Không' }}</td>
                            <td style="{{ $o }}">{{ $d['nghia'] !== '' ? $d['nghia'] : 'Không' }}</td>
                            <td style="{{ $o }} text-align: right; font-variant-numeric: tabular-nums">{{ $d['so_lan'] }}</td>
                            <td style="{{ $o }} white-space: nowrap">{{ NhatKyAiResource::luc($d['gan_nhat']) }}</td>
                            <td style="{{ $o }}">
                                @if ($d['co_the'])
                                    Đã có thẻ
                                @else
                                    <x-filament::button size="sm" wire:click="taoThe('{{ $d['hash'] }}')" wire:loading.attr="disabled">
                                        Tạo thẻ nháp<span class="sr-only">: {{ $d['tu'] }}</span>
                                    </x-filament::button>
                                @endif
                            </td>
                        </tr>
                    @endforeach
                </tbody>
            </table>
        </div>
    @endif
</x-filament-panels::page>
