import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { StoreProvider } from '../../state/store';
import { ChayBai, type CauChay } from './ChayBai';

// Giao diện L, đợt 12 (mục 2.3, 2.5): tổng kết có ảnh ăn mừng; nhúng vào trình học thì không thanh trên, gọi onXong.
const cau = (khoa: string, dap: string): CauChay => ({
    khoa,
    kind: 'fill',
    prompt: `Câu ${khoa}: ___`,
    answers: [dap],
    options: null,
    hint: null,
    explanation: null,
    label: null,
    case_sensitive: false,
    bank: null,
    tokens: null,
    lead: null,
    frag: [],
    nhom: 'Bộ thử',
});
const DS = [cau('a', 'eins'), cau('b', 'zwei')];
const gui = vi.fn(() => Promise.resolve({ xu: null, quaNhanh: false, chuaGui: false, loi: false }));

function lam(dap: string) {
    const o = screen.getByRole('textbox', { name: 'Câu trả lời' });
    fireEvent.change(o, { target: { value: dap } });
    fireEvent.keyDown(o, { key: 'Enter' });
    fireEvent.keyDown(window, { key: 'Enter' });
}

const ve = (ui: React.ReactNode) =>
    render(
        <StoreProvider>
            <MemoryRouter>{ui}</MemoryRouter>
        </StoreProvider>,
    );

describe('ChayBai, lựa chọn có bản dịch', () => {
    it('hiện bản dịch, chấm và gửi chữ gốc, đáp án hiện bản dịch', () => {
        const mc: CauChay = { ...cau('m', 'under the table'), kind: 'mc', options: ['on the table', 'under the table'], options_text: ['trên bàn', 'dưới gầm bàn'] };
        ve(<ChayBai cau={[mc]} ve="/bai-tap" onXong={gui} onLamLai={() => {}} />);
        expect(screen.queryByText('under the table')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: /trên bàn/ }));
        expect(screen.getAllByText('dưới gầm bàn')).toHaveLength(2);
        expect(screen.queryByText('under the table')).toBeNull();
    });
});

describe('ChayBai, đợt 12', () => {
    it('đúng hết: tổng kết bản lớn (64 mẩu giấy), ba ô, nút Đóng tới trang về, không thanh trên', async () => {
        ve(<ChayBai cau={DS} ve="/bai-tap" onXong={gui} onLamLai={() => {}} />);
        expect(screen.getByRole('progressbar')).toBeTruthy();
        lam('eins');
        await screen.findByRole('textbox', { name: 'Câu trả lời' });
        lam('zwei');
        expect(await screen.findByRole('heading', { level: 1, name: 'Đúng hết 2 câu, giỏi lắm!' })).toBeTruthy();
        expect((document.querySelector('[data-mung]') as HTMLElement).dataset.mung).toBe('lon');
        expect(document.querySelectorAll('[data-giay] i')).toHaveLength(64);
        expect(screen.getByText('2 câu đúng')).toBeTruthy();
        expect(screen.getByText('0 câu cần ôn')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Thoát (Esc)' }).getAttribute('href')).toBe('/bai-tap');
        expect(screen.queryByRole('progressbar')).toBeNull();
    });

    it('nhúng: có tiến độ của bộ, không nút thoát; hết câu gọi onXong một lần với số đúng, không có màn tổng kết', async () => {
        const onXong = vi.fn();
        ve(<ChayBai cau={DS} ve="/khoa-hoc" onXong={gui} onLamLai={() => {}} nhung={{ onXong }} />);
        expect(screen.getByRole('progressbar').getAttribute('aria-valuemax')).toBe('2');
        expect(screen.queryByRole('link', { name: 'Thoát (Esc)' })).toBeNull();
        lam('eins');
        await screen.findByRole('textbox', { name: 'Câu trả lời' });
        lam('sai');
        lam('zwei');
        await waitFor(() => expect(onXong).toHaveBeenCalledTimes(1));
        expect(onXong).toHaveBeenCalledWith({ dung: 1, tong: 2, sai: 1 });
        expect(document.querySelector('[data-mung]')).toBeNull();
    });
});
