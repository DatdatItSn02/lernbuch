import 'fake-indexeddb/auto';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { giaApi } from '../../../test/fakeApi';
import { nhanKetQua } from '../../../test/luyenTapGia';
import { renderApp } from '../../../test/render';
import type { CauBaiTap } from '../../lib/baiTap';
import { datLaiChoTest } from '../../lib/hangCho';
import { daySo } from './ChayBai';

// Giao diện L, đợt 18a: đề bài trên cảnh ảnh, ô số lật theo chữ đã gõ, dải kết quả, nút Kiểm tra trên thanh nhập.

const bo = { slug: 'lw-x', title: 'K01 · Zahlen', group: 'K01', note: null };
const cau = (id: number, doi: Partial<CauBaiTap>): CauBaiTap => ({
    id, kind: 'fill', prompt: '', answers: [], options: null, hint: null, explanation: null, label: null, instr: null, case_sensitive: false,
    bank: null, tokens: null, lead: null, frag: [], set: bo, self: false, ctx: null, mode: null, example: false, grp: 'Ü1', ...doi,
});
function mo(ds: CauBaiTap[]) {
    giaApi({
        'GET /api/v1/bai-tap/phien': () => ({ json: { data: ds } }),
        'POST /api/v1/bai-tap/ket-qua': () => nhanKetQua({ coins: 0, correct: 1, total: 1 }),
    });
    renderApp('/bai-tap/lam?bo=lw-x&thu-tu=1&n=20');
}
const oSo = () => [...document.querySelectorAll<HTMLElement>('[data-day-so] [data-o]')].map((x) => x.dataset.o);
const thanh = () => document.querySelector<HTMLElement>('[data-thanh-nhap]')!;

afterEach(async () => {
    vi.unstubAllGlobals();
    await datLaiChoTest();
});

describe('cảnh bài tập', () => {
    it('không chữ nào của đề nằm trong dải ảnh', async () => {
        mo([cau(1, { prompt: 'Ich ___ Anna.', answers: ['heiße'], instr: 'Ergänzen Sie.' })]);
        await screen.findByRole('heading', { level: 1 });
        const anh = document.querySelector('[data-canh-anh]')!;
        const chu = document.querySelector('[data-canh-chu]')!;
        expect(anh.textContent).toBe('0/1');
        expect(chu.textContent).toContain('Ergänzen Sie.');
        expect(chu.textContent).toContain('Anna.');
        expect(within(anh as HTMLElement).getByRole('link').getAttribute('aria-label')).toBeTruthy();
    });

    it('đề số: ô lật theo số từ đã gõ; sai thì chỉ đúng ô sai, sửa từng chữ và đếm số đúng', async () => {
        mo([cau(1, { prompt: '0151', answers: ['null eins fünf eins'] })]);
        const o = await screen.findByRole('textbox', { name: 'Câu trả lời' });
        expect(oSo()).toEqual(['trong', 'trong', 'trong', 'trong']);
        fireEvent.change(o, { target: { value: 'null eins' } });
        expect(oSo()).toEqual(['go', 'go', 'trong', 'trong']);
        expect(screen.getByText('2/4 số')).toBeTruthy();
        fireEvent.change(o, { target: { value: 'null eins vier eins' } });
        fireEvent.keyDown(o, { key: 'Enter' });
        expect(oSo()).toEqual(['dung', 'dung', 'sai', 'dung']);
        const dai = document.querySelector<HTMLElement>('[data-dai-ket-qua="0"]')!;
        expect(within(dai).getByRole('status').textContent).toContain('Đúng 3/4 số.');
        expect(document.activeElement).toBe(within(dai).getByRole('button', { name: /Tiếp/ }));
        expect(document.querySelector('[data-sua-tung-chu]')?.textContent).toContain('fünf');
    });

    it('máy chạm: có phím ß và nút Kiểm tra trên thanh nhập; chấm đúng thì thanh nhường chỗ cho dải kết quả', async () => {
        vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('coarse'), addEventListener() {}, removeEventListener() {} }));
        mo([cau(1, { prompt: 'die ___', answers: ['Straße'] })]);
        const o = await screen.findByRole<HTMLInputElement>('textbox', { name: 'Câu trả lời' });
        act(() => o.focus());
        expect(within(thanh()).getByRole<HTMLButtonElement>('button', { name: 'Kiểm tra' }).disabled).toBe(true);
        fireEvent.change(o, { target: { value: 'Strae' } });
        o.setSelectionRange(4, 4);
        fireEvent.click(within(thanh()).getByRole('button', { name: 'Gõ ß' }));
        fireEvent.click(within(thanh()).getByRole('button', { name: 'Kiểm tra' }));
        expect(document.querySelector('[data-dai-ket-qua="2"]')?.textContent).toContain('Đúng');
        await waitFor(() => expect(thanh()).toBeNull());
    });
});

describe('daySo', () => {
    it('chỉ khi đề toàn số và đáp án có đủ từng số', () => {
        expect(daySo({ kind: 'fill', prompt: '0151 44', answers: ['null eins fünf eins vier vier'] })).toHaveLength(6);
        expect(daySo({ kind: 'fill', prompt: '1998', answers: ['neunzehnhundertachtundneunzig'] })).toBeNull();
        expect(daySo({ kind: 'fill', prompt: '3 Bücher', answers: ['drei Bücher'] })).toBeNull();
        expect(daySo({ kind: 'fill', prompt: '0151', answers: [] })).toBeNull();
    });
});
