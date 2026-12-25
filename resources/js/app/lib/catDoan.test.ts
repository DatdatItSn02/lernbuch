// Đề thi thử đợt 26 (mục 4b): bộ cắt tiếng micro thành từng đoạn ngắn để máy chủ nhận chữ trong lúc nói.
import { describe, expect, it } from 'vitest';
import { BoCatDoan, DOAN_CUOI_NGAN_NHAT_MS, DOAN_DAI_NHAT_MS, DOAN_NGAN_NHAT_MS, LANG_MS } from './catDoan';
import { TAN_SO } from './wav';

/** ms mili giây tiếng (sóng vuông biên độ a) ở tần số lấy mẫu tanSo; a = 0 là im lặng. */
function tieng(ms: number, a: number, tanSo = TAN_SO): Float32Array {
    const n = Math.round((ms * tanSo) / 1000);
    return Float32Array.from({ length: n }, (_, k) => (k % 2 === 0 ? a : -a));
}

function may(tanSo = TAN_SO) {
    const doan: { ms: number; thuTu: number }[] = [];
    const bo = new BoCatDoan(tanSo, (mau, thuTu) => doan.push({ ms: Math.round((mau.length * 1000) / TAN_SO), thuTu }));
    return { bo, doan };
}

describe('BoCatDoan', () => {
    it('cắt ở quãng lặng khi đoạn đã đủ dài; đoạn mang cả quãng lặng cuối, thứ tự tăng dần từ 0', () => {
        const { bo, doan } = may();
        bo.nhan(tieng(1500, 0.3));
        expect(doan).toEqual([]);
        bo.nhan(tieng(LANG_MS, 0));
        expect(doan).toEqual([{ ms: 1500 + LANG_MS, thuTu: 0 }]);
        bo.nhan(tieng(2000, 0.3));
        bo.nhan(tieng(600, 0));
        expect(doan.map((d) => d.thuTu)).toEqual([0, 1]);
        expect(doan[1].ms).toBe(2000 + LANG_MS);
    });

    it('quãng lặng tới sớm (đoạn chưa đủ dài) thì chưa cắt: chờ đoạn đủ dài rồi mới cắt ở quãng lặng kế', () => {
        const { bo, doan } = may();
        bo.nhan(tieng(500, 0.3));
        bo.nhan(tieng(440, 0));
        expect(doan).toEqual([]);
        bo.nhan(tieng(500, 0.3));
        bo.nhan(tieng(LANG_MS, 0));
        expect(doan).toHaveLength(1);
        expect(doan[0].ms).toBeGreaterThanOrEqual(DOAN_NGAN_NHAT_MS);
    });

    it('nói liền không nghỉ: cắt khi đoạn đủ dài nhất', () => {
        const { bo, doan } = may();
        bo.nhan(tieng(DOAN_DAI_NHAT_MS * 2 + 500, 0.3));
        expect(doan).toEqual([
            { ms: DOAN_DAI_NHAT_MS, thuTu: 0 },
            { ms: DOAN_DAI_NHAT_MS, thuTu: 1 },
        ]);
    });

    it('đoạn chỉ có im lặng hay tiếng rất nhỏ thì bỏ, không chiếm số thứ tự', () => {
        const { bo, doan } = may();
        bo.nhan(tieng(3000, 0));
        bo.nhan(tieng(2000, 0.01));
        bo.nhan(tieng(1500, 0.3));
        bo.nhan(tieng(LANG_MS, 0));
        expect(doan).toHaveLength(1);
        expect(doan[0].thuTu).toBe(0);
    });

    it('dừng ghi: phần còn lại thành đoạn cuối nếu đủ dài và có tiếng; ngắn quá hay im lặng thì bỏ', () => {
        const a = may();
        a.bo.nhan(tieng(800, 0.3));
        a.bo.ket();
        expect(a.doan).toEqual([{ ms: 800, thuTu: 0 }]);

        const b = may();
        b.bo.nhan(tieng(DOAN_CUOI_NGAN_NHAT_MS - 100, 0.3));
        b.bo.ket();
        expect(b.doan).toEqual([]);

        const c = may();
        c.bo.nhan(tieng(900, 0));
        c.bo.ket();
        c.bo.ket();
        expect(c.doan).toEqual([]);
    });

    it('micro 48 kHz: mẫu được đổi về 16 kHz (độ dài đoạn tính theo 16 kHz); khung đưa vào từng mẩu nhỏ vẫn cho cùng kết quả', () => {
        const { bo, doan } = may(48000);
        const ca = tieng(1500, 0.3, 48000);
        for (let i = 0; i < ca.length; i += 4096) bo.nhan(ca.subarray(i, i + 4096));
        bo.nhan(tieng(LANG_MS, 0, 48000));
        expect(doan).toEqual([{ ms: 1500 + LANG_MS, thuTu: 0 }]);
    });
});
