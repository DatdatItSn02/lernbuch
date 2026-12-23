// Lộ trình học đợt 1: thành phần chọn trình độ cho người mới (đổi về sau bằng phiếu ở Lộ trình, đợt 27). Dữ liệu giả tự viết.
import { fireEvent, render as renderGoc, screen, waitFor, within } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { giaApi } from '../../../test/fakeApi';
import { ChonTrinhDo } from './ChonTrinhDo';

// Lộ trình học đợt 4: ChonTrinhDo có link tới bài kiểm tra xếp trình độ nên cần router
const render = (ui: ReactElement) => renderGoc(<MemoryRouter>{ui}</MemoryRouter>);
const o = (ten: RegExp) => screen.getByRole('radio', { name: ten }) as HTMLInputElement;

describe('ChonTrinhDo', () => {
    it('đủ các cấp kèm mô tả, cấp nhỏ nhất được chọn sẵn, nhãn Premium; gửi PUT rồi gọi onXong', async () => {
        const goi = giaApi({ 'PUT /api/v1/khoa-hoc/trinh-do': () => ({ json: { data: { level: 6, next: null } } }) });
        const onXong = vi.fn();
        render(<ChonTrinhDo cac={[2, 1, 6]} khoaCap={new Set([6])} onXong={onXong} />);
        const nhom = screen.getByRole('group', { name: 'Bạn đang ở trình độ nào?' });
        expect(within(nhom).getAllByRole('radio')).toHaveLength(3);
        expect(o(/A1/).checked).toBe(true);
        expect(screen.getByText('Hiểu gần như mọi thứ, muốn diễn đạt thật chính xác.')).toBeTruthy();
        expect(screen.getAllByText('Cần gói Premium')).toHaveLength(1);

        fireEvent.click(o(/C2/));
        fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu học' }));
        await waitFor(() => expect(onXong).toHaveBeenCalledWith(6, null));
        expect(goi[0].body).toEqual({ level: 6 });
    });

    it('máy chủ lỗi: báo lỗi, không gọi onXong, nút bật lại', async () => {
        giaApi({ 'PUT /api/v1/khoa-hoc/trinh-do': () => ({ status: 422, json: { message: 'x', errors: { level: ['x'] } } }) });
        const onXong = vi.fn();
        render(<ChonTrinhDo cac={[1]} khoaCap={new Set()} onXong={onXong} />);
        const nut = screen.getByRole('button', { name: 'Bắt đầu học' }) as HTMLButtonElement;
        fireEvent.click(nut);
        expect(nut.disabled).toBe(true);
        expect(await screen.findByRole('alert')).toBeTruthy();
        expect(onXong).not.toHaveBeenCalled();
        expect(nut.disabled).toBe(false);
    });

    it('có link tới bài kiểm tra xếp trình độ (lộ trình học đợt 4)', () => {
        render(<ChonTrinhDo cac={[1, 2]} khoaCap={new Set()} onXong={vi.fn()} />);
        expect(screen.getByRole('link', { name: 'Chưa chắc? Làm bài kiểm tra xếp trình độ' }).getAttribute('href')).toBe('/khoa-hoc/xep-trinh-do');
    });
});
