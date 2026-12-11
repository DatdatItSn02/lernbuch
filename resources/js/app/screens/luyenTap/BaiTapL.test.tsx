import 'fake-indexeddb/auto';
import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { giaApi } from '../../../test/fakeApi';
import { DS_BAI_TAP } from '../../../test/luyenTapGia';
import { renderApp } from '../../../test/render';
import { datLaiChoTest } from '../../lib/hangCho';

// Giao diện L, đợt 2: Luyện tập trỏ tới màn Bài tập, có thêm ô Ngữ pháp ở đầu lưới ô luyện nhanh.

beforeEach(async () => {
    await datLaiChoTest();
    giaApi({ 'GET /api/v1/bai-tap': () => ({ json: { data: DS_BAI_TAP } }) });
});

afterEach(async () => {
    delete document.documentElement.dataset.skin;
    vi.restoreAllMocks();
    await datLaiChoTest();
});

const oLuyen = async () => {
    await screen.findByText('2 / 34 câu đã thuộc');
    return within(screen.getByRole('navigation', { name: 'Cách luyện' })).getAllByRole('link');
};

describe('Bài tập ở giao diện L', () => {
    it('có data-skin="l": ô đầu là Ngữ pháp (/ngu-phap), tiêu đề màn là Luyện tập', async () => {
        document.documentElement.dataset.skin = 'l';
        renderApp('/bai-tap');
        const o = await oLuyen();
        expect(o[0].getAttribute('href')).toBe('/ngu-phap');
        expect(o[0].textContent).toContain('Ngữ pháp');
        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Luyện tập');
        expect(document.title).toContain('Luyện tập');
    });

    it('giao diện cũ: không có ô Ngữ pháp, tiêu đề vẫn là Bài tập', async () => {
        renderApp('/bai-tap');
        const o = await oLuyen();
        expect(o.map((a) => a.getAttribute('href'))).not.toContain('/ngu-phap');
        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Bài tập');
    });
});
