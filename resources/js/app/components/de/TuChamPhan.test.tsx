// Đợt 21 đề thi thử: khối tự chấm một phần Viết hay Nói.
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { giaApi, type Tuyen } from '../../../test/fakeApi';
import { TuChamPhan } from './TuChamPhan';

const LUOT = { parts: [{ id: 9, points: 10 }] };
function mo(cacY: string[], tuCham: Tuyen, coLuot = true) {
    const goi = giaApi({
        'GET /api/v1/de-luyen/luot/40': () => (coLuot ? { json: { data: LUOT } } : { status: 500, json: null }),
        'POST /api/v1/de-luyen/luot/40/phan/9/tu-cham': tuCham,
    });
    const onXong = vi.fn();
    render(<TuChamPhan de={{ de: 3, luot: 40, phan: 9 }} cacY={cacY} mau="Liebe Lena" onXong={onXong} />);
    return { goi: () => goi.filter((g) => g.method === 'POST'), onXong };
}
const nutGhi = () => screen.getByRole('button', { name: 'Ghi điểm vào đề' }) as HTMLButtonElement;

describe('TuChamPhan', () => {
    it('mỗi ý một ô; chưa chọn mức thì nút tắt; dòng điểm đổi theo lựa chọn; lỗi thì gửi lại được', async () => {
        let lan = 0;
        const { goi, onXong } = mo(['Warum?', 'Wann?', 'Wo?'], () => (++lan === 1 ? { status: 500, json: null } : { json: { data: { recorded: true, score: 5, points: 10 } } }));
        expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Tự chấm' }));
        expect(screen.getAllByRole('checkbox')).toHaveLength(3);
        expect(nutGhi().disabled).toBe(true);
        fireEvent.click(screen.getByRole('checkbox', { name: 'Warum?' }));
        fireEvent.click(screen.getByRole('checkbox', { name: 'Wo?' }));
        fireEvent.click(screen.getByRole('radio', { name: /^Dễ hiểu/ }));
        expect(await screen.findByText('7/10')).toBeTruthy();
        fireEvent.click(screen.getByRole('radio', { name: /^Hiểu được/ }));
        expect(screen.getByText('5/10')).toBeTruthy();

        fireEvent.click(nutGhi());
        expect((await screen.findByRole('alert')).textContent).toBe('Chưa ghi được điểm. Thử lại.');
        expect(onXong).not.toHaveBeenCalled();
        fireEvent.click(nutGhi());
        await waitFor(() => expect(onXong).toHaveBeenCalledWith(true));
        expect(goi().map((g) => g.body)).toEqual(Array(2).fill({ done: [true, false, true], language: 1 }));
    });

    it('đề không có ý: một ô "Tôi đã làm bài này"; không tải được lượt thì không có dòng điểm, vẫn gửi được', async () => {
        const { goi, onXong } = mo([], () => ({ json: { data: { recorded: false, score: null, points: 10 } } }), false);
        fireEvent.click(screen.getByRole('checkbox', { name: 'Tôi đã làm bài này' }));
        fireEvent.click(screen.getByRole('radio', { name: /^Khó hiểu/ }));
        expect(screen.queryByText('Điểm sẽ ghi vào đề')).toBeNull();
        fireEvent.click(nutGhi());
        await waitFor(() => expect(onXong).toHaveBeenCalledWith(false));
        expect(goi()[0].body).toEqual({ done: [true], language: 0 });
    });
});
