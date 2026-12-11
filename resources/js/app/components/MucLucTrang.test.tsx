import 'fake-indexeddb/auto';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { giaApi, toiMau } from '../../test/fakeApi';
import { renderAppCoTaiKhoan } from '../../test/render';
import { MucLucTrang } from './MucLucTrang';

// Giao diện L, đợt 5a (docs/viec-giao-dien-l-dot-5a.md B.3): mục lục nhảy tới từng mục của trang dài.
function Trang({ so }: { so: number }) {
    const goc = useRef<HTMLDivElement>(null);
    return (
        <div ref={goc}>
            <MucLucTrang goc={goc} nhan="Đến mục" />
            {Array.from({ length: so }, (_, i) => (
                <h2 key={i} id={`muc-${i}`}>
                    Mục {i}
                </h2>
            ))}
            <h2>Không id</h2>
        </div>
    );
}

afterEach(() => {
    delete document.documentElement.dataset.skin;
});

describe('MucLucTrang', () => {
    it('gom h2 có id: đủ link, đúng href; bấm thì tiêu điểm vào mục', () => {
        render(<Trang so={4} />);
        const nav = screen.getByRole('navigation', { name: 'Đến mục' });
        const link = within(nav).getAllByRole('link');
        expect(link.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([0, 1, 2, 3].map((i) => [`Mục ${i}`, `#muc-${i}`]));
        fireEvent.click(link[2]);
        expect(document.activeElement).toBe(document.getElementById('muc-2'));
    });

    it('mục thêm vào sau khi vẽ thì có thêm link', async () => {
        const { container } = render(<Trang so={3} />);
        const h = document.createElement('h2');
        h.id = 'muc-moi';
        h.textContent = 'Mục mới';
        container.firstElementChild!.appendChild(h);
        await waitFor(() => expect(within(screen.getByRole('navigation', { name: 'Đến mục' })).getByRole('link', { name: 'Mục mới' })).toBeTruthy());
    });

    it('ít hơn 3 mục: không vẽ gì', () => {
        render(<Trang so={2} />);
        expect(screen.queryByRole('navigation')).toBeNull();
    });
});

describe('Cài đặt có mục lục', () => {
    const mo = () => {
        giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiMau() } }),
            'PUT /api/v1/toi/cai-dat': (b) => ({ json: { data: { ...toiMau().settings, ...(b as object) } } }),
            'GET /api/v1/nhac-hoc': () => ({ json: { data: { time: null, email: false, devices: 0, push_key: 'BAk', timezone: 'Asia/Ho_Chi_Minh' } } }),
        });
        renderAppCoTaiKhoan('/cai-dat');
    };

    it('giao diện L: có Đến mục chứa link Lịch học', async () => {
        document.documentElement.dataset.skin = 'l';
        mo();
        const nav = await screen.findByRole('navigation', { name: 'Đến mục' });
        await waitFor(() => expect(within(nav).getByRole('link', { name: 'Lịch học' })).toBeTruthy());
    });

    it('giao diện cũ: không có', async () => {
        mo();
        await screen.findByRole('heading', { level: 2, name: 'Lịch học' });
        expect(screen.queryByRole('navigation', { name: 'Đến mục' })).toBeNull();
    });
});
