// G5 tuần 5, mục tự kiểm 9: danh sách bài đọc.
import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { giaNoiDung } from '../../../test/noiDungGia';
import { renderApp } from '../../../test/render';

const bai = (id: number, title: string, doi = {}) => ({ id, title, kind: 'story', level: 'A1', words: 68, questions: 3, read: false, quiz: null, ...doi });
const ds = (data: unknown[]) => () => ({ json: { data } });

describe('Bài đọc: danh sách', () => {
    it('đợt 11: banner về Luyện tập, không mô tả; dòng chỉ có tên (lang="de") và kết quả; cấp, kiểu, số từ thành title', async () => {
        giaNoiDung({
            'GET /api/v1/doc': ds([
                bai(1, 'Im Supermarkt', { read: true, quiz: { correct: 2, total: 3 } }),
                bai(2, 'Neue Fahrradwege', { kind: 'news', level: 'A2', words: 1 }),
                bai(3, 'Ohne Stufe', { level: null, words: 120, read: true }),
            ]),
        });
        renderApp('/doc');
        expect(await screen.findByRole('heading', { level: 1, name: 'Bài đọc' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Về Kỹ năng' }).getAttribute('href')).toBe('/bai-tap');
        expect(screen.queryByText('Truyện ngắn và tin ngắn có câu hỏi', { exact: false })).toBeNull();
        const link = screen.getByRole('link', { name: /^Im Supermarkt/ });
        expect(link.getAttribute('href')).toBe('/doc/1');
        expect(link.getAttribute('title')).toBe('A1 · Truyện · 68 từ');
        expect(within(link).getByText('Im Supermarkt').getAttribute('lang')).toBe('de');
        expect(link.querySelector('[data-ket-qua]')?.textContent).toBe('Câu hỏi: 2/3');
        expect(screen.getByRole('link', { name: /^Neue Fahrradwege/ }).getAttribute('title')).toBe('A2 · Tin · 1 từ');
        // Đã đọc mà chưa có điểm: dấu tích có tên
        const tich = screen.getByRole('link', { name: /^Ohne Stufe/ });
        expect(tich.getAttribute('title')).toBe('Truyện · 120 từ');
        expect(tich.querySelector('[data-ket-qua="dat"] svg')).toBeTruthy();
        expect(tich.querySelector('[data-ket-qua="dat"]')?.textContent).toBe('Đã đọc');
    });

    it('lọc theo cấp (tab) và theo kiểu (ô); lọc không ra bài nào thì có câu báo riêng', async () => {
        giaNoiDung({ 'GET /api/v1/doc': ds([bai(1, 'Im Supermarkt'), bai(2, 'Neue Fahrradwege', { kind: 'news', level: 'A2' })]) });
        renderApp('/doc');
        const vung = await screen.findByRole('region', { name: 'Bài đọc' });
        const ten = () => within(vung).queryAllByRole('link').map((a) => a.querySelector('[lang="de"]')?.textContent);
        const cap = within(vung).getByRole('group', { name: 'Lọc theo cấp' });
        expect(cap.className).toContain('border-b');
        fireEvent.click(within(vung).getByRole('button', { name: 'Tin' }));
        expect(ten()).toEqual(['Neue Fahrradwege']);
        fireEvent.click(within(cap).getByRole('button', { name: 'A1' }));
        expect(ten()).toEqual([]);
        expect(within(vung).getByText('Không có bài nào khớp bộ lọc.')).toBeTruthy();
        fireEvent.click(within(vung).getByRole('button', { name: 'Mọi kiểu' }));
        expect(ten()).toEqual(['Im Supermarkt']);
    });

    it('chỉ một cấp thì không có lọc cấp; thư viện trống thì có câu báo', async () => {
        giaNoiDung({ 'GET /api/v1/doc': ds([bai(1, 'Im Supermarkt'), bai(2, 'Zweiter Text')]) });
        const { unmount } = renderApp('/doc');
        await screen.findByRole('link', { name: /^Im Supermarkt/ });
        expect(screen.queryByRole('group', { name: 'Lọc theo cấp' })).toBeNull();
        unmount();

        giaNoiDung({ 'GET /api/v1/doc': ds([]) });
        renderApp('/doc');
        expect(await screen.findByText('Chưa có bài đọc nào.')).toBeTruthy();
        expect(screen.queryByRole('group', { name: 'Lọc theo kiểu' })).toBeNull();
    });

    it('tải lỗi: có nút Thử lại', async () => {
        giaNoiDung({ 'GET /api/v1/doc': () => ({ status: 503 }) });
        renderApp('/doc');
        expect(await screen.findByRole('button', { name: /Thử lại/ })).toBeTruthy();
    });

    it('Bài tập có ô Bài đọc dẫn tới /doc', async () => {
        giaNoiDung({ 'GET /api/v1/doc': ds([]) });
        renderApp('/bai-tap');
        const o = await screen.findByRole('link', { name: 'Lesen Đọc' });
        expect(o.getAttribute('href')).toBe('/doc');
    });
});
