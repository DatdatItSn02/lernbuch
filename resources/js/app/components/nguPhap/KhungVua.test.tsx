import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { coBangRong, gomTrang } from '../../lib/hocBai';
import { VanBanMd } from '../VanBanMd';
import { xepVua } from './KhungVua';

/** Khung giả: bề ngang nội dung ở mỗi mức. */
const khung = (rong: number, theoMuc: number[]) => {
    const el = document.createElement('div');
    Object.defineProperties(el, { clientWidth: { value: rong }, scrollWidth: { get: () => theoMuc[Number(el.dataset.muc)] } });
    return el;
};
const muc = (el: HTMLElement) => {
    xepVua(el);
    return el.dataset.muc;
};

describe('Bảng luôn vừa khung', () => {
    it('chọn mức đầu tiên vừa; không mức nào vừa thì dừng ở mức xếp khối; khung rộng ra thì về mức 0', () => {
        expect(muc(khung(500, [500, 0, 0, 0, 0, 0, 0, 0]))).toBe('0');
        expect(muc(khung(500, [800, 700, 501, 480, 0, 0, 0, 0]))).toBe('2');
        expect(muc(khung(300, [800, 700, 600, 500, 450, 420, 400, 300]))).toBe('7');
        expect(muc(khung(200, [800, 700, 600, 500, 450, 420, 400, 260]))).toBe('7');
        const el = khung(900, [800, 700, 600, 500, 450, 420, 400, 260]);
        el.dataset.muc = '7';
        expect(muc(el)).toBe('0');
    });

    it('bảng đang ẩn thì để mức 0', () => {
        expect(muc(khung(0, [0, 0, 0, 0, 0, 0, 0, 0]))).toBe('0');
    });

    it('mỗi ô mang tên cột (trừ ô đầu hàng nhãn trống) và độ dài của cột', () => {
        const { container } = render(<VanBanMd chu={'| Position 1 | **Verb** | Rest |\n|---|---|---|\n| Dann | ist | der Umzugswagen um acht Uhr gekommen und alle waren da |'} nguPhap />);
        const o = [...container.querySelectorAll('tbody :is(td, th)')];
        expect(o.map((x) => x.getAttribute('data-nhan'))).toEqual(['Position 1', 'Verb', 'Rest']);
        expect(o.map((x) => x.getAttribute('data-dai'))).toEqual(['n', 'n', 'd']);
    });

    it('điểm ngữ pháp có bảng rộng thì đứng một mình, không chia nửa màn', () => {
        const hep = '| a | b |\n|---|---|\n| ich | bin |';
        const rong = '| Position 1 | Verb | Subject | … | Partizip II |\n|---|---|---|---|---|\n| Dann | ist | der Umzugswagen | um acht Uhr | gekommen. |';
        expect([coBangRong(hep), coBangRong(rong), coBangRong('không có bảng'), coBangRong('')]).toEqual([false, true, false, false]);
        const x = (body: string) => ({ so: null, ten: null, body });
        expect(gomTrang([x(hep), x(hep), x(hep), x(rong)], true)).toEqual([[0, 1], [2], [3]]);
        expect(gomTrang([x(hep), x(hep)], false)).toEqual([[0], [1]]);
    });
});
