import 'fake-indexeddb/auto';
import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { giaApi, toiMau } from '../../test/fakeApi';
import { homNayMau } from '../../test/noiDungGia';
import { renderAppCoTaiKhoan } from '../../test/render';
import { datLaiChoTest } from '../lib/hangCho';
import type { ThanhTich as DuLieu } from '../lib/thanhTich';

// Giao diện L, đợt 4: /thanh-tich là màn Tiến độ (docs/viec-giao-dien-l-dot-4.md 1.8). Đợt 16: Tiến độ gộp vào cuối Hôm nay.
const DL: DuLieu = {
    coins: { balance: 400, total: 900 },
    streak: { current: 5, longest: 12, freezes: 0, freeze_max: 2, freeze_price: 300 },
    badges: [],
    coin_log: [],
};

const mo = () => {
    giaApi({
        'GET /api/v1/toi': () => ({ json: { data: toiMau() } }),
        'GET /api/v1/thanh-tich': () => ({ json: { data: DL } }),
        'GET /api/v1/hom-nay': () => ({ json: { data: homNayMau({ mistakes: 3 }) } }),
    });
    renderAppCoTaiKhoan('/thanh-tich');
};

beforeEach(async () => {
    await datLaiChoTest();
});

afterEach(async () => {
    delete document.documentElement.dataset.skin;
    await datLaiChoTest();
});

describe('Tiến độ', () => {
    it('giao diện L: /thanh-tich mở Hôm nay; khối Tiến độ có 14 ngày, sáu mức thẻ, đến hạn theo chủ đề, dòng câu sai, và phần chuỗi cũ', async () => {
        document.documentElement.dataset.skin = 'l';
        mo();
        expect(await screen.findByRole('heading', { level: 2, name: 'Tiến độ' })).toBeTruthy();
        expect(screen.getByRole('heading', { level: 1, name: /^Chào buổi/ })).toBeTruthy();
        expect(await screen.findByRole('tablist', { name: 'Chọn ngày' })).toBeTruthy();
        expect(screen.getByRole('heading', { level: 2, name: 'Đường lên đỉnh' })).toBeTruthy();
        expect(screen.getByRole('heading', { level: 2, name: 'Đến hạn theo chủ đề' })).toBeTruthy();
        expect(screen.getByRole('link', { name: /3 câu sai/ }).getAttribute('href')).toBe('/so-tay?loc=cau-sai');
        // Số chuỗi đến từ GET thanh-tich, có thể về sau GET hom-nay
        expect(await screen.findByText(/5 ngày/)).toBeTruthy();
    });

    it('giao diện cũ: vẫn là Thành tích, không có 14 ngày', async () => {
        mo();
        expect(await screen.findByRole('heading', { level: 1, name: 'Thành tích' })).toBeTruthy();
        expect(screen.queryByRole('tablist')).toBeNull();
    });
});
