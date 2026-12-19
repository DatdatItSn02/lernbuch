import 'fake-indexeddb/auto';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ChonCheDo } from '../components/ChonCheDo';
import { giaApi } from '../../test/fakeApi';
import { renderApp } from '../../test/render';
import { StoreProvider } from '../state/store';
import { TaiKhoanProvider } from '../state/taiKhoan';
import { HIEN_XU } from '../lib/xu';

// Giao diện L, đợt 11 (docs/viec-giao-dien-l-dot-11.md mục 1.1): xu chưa có chỗ dùng nên ẩn khỏi giao diện.
const DL = {
    coins: { balance: 400, total: 900 },
    streak: { current: 5, longest: 12, freezes: 1, freeze_max: 2, freeze_price: 300 },
    badges: [{ code: 'first_session', name: 'Bước đầu tiên', description: 'Học xong phiên đầu tiên', icon: 'seed', coins: 20, earned_at: 1764201600, have: 1, need: 1 }],
    coin_log: [{ amount: 20, reason: 'achievement', at: 1764201600 }],
};

describe('Xu đang ẩn', () => {
    it('công tắc đang tắt', () => {
        expect(HIEN_XU).toBe(false);
    });

    it('Thành tích: không có mục Xu, không có nút mua đóng băng, không có thưởng xu ở huy hiệu; vẫn có số lượt đóng băng', async () => {
        giaApi({ 'GET /api/v1/thanh-tich': () => ({ json: { data: DL } }) });
        renderApp('/thanh-tich');
        expect(await screen.findByText('Bước đầu tiên')).toBeTruthy();
        expect(screen.queryByRole('region', { name: 'Xu' })).toBeNull();
        expect(screen.queryByRole('button', { name: /Mua 1 lượt/ })).toBeNull();
        expect(screen.queryByText(/\bxu\b/)).toBeNull();
        expect(screen.getByText('Đóng băng chuỗi')).toBeTruthy();
        expect(screen.getByText('Đang có 1/2 lượt')).toBeTruthy();
    });

    it('ô chọn chế độ học không ghi số xu', () => {
        render(
            <StoreProvider>
                <TaiKhoanProvider>
                    <MemoryRouter>
                        <ChonCheDo nhan="Chế độ học" />
                    </MemoryRouter>
                </TaiKhoanProvider>
            </StoreProvider>,
        );
        const nav = screen.getByRole('navigation', { name: 'Chế độ học' });
        expect(within(nav).getAllByRole('link').length).toBe(7);
        expect(within(nav).queryByText(/xu/)).toBeNull();
    });
});
