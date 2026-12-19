// G5 tuần 6, mục tự kiểm 9: danh sách đề viết.
import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { dongPhuDe } from './DanhSachViet';
import { giaNoiDung } from '../../../test/noiDungGia';
import { renderApp } from '../../../test/render';

const de = (id: number, title: string, doi = {}) => ({ id, title, level: 'A1', min_words: 30, attempts: 0, last: null, ...doi });
const ds = (data: unknown[]) => () => ({ json: { data } });

describe('Bài viết: danh sách', () => {
    it('dòng phụ ba dạng: chưa nộp, một lần, nhiều lần; tên tiếng Đức dẫn tới đề', async () => {
        giaNoiDung({
            'GET /api/v1/viet': ds([
                de(1, 'E-Mail: Einladung'),
                de(2, 'Meine Wohnung', { level: 'A2', min_words: 1, attempts: 1, last: { score: 12, max: 20 } }),
                de(3, 'Ohne Stufe', { level: null, attempts: 2, last: { score: 16, max: 20 } }),
            ]),
        });
        renderApp('/viet');
        expect(await screen.findByRole('heading', { level: 1, name: 'Bài viết' })).toBeTruthy();
        // Đợt 11: dòng chỉ có tên và kết quả; cấp, số từ thành title
        const a = screen.getByRole('link', { name: /^E-Mail: Einladung/ });
        expect(a.getAttribute('href')).toBe('/viet/1');
        expect(within(a).getByText('E-Mail: Einladung').getAttribute('lang')).toBe('de');
        expect(a.getAttribute('title')).toBe('A1 · Khoảng 30 từ');
        expect(a.querySelector('[data-ket-qua]')).toBeNull();
        const b = screen.getByRole('link', { name: /^Meine Wohnung/ });
        expect(b.getAttribute('title')).toBe('A2 · Khoảng 1 từ');
        expect(b.querySelector('[data-ket-qua]')?.textContent).toBe('12/20');
        expect(screen.getByRole('link', { name: /^Ohne Stufe/ }).getAttribute('title')).toBe('Khoảng 30 từ');
    });

    it('lọc theo cấp; không khớp thì có câu báo; một cấp thì không có ô lọc', async () => {
        giaNoiDung({ 'GET /api/v1/viet': ds([de(1, 'Eins'), de(2, 'Zwei', { level: 'A2' })]) });
        const { unmount } = renderApp('/viet');
        const vung = await screen.findByRole('region', { name: 'Bài viết' });
        fireEvent.click(within(within(vung).getByRole('group', { name: 'Lọc theo cấp' })).getByRole('button', { name: 'A2' }));
        expect([...vung.querySelectorAll('a [lang="de"]')].map((x) => x.textContent)).toEqual(['Zwei']);
        unmount();

        giaNoiDung({ 'GET /api/v1/viet': ds([de(1, 'Eins')]) });
        renderApp('/viet');
        await screen.findByRole('link', { name: /^Eins/ });
        expect(screen.queryByRole('group', { name: 'Lọc theo cấp' })).toBeNull();
    });

    it('chưa có đề thì có câu báo', async () => {
        giaNoiDung({ 'GET /api/v1/viet': ds([]) });
        renderApp('/viet');
        expect(await screen.findByText('Chưa có đề viết nào.')).toBeTruthy();
    });
});

describe('dòng phụ của đề (Đức–Anh đợt 5)', () => {
    it('khoảng số từ, tên kiểu đề biểu mẫu và viết lại câu', () => {
        const goc = { level: 'B1', min_words: 60, attempts: 0, last: null };
        expect(dongPhuDe({ ...goc, max_words: 80, kind: 'free' })).toBe('B1 · 60–80 từ · Chưa nộp');
        expect(dongPhuDe({ ...goc, kind: 'form' })).toBe('B1 · Điền biểu mẫu · Chưa nộp');
        expect(dongPhuDe({ ...goc, kind: 'rewrite', attempts: 1, last: { score: 1.5, max: 4 } })).toMatch(/^B1 · Viết lại câu · .*1,5\/4/);
    });
});
