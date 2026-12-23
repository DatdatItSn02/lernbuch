// Đợt 27e: nút quay lại ở đầu màn.
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Link, MemoryRouter, useLocation } from 'react-router';
import { kemVe } from '../lib/duongVe';
import { NutVe } from './NutVe';

const BAI = '/khoa-hoc/K05/S02/hoc?b=4&t=2';

function Noi() {
    const { pathname, search, key } = useLocation();
    return (
        <output data-testid="noi" data-khoa={key}>
            {pathname + search}
        </output>
    );
}
const mo = (duong: string | { pathname: string; search?: string; state?: unknown }, nut = <NutVe macDinh="/ngu-phap" nhan="Về danh sách ngữ pháp" />) =>
    render(
        <MemoryRouter initialEntries={[BAI, duong]} initialIndex={1}>
            {nut}
            <Link to="/sau" state={{ tu: BAI }}>
                Mở thẳng
            </Link>
            <Noi />
        </MemoryRouter>,
    );
const nut = () => screen.getAllByRole('link')[0];

describe('NutVe', () => {
    it('không biết từ đâu tới: nơi mặc định, chữ mặc định', () => {
        mo('/ngu-phap/a');
        expect(nut().getAttribute('href')).toBe('/ngu-phap');
        expect(nut().textContent).toBe('Về danh sách ngữ pháp');
    });

    it('từ một bài của lộ trình: Về bài đang học, đúng bước và trang; đường ngoài app thì bỏ', () => {
        const { unmount } = mo(kemVe('/ngu-phap/a', BAI));
        expect(nut().textContent).toBe('Về bài đang học');
        expect(nut().getAttribute('href')).toBe(BAI);
        unmount();
        mo('/ngu-phap/a?ve=%2F%2Fevil.example');
        expect(nut().getAttribute('href')).toBe('/ngu-phap');
    });

    it('từ màn khác trong app (chỉ có trong lịch sử): Quay lại; đúng màn mặc định đang lọc thì giữ chữ mặc định', () => {
        const { unmount } = mo({ pathname: '/ngu-phap/a', state: { tu: '/so-tay?tab=sai' } });
        expect(nut().textContent).toBe('Quay lại');
        expect(nut().getAttribute('href')).toBe('/so-tay?tab=sai');
        unmount();
        mo({ pathname: '/ngu-phap/a', state: { tu: '/ngu-phap?cap=2' } });
        expect(nut().textContent).toBe('Về danh sách ngữ pháp');
        expect(nut().getAttribute('href')).toBe('/ngu-phap?cap=2');
    });

    it('màn vừa rời đứng ngay trước trong lịch sử thì lùi một bước (không thêm mục mới); giữ phím mở tab mới thì để trình duyệt lo', async () => {
        mo('/ngu-phap/a');
        const khoaDau = screen.getByTestId('noi').dataset.khoa;
        fireEvent.click(screen.getByRole('link', { name: 'Mở thẳng' }));
        expect(screen.getByTestId('noi').textContent).toBe('/sau');
        expect(fireEvent.click(nut(), { ctrlKey: true })).toBe(true);
        fireEvent.click(nut());
        // Lùi: về đúng mục lịch sử cũ (khoá cũ), không phải mở thêm một mục /khoa-hoc
        await waitFor(() => expect(screen.getByTestId('noi').dataset.khoa).toBe(khoaDau));
    });

    it('sang từ màn cùng loại (qua) thì mở đường về, không lùi', async () => {
        mo({ pathname: '/tu/9', state: { tu: BAI, qua: true } });
        fireEvent.click(nut());
        await waitFor(() => expect(screen.getByTestId('noi').textContent).toBe(BAI));
        expect(nut().textContent).toBe('Về danh sách ngữ pháp');
    });

    it('trên ảnh: mặc định chỉ có hình (tên đọc), về bài đang học thì có chữ', () => {
        const canh = <NutVe tren="canh" macDinh="/nghe" nhan="Về danh sách bài nghe" />;
        const { unmount } = mo('/nghe/5', canh);
        expect(nut().textContent).toBe('');
        expect(nut().getAttribute('aria-label')).toBe('Về danh sách bài nghe');
        unmount();
        mo(kemVe('/nghe/5', BAI), canh);
        expect(nut().textContent).toBe('Về bài đang học');
        expect(nut().hasAttribute('aria-label')).toBe(false);
    });
});
