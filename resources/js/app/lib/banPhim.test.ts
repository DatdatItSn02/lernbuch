import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { chenVaoO, coDauTiengViet, useBanPhim } from './banPhim';

// Giao diện L, đợt 18a (docs/viec-giao-dien-l-dot-18.md mục 3)

afterEach(() => vi.unstubAllGlobals());

const bien = () => document.documentElement.style.getPropertyValue('--day-ban-phim');

function giaKhung(height: number) {
    const vv = Object.assign(new EventTarget(), { height, offsetTop: 0, scale: 1 });
    vi.stubGlobal('visualViewport', vv);
    vi.stubGlobal('innerHeight', 800);
    return vv;
}

describe('useBanPhim', () => {
    it('bàn phím cao 300 thì biến CSS là 300px; gỡ thì xoá', () => {
        const vv = giaKhung(800);
        const { result, unmount } = renderHook(() => useBanPhim());
        expect(result.current).toBe(0);
        act(() => {
            vv.height = 500;
            vv.dispatchEvent(new Event('resize'));
        });
        expect(result.current).toBe(300);
        expect(bien()).toBe('300px');
        unmount();
        expect(bien()).toBe('');
    });

    it('phóng to bằng hai ngón không phải bàn phím; trình duyệt không có visualViewport thì là 0', () => {
        const vv = giaKhung(400);
        vv.scale = 2;
        expect(renderHook(() => useBanPhim()).result.current).toBe(0);
        vi.stubGlobal('visualViewport', undefined);
        expect(renderHook(() => useBanPhim()).result.current).toBe(0);
    });
});

describe('coDauTiengViet', () => {
    it.each(['für', 'Tschüss', 'Straße', 'schön', 'ÄÖÜẞ', 'Café', 'null eins', ''])('%s: không', (chu) => expect(coDauTiengViet(chu)).toBe(false));
    it.each(['tê', 'đa', 'Đ', 'muốn', 'hâben', 'ư', 'ơ', 'kôme', 'ế', 'mà', 'tẹ'])('%s: có', (chu) => expect(coDauTiengViet(chu)).toBe(true));
    it('chữ tách dấu (NFD) cũng nhận ra', () => {
        expect(coDauTiengViet('für'.normalize('NFD'))).toBe(false);
        expect(coDauTiengViet('tê'.normalize('NFD'))).toBe(true);
    });
});

describe('chenVaoO', () => {
    const o = (value: string, them: { readOnly?: boolean; maxLength?: number } = {}) => {
        const x = document.createElement('input');
        Object.assign(x, { value, ...them });
        document.body.append(x);
        return x;
    };
    it('chèn tại con trỏ, thay phần đang bôi đen, bắn sự kiện input', () => {
        const x = o('Strae');
        const nghe = vi.fn();
        x.addEventListener('input', nghe);
        x.setSelectionRange(4, 4);
        chenVaoO(x, 'ß');
        expect([x.value, x.selectionStart]).toEqual(['Straße', 5]);
        x.setSelectionRange(0, 6);
        chenVaoO(x, 'ü');
        expect(x.value).toBe('ü');
        expect(nghe).toHaveBeenCalledTimes(2);
    });
    it('ô khoá, ô đủ chữ, không có ô: không chèn', () => {
        const khoa = o('a', { readOnly: true });
        chenVaoO(khoa, 'ä');
        expect(khoa.value).toBe('a');
        const day = o('ab', { maxLength: 2 });
        chenVaoO(day, 'ä');
        expect(day.value).toBe('ab');
        expect(() => chenVaoO(null, 'ä')).not.toThrow();
    });
});
