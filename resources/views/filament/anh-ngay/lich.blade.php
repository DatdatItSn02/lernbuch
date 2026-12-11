<x-filament-panels::page>
    @if (! $this->coAnh())
        <p>Chưa có ảnh nào đang bật.</p>
    @else
        <div class="fi-ta-ctn" style="overflow-x: auto;">
            <table class="fi-ta-table" style="width: 100%;" data-lich-anh>
                <thead>
                    <tr>
                        <th scope="col" style="text-align: start; padding: 0.5rem 0.75rem;">Ngày</th>
                        <th scope="col" style="text-align: start; padding: 0.5rem 0.75rem;">Ảnh</th>
                        <th scope="col" style="text-align: start; padding: 0.5rem 0.75rem;">Tiêu đề</th>
                        <th scope="col" style="text-align: start; padding: 0.5rem 0.75rem;"><span class="sr-only">Thao tác</span></th>
                    </tr>
                </thead>
                <tbody>
                    @foreach ($this->dong() as $d)
                        <tr wire:key="ngay-{{ $d['ngay'] }}" style="border-top: 1px solid rgb(0 0 0 / 0.08);">
                            <td style="padding: 0.5rem 0.75rem; white-space: nowrap;">{{ $d['nhan'] }}</td>
                            <td style="padding: 0.5rem 0.75rem;">
                                @if ($d['src'])
                                    <img src="{{ $d['src'] }}" alt="" style="height: 3rem; width: 4.5rem; object-fit: cover; border-radius: 0.375rem;">
                                @endif
                            </td>
                            <td style="padding: 0.5rem 0.75rem;">
                                {{ $d['anh']?->title_vi ?? '—' }}
                                @if ($d['ghim'])
                                    <x-filament::badge color="info" style="display: inline-flex; margin-inline-start: 0.5rem;">Ghim</x-filament::badge>
                                @endif
                            </td>
                            <td style="padding: 0.5rem 0.75rem; white-space: nowrap;">
                                {{ ($this->doiAnhAction)(['ngay' => $d['ngay']]) }}
                                @if ($d['ghim'])
                                    {{ ($this->boGhimAction)(['ngay' => $d['ngay']]) }}
                                @else
                                    {{ ($this->bocLaiAction)(['ngay' => $d['ngay']]) }}
                                @endif
                            </td>
                        </tr>
                    @endforeach
                </tbody>
            </table>
        </div>
    @endif
</x-filament-panels::page>
