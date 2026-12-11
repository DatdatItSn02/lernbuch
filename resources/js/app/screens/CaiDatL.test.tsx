import 'fake-indexeddb/auto';
import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { giaApi, toiMau } from '../../test/fakeApi';
import { renderAppCoTaiKhoan } from '../../test/render';

// Giao diện L, đợt 4: "Số từ mới mỗi lượt" chuyển từ Hôm nay sang Cài đặt, mục Lịch học (docs/viec-giao-dien-l-dot-4.md 1.9).
const mo = () => {
    giaApi({
        'GET /api/v1/toi': () => ({ json: { data: toiMau() } }),
        'PUT /api/v1/toi/cai-dat': (b) => ({ json: { data: { ...toiMau().settings, ...(b as object) } } }),
        'GET /api/v1/nhac-hoc': () => ({ json: { data: { time: null, email: false, devices: 0, push_key: 'BAk', timezone: 'Asia/Ho_Chi_Minh' } } }),
    });
    renderAppCoTaiKhoan('/cai-dat');
};

afterEach(() => {
    delete document.documentElement.dataset.skin;
});

describe('Cài đặt: số từ mới mỗi lượt', () => {
    it('giao diện L: có ô và dòng giải thích', async () => {
        document.documentElement.dataset.skin = 'l';
        mo();
        expect(await screen.findByRole('group', { name: 'Số từ mới mỗi lượt' })).toBeTruthy();
        expect(screen.getByText(/Thẻ cần ôn không tính vào số này/)).toBeTruthy();
    });

    it('giao diện cũ: không có', async () => {
        mo();
        await screen.findByRole('heading', { level: 2, name: 'Lịch học' });
        expect(screen.queryByRole('group', { name: 'Số từ mới mỗi lượt' })).toBeNull();
    });
});
