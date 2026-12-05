// G5 tuần 8, mục tự kiểm 10: danh sách đề luyện; ô Đề luyện ở Bài tập.
import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { giaNoiDung } from '../../../test/noiDungGia';
import { renderApp } from '../../../test/render';

const de = (id: number, title: string, doi = {}) => ({
    id,
    title,
    level: 'A1',
    minutes: 20,
    parts: 4,
    skills: ['read', 'listen', 'write', 'speak'],
    attempts: 0,
    best: null,
    doing: false,
    ...doi,
});

describe('Đề luyện: danh sách', () => {
    it('dòng phụ bốn dạng; link tới đề; lọc cấp', async () => {
        giaNoiDung({
            'GET /api/v1/de-luyen': () => ({
                json: {
                    data: [
                        de(1, 'Übungstest A1'),
                        de(2, 'Übungstest A1 (2)', { doing: true }),
                        de(3, 'Übungstest A2', { level: 'A2', parts: 1, minutes: 1, attempts: 2, best: { percent: 82, passed: true } }),
                        de(4, 'Übungstest B1', { level: 'B1', attempts: 1, best: { percent: 40, passed: false } }),
                    ],
                },
            }),
        });
        renderApp('/de-luyen');
        expect(await screen.findByRole('heading', { level: 1, name: 'Đề luyện' })).toBeTruthy();
        const ds = screen.getByRole('region', { name: 'Đề luyện' });
        expect(within(ds).getByRole('link', { name: 'Übungstest A1' }).getAttribute('href')).toBe('/de-luyen/1');
        expect(screen.getByText('A1 · 20 phút · 4 phần · Chưa làm')).toBeTruthy();
        expect(screen.getByText('A1 · 20 phút · 4 phần · Đang làm')).toBeTruthy();
        expect(screen.getByText('A2 · 1 phút · 1 phần · 2 lượt · cao nhất 82% · Đạt')).toBeTruthy();
        expect(screen.getByText('B1 · 20 phút · 4 phần · 1 lượt · cao nhất 40% · Chưa đạt')).toBeTruthy();

        fireEvent.change(within(ds).getByLabelText('Lọc theo cấp'), { target: { value: 'A2' } });
        expect(within(ds).getAllByRole('link').map((a) => a.textContent)).toEqual(['Übungstest A2']);
    });

    it('chưa có đề nào: câu báo', async () => {
        giaNoiDung({ 'GET /api/v1/de-luyen': () => ({ json: { data: [] } }) });
        renderApp('/de-luyen');
        expect(await screen.findByText('Chưa có đề luyện nào.')).toBeTruthy();
    });

    it('trang Bài tập có ô Đề luyện', async () => {
        giaNoiDung();
        renderApp('/bai-tap');
        const o = await screen.findByRole('link', { name: /Đề luyện/ });
        expect(o.getAttribute('href')).toBe('/de-luyen');
    });
});
