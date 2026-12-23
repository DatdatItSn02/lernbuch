// Đợt 21 đề thi thử: dải đầu màn của một phần: phần i/n, đồng hồ, phần tiếp, phần cuối, hết giờ, đề đã nộp, không tải được lượt.
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { giaApi } from '../../test/fakeApi';
import { DaiDeLuyen } from './DaiDeLuyen';

const BAY = 1_800_000_000;
const luot = (done: boolean[], doi = {}) => ({
    id: 40,
    status: 'doing',
    deadline_at: BAY + 600,
    parts: done.map((d, i) => ({ id: i + 1, skill: 'read', title: `Lesen, Teil ${i + 1}`, points: 5, content_id: 50 + i, done: d, score: d ? 4 : null, detail: null })),
    ...doi,
});
const cho = (ghi: boolean | null, phan = 2) => (
    <MemoryRouter>
        <DaiDeLuyen d={{ de: 3, luot: 40, phan }} ghi={ghi} />
    </MemoryRouter>
);

describe('DaiDeLuyen', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
        vi.setSystemTime(BAY * 1000);
    });
    afterEach(() => vi.useRealTimers());

    it('không làm đề thì không có gì', () => {
        const { container } = render(<DaiDeLuyen d={null} ghi={null} />);
        expect(container.innerHTML).toBe('');
    });

    it('đang làm: Phần 2/3, đồng hồ, chưa có nút tiếp; ghi xong thì tải lại lượt và có phần tiếp', async () => {
        const goi = giaApi({ 'GET /api/v1/de-luyen/luot/40': () => ({ json: { data: luot([true, false, false]) } }) });
        const { rerender, container } = render(cho(null));
        expect(await screen.findByText('Phần 2/3')).toBeTruthy();
        expect(screen.getByRole('timer').textContent).toBe('10:00');
        expect(screen.getByRole('link', { name: 'Quay lại đề' }).getAttribute('href')).toBe('/de-luyen/3');
        expect(screen.queryByRole('link', { name: /^Phần tiếp/ })).toBeNull();
        expect(container.querySelectorAll('[data-vach] > i')).toHaveLength(3);
        // Cho useEffect của đồng hồ chạy (đặt setInterval) trước khi tua giờ
        await act(async () => {});
        await act(async () => vi.advanceTimersByTime(301_000));
        expect(screen.getByRole('timer').textContent).toBe('04:59');
        expect(screen.getByText('Còn 5 phút.')).toBeTruthy();

        rerender(cho(true));
        expect(screen.getByText('Đã ghi kết quả phần này vào đề.').getAttribute('role')).toBe('status');
        expect(screen.getByRole('link', { name: 'Phần tiếp: Lesen, Teil 3' }).getAttribute('href')).toBe('/doc/52?de=3&luot=40&phan=3');
        await act(async () => {});
        expect(goi).toHaveLength(2);
    });

    it('mở lại phần đã nộp: có câu đã ghi và phần tiếp; hết phần thì về nộp đề', async () => {
        giaApi({ 'GET /api/v1/de-luyen/luot/40': () => ({ json: { data: luot([true, true, true]) } }) });
        render(cho(null, 3));
        expect((await screen.findByRole('link', { name: 'Xem lại và nộp đề' })).getAttribute('href')).toBe('/de-luyen/3');
        expect(screen.getByText('Đã ghi kết quả phần này vào đề.')).toBeTruthy();
    });

    it('hết giờ khi đang ở trong phần: báo và link xem kết quả', async () => {
        giaApi({ 'GET /api/v1/de-luyen/luot/40': () => ({ json: { data: luot([true, false], { deadline_at: BAY + 2 }) } }) });
        render(cho(null));
        await screen.findByRole('timer');
        await act(async () => {});
        await act(async () => vi.advanceTimersByTime(3000));
        expect(screen.getByRole('alert').textContent).toBe('Hết giờ. Phần chưa nộp tính 0 điểm.');
        expect(screen.getByRole('link', { name: 'Xem kết quả' }).getAttribute('href')).toBe('/de-luyen/3');
    });

    it('đề đã nộp: không còn đồng hồ', async () => {
        giaApi({ 'GET /api/v1/de-luyen/luot/40': () => ({ json: { data: luot([true, false], { status: 'done' }) } }) });
        render(cho(null));
        expect((await screen.findByRole('alert')).textContent).toBe('Đề này đã nộp rồi.');
        expect(screen.queryByRole('timer')).toBeNull();
    });

    it('không tải được lượt: câu báo và link quay lại, không đồng hồ, không nút tiếp', async () => {
        giaApi({ 'GET /api/v1/de-luyen/luot/40': () => ({ status: 500, json: null }) });
        render(cho(true));
        await act(async () => {});
        expect(screen.getByText('Đã ghi kết quả phần này vào đề.')).toBeTruthy();
        expect(screen.getAllByRole('link')).toHaveLength(1);
        expect(screen.queryByRole('timer')).toBeNull();
    });
});
