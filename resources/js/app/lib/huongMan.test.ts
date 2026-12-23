import { describe, expect, it } from 'vitest';
import { cungMan, lopVao } from './huongMan';

// Đợt 27k: hướng của màn mới khi chuyển trang.
const MUC = ['/hom-nay', '/khoa-hoc', '/chu-de', '/bai-tap', '/tra-tu'];
const viTri = (d: string) => MUC.findIndex((m) => d === m || d.startsWith(`${m}/`));

describe('lopVao', () => {
    it('đổi mục ở thanh dưới: vào từ phía của mục đó', () => {
        expect(lopVao('/hom-nay', '/chu-de', false, viTri)).toBe('lb-vao-phai');
        expect(lopVao('/chu-de', '/hom-nay', false, viTri)).toBe('lb-vao-trai');
    });

    it('trong một mục: vào sâu từ phải, ra ngoài từ trái, cùng cấp thì mờ dần', () => {
        expect(lopVao('/khoa-hoc', '/khoa-hoc/K01', false, viTri)).toBe('lb-vao-phai');
        expect(lopVao('/khoa-hoc/K01/S01', '/khoa-hoc/K01', false, viTri)).toBe('lb-vao-trai');
        expect(lopVao('/khoa-hoc/K01', '/khoa-hoc/K02', false, viTri)).toBe('lb-vao-mo');
    });

    it('nút quay lại của trình duyệt luôn vào từ trái, dù mục nằm bên phải', () => {
        expect(lopVao('/hom-nay', '/chu-de', true, viTri)).toBe('lb-vao-trai');
    });

    it('đợt 27f: link nói rõ phía (thẻ trước, thẻ sau) thì theo link; lùi bằng nút của máy thì vẫn từ trái', () => {
        expect(lopVao('/tu/1', '/tu/2', false, viTri, 'phai')).toBe('lb-vao-phai');
        expect(lopVao('/tu/2', '/tu/1', false, viTri, 'trai')).toBe('lb-vao-trai');
        expect(lopVao('/tu/2', '/tu/1', true, viTri, 'phai')).toBe('lb-vao-trai');
        expect(lopVao('/tu/1', '/tu/2', false, viTri)).toBe('lb-vao-mo');
        expect(lopVao('/tu/1', '/tu/1', false, viTri, 'phai')).toBe('');
    });

    it('màn ngoài thanh dưới (Cài đặt) so theo độ sâu; cùng đường thì không chuyển động', () => {
        expect(lopVao('/hom-nay', '/cai-dat', false, viTri)).toBe('lb-vao-mo');
        expect(lopVao('/cai-dat', '/cai-dat/hien-thi', false, viTri)).toBe('lb-vao-phai');
        expect(lopVao('/hom-nay', '/hom-nay', false, viTri)).toBe('');
    });

    it('màn làm bài có khung đứng yên ở đáy chỉ mờ dần; danh sách của nó thì vẫn có hướng', () => {
        for (const d of ['/doc/7', '/nghe/4', '/nghe/4/loi-thoai', '/viet/9', '/noi/bo-de', '/de-luyen/3']) expect(lopVao('/hom-nay', d, false, viTri)).toBe('lb-vao-mo');
        expect(lopVao('/bai-tap', '/doc', false, viTri)).toBe('lb-vao-mo');
        expect(lopVao('/bai-tap', '/nghe', true, viTri)).toBe('lb-vao-trai');
    });
});

// Đợt 27h: Cài đặt trên máy tính là một màn hai khung
describe('cungMan', () => {
    it('đổi nhóm Cài đặt trên màn rộng là cùng một màn; màn hẹp, hay ra khỏi Cài đặt thì không', () => {
        expect(cungMan('/cai-dat', '/cai-dat/viec-hoc', true)).toBe(true);
        expect(cungMan('/cai-dat/app', '/cai-dat/viec-hoc', true)).toBe(true);
        expect(cungMan('/cai-dat/app', '/cai-dat', false)).toBe(false);
        expect(cungMan('/cai-dat/app', '/goi', true)).toBe(false);
        expect(cungMan('/cai-dat-khac', '/cai-dat', true)).toBe(false);
        expect(cungMan('/tu/1', '/tu/2', true)).toBe(false);
        expect(cungMan('/hom-nay', '/hom-nay', false)).toBe(true);
    });
});
