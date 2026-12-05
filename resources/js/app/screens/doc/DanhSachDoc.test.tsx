// G5 tuần 5, mục tự kiểm 9: danh sách bài đọc.
import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { giaNoiDung } from '../../../test/noiDungGia';
import { renderApp } from '../../../test/render';

const bai = (id: number, title: string, doi = {}) => ({ id, title, kind: 'story', level: 'A1', words: 68, questions: 3, read: false, quiz: null, ...doi });
const ds = (data: unknown[]) => () => ({ json: { data } });

describe('Bài đọc: danh sách', () => {
    it('dòng phụ có cấp, kiểu, số từ; thêm "Đã đọc" và điểm khi có; tên là tiếng Đức và dẫn tới bài', async () => {
        giaNoiDung({
            'GET /api/v1/doc': ds([
                bai(1, 'Im Supermarkt', { read: true, quiz: { correct: 2, total: 3 } }),
                bai(2, 'Neue Fahrradwege', { kind: 'news', level: 'A2', words: 1 }),
                bai(3, 'Ohne Stufe', { level: null, words: 120 }),
            ]),
        });
        renderApp('/doc');
        expect(await screen.findByRole('heading', { level: 1, name: 'Bài đọc' })).toBeTruthy();
        const link = screen.getByRole('link', { name: 'Im Supermarkt' });
        expect(link.getAttribute('href')).toBe('/doc/1');
        expect(link.getAttribute('lang')).toBe('de');
        expect(screen.getByText('A1 · Truyện · 68 từ · Đã đọc · Câu hỏi: 2/3')).toBeTruthy();
        expect(screen.getByText('A2 · Tin · 1 từ')).toBeTruthy();
        expect(screen.getByText('Truyện · 120 từ')).toBeTruthy();
        expect(screen.getAllByRole('link', { name: 'Bài tập' }).every((a) => a.getAttribute('href') === '/bai-tap')).toBe(true);
    });

    it('lọc theo cấp và theo kiểu; lọc không ra bài nào thì có câu báo riêng', async () => {
        giaNoiDung({ 'GET /api/v1/doc': ds([bai(1, 'Im Supermarkt'), bai(2, 'Neue Fahrradwege', { kind: 'news', level: 'A2' })]) });
        renderApp('/doc');
        const vung = await screen.findByRole('region', { name: 'Bài đọc' });
        const ten = () => within(vung).queryAllByRole('link').map((a) => a.textContent);
        fireEvent.change(within(vung).getByLabelText('Lọc theo kiểu'), { target: { value: 'news' } });
        expect(ten()).toEqual(['Neue Fahrradwege']);
        fireEvent.change(within(vung).getByLabelText('Lọc theo cấp'), { target: { value: 'A1' } });
        expect(ten()).toEqual([]);
        expect(within(vung).getByText('Không có bài nào khớp bộ lọc.')).toBeTruthy();
        fireEvent.change(within(vung).getByLabelText('Lọc theo kiểu'), { target: { value: '' } });
        expect(ten()).toEqual(['Im Supermarkt']);
    });

    it('chỉ một cấp thì không có ô lọc cấp; thư viện trống thì có câu báo', async () => {
        giaNoiDung({ 'GET /api/v1/doc': ds([bai(1, 'Im Supermarkt'), bai(2, 'Zweiter Text')]) });
        const { unmount } = renderApp('/doc');
        await screen.findByRole('link', { name: 'Im Supermarkt' });
        expect(screen.queryByLabelText('Lọc theo cấp')).toBeNull();
        unmount();

        giaNoiDung({ 'GET /api/v1/doc': ds([]) });
        renderApp('/doc');
        expect(await screen.findByText('Chưa có bài đọc nào.')).toBeTruthy();
        expect(screen.queryByLabelText('Lọc theo kiểu')).toBeNull();
    });

    it('tải lỗi: có nút Thử lại', async () => {
        giaNoiDung({ 'GET /api/v1/doc': () => ({ status: 503 }) });
        renderApp('/doc');
        expect(await screen.findByRole('button', { name: /Thử lại/ })).toBeTruthy();
    });

    it('Bài tập có ô Bài đọc dẫn tới /doc', async () => {
        giaNoiDung({ 'GET /api/v1/doc': ds([]) });
        renderApp('/bai-tap');
        const o = await screen.findByRole('link', { name: /Bài đọc/ });
        expect(o.getAttribute('href')).toBe('/doc');
    });
});
