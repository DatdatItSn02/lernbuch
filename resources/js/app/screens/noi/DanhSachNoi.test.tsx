// G5 tuần 7, mục tự kiểm 9: danh sách đề nói.
import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { giaNoiDung } from '../../../test/noiDungGia';
import { renderApp } from '../../../test/render';

const de = (id: number, title: string, doi = {}) => ({ id, title, level: 'A1', max_seconds: 30, attempts: 0, last: null, ...doi });
const ds = (data: unknown[]) => () => ({ json: { data } });

describe('Bài nói: danh sách', () => {
    it('dòng phụ ba dạng: chưa nói, một lượt, nhiều lượt; tên tiếng Đức dẫn tới đề', async () => {
        giaNoiDung({
            'GET /api/v1/noi': ds([
                de(1, 'Sich vorstellen'),
                de(2, 'Mein Wochenende', { level: 'A2', max_seconds: 20, attempts: 1, last: { overall: 60 } }),
                de(3, 'Ohne Stufe', { level: null, attempts: 2, last: { overall: 78 } }),
            ]),
        });
        renderApp('/noi');
        expect(await screen.findByRole('heading', { level: 1, name: 'Bài nói' })).toBeTruthy();
        const a = screen.getByRole('link', { name: 'Sich vorstellen' });
        expect(a.getAttribute('href')).toBe('/noi/1');
        expect(a.getAttribute('lang')).toBe('de');
        expect(screen.getByText('A1 · Tối đa 30 giây · Chưa nói')).toBeTruthy();
        expect(screen.getByText('A2 · Tối đa 20 giây · 1 lượt · gần nhất 60/100')).toBeTruthy();
        expect(screen.getByText('Tối đa 30 giây · 2 lượt · gần nhất 78/100')).toBeTruthy();
    });

    it('lọc theo cấp; chưa có đề thì có câu báo', async () => {
        giaNoiDung({ 'GET /api/v1/noi': ds([de(1, 'Eins'), de(2, 'Zwei', { level: 'A2' })]) });
        const { unmount } = renderApp('/noi');
        const vung = await screen.findByRole('region', { name: 'Bài nói' });
        fireEvent.change(within(vung).getByLabelText('Lọc theo cấp'), { target: { value: 'A2' } });
        expect(within(vung).getAllByRole('link').map((x) => x.textContent)).toEqual(['Zwei']);
        unmount();

        giaNoiDung({ 'GET /api/v1/noi': ds([]) });
        renderApp('/noi');
        expect(await screen.findByText('Chưa có đề nói nào.')).toBeTruthy();
    });
});
