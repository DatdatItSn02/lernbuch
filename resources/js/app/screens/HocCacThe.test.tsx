import 'fake-indexeddb/auto';
import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { giaApi, toiMau, type LanGoi } from '../../test/fakeApi';
import { giaCaches } from '../../test/fakeCaches';
import { phienMau, theHoc } from '../../test/noiDungGia';
import { renderApp } from '../../test/render';
import { docCheDo } from '../lib/cheDoGanNhat';
import { datLaiChoTest } from '../lib/hangCho';
import { datLaiOfflineChoTest } from '../lib/offline';

// Giao diện L, đợt 4: /hoc?the= học riêng vài thẻ; mở phiên thường thì nhớ chế độ (docs/viec-giao-dien-l-dot-4.md 1.3, 1.7).
const mo = (duong: string): LanGoi[] => {
    const goi = giaApi({
        'GET /api/v1/toi': () => ({ json: { data: toiMau() } }),
        'POST /api/v1/hoc/phien': (b) => ({ status: 201, json: { data: phienMau([theHoc(1), theHoc(2)], { mode: ((b as { mode?: string }).mode ?? 'flashcard') as 'flashcard' }) } }),
        'GET /api/v1/hoc/con-lai': () => ({ json: { data: { review: 0, new: 0 } } }),
    });
    renderApp(duong);
    return goi;
};
const phien = (goi: LanGoi[]) => goi.find((g) => g.method === 'POST' && g.url.endsWith('/hoc/phien'));

beforeEach(async () => {
    giaCaches();
    await datLaiChoTest();
    await datLaiOfflineChoTest();
});

afterEach(async () => {
    localStorage.clear();
    await datLaiChoTest();
    await datLaiOfflineChoTest();
});

describe('Học các từ của ảnh', () => {
    it('?the=3,5 gửi cards, không gửi chủ đề; không ghi chế độ gần nhất', async () => {
        const goi = mo('/hoc?the=3,5&che-do=quiz');
        await waitFor(() => expect(phien(goi)).toBeTruthy());
        expect(phien(goi)!.body).toEqual({ cards: [3, 5], mode: 'quiz' });
        await screen.findAllByRole('button');
        expect(docCheDo()).toBe('flashcard');
    });

    it('?the=abc như không có', async () => {
        const goi = mo('/hoc?the=abc');
        await waitFor(() => expect(phien(goi)).toBeTruthy());
        expect(phien(goi)!.body).toEqual({ topic: null, review_only: false, mode: 'flashcard' });
    });

    it('mở /hoc?che-do=match thì nhớ match', async () => {
        mo('/hoc?che-do=match');
        await waitFor(() => expect(docCheDo()).toBe('match'));
    });

    it('12 mã được gửi (đợt 5c)', async () => {
        const muoiHai = Array.from({ length: 12 }, (_, i) => i + 1).join(',');
        const goi = mo(`/hoc?the=${muoiHai}`);
        await waitFor(() => expect(phien(goi)).toBeTruthy());
        expect((phien(goi)!.body as { cards: number[] }).cards).toHaveLength(12);
    });

    it('13 mã như không có (đợt 5c)', async () => {
        const goi = mo(`/hoc?the=${Array.from({ length: 13 }, (_, i) => i + 1).join(',')}`);
        await waitFor(() => expect(phien(goi)).toBeTruthy());
        expect(phien(goi)!.body).toEqual({ topic: null, review_only: false, mode: 'flashcard' });
    });
});
