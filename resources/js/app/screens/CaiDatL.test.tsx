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
    it('giao diện L: đúng một ô Từ mới mỗi lượt học, có dòng giải thích (đợt 5b bỏ ô trùng của đợt 4)', async () => {
        document.documentElement.dataset.skin = 'l';
        mo();
        await screen.findByRole('heading', { level: 2, name: 'Lịch học' });
        expect(screen.getAllByRole('group', { name: 'Từ mới mỗi lượt học' })).toHaveLength(1);
        expect(screen.getByText(/Thẻ cần ôn không tính vào số này/)).toBeTruthy();
        expect(screen.queryByRole('group', { name: 'Số từ mới mỗi lượt' })).toBeNull();
    });

    it('giao diện cũ: không có dòng giải thích', async () => {
        mo();
        await screen.findByRole('heading', { level: 2, name: 'Lịch học' });
        expect(screen.getAllByRole('group', { name: 'Từ mới mỗi lượt học' })).toHaveLength(1);
        expect(screen.queryByText(/Thẻ cần ôn không tính vào số này/)).toBeNull();
    });
});
