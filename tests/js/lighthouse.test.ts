// @vitest-environment node
// Cổng beta 1.3: trung vị và chấm điểm của tools/cong-beta/lighthouse.mjs, dùng báo cáo Lighthouse mẫu rút gọn.
import { describe, expect, it } from 'vitest';
// @ts-expect-error file .mjs không có kiểu
import { cham, docBaoCao, dong, gop, trangG5, trangMacDinh, trangMoBan, trungVi } from '../../tools/cong-beta/lighthouse.mjs';

function baoCao(p: number, a: number, b: number, mayChu: number) {
    return {
        categories: { performance: { score: p / 100 }, accessibility: { score: a / 100 }, 'best-practices': { score: b / 100 } },
        audits: {
            'largest-contentful-paint': { numericValue: 2100 },
            'total-blocking-time': { numericValue: 120 },
            'cumulative-layout-shift': { numericValue: 0.012 },
            'server-response-time': { numericValue: mayChu },
        },
    };
}

describe('trungVi', () => {
    it('lẻ, chẵn, bỏ giá trị thiếu; rỗng là null', () => {
        expect(trungVi([93, 88, 95])).toBe(93);
        expect(trungVi([1, 4, 2, 3])).toBe(2.5);
        expect(trungVi([90, null, 80])).toBe(85);
        expect(trungVi([])).toBeNull();
    });
});

describe('đọc và gộp báo cáo', () => {
    it('điểm 0–100, thời gian ms; báo cáo hỏng thì null và mã lỗi', () => {
        expect(docBaoCao(baoCao(93, 100, 96, 310))).toEqual({ P: 93, A: 100, B: 96, lcp: 2100, tbt: 120, cls: 0.012, mayChu: 310, loi: null });
        expect(docBaoCao({ runtimeError: { code: 'NO_FCP' } })).toMatchObject({ P: null, loi: 'NO_FCP' });
    });

    it('trung vị ba lần; đạt khi P ≥ 90, A ≥ 95, B ≥ 90', () => {
        const d = gop([baoCao(80, 100, 96, 300), baoCao(93, 100, 96, 310), baoCao(95, 100, 96, 900)].map(docBaoCao));
        expect(d).toMatchObject({ P: 93, A: 100, B: 96, mayChu: 310, mayChuCham: false });
        expect(cham(d)).toEqual({ dat: true, ly: [] });
        expect(dong('/', d, cham(d))).toBe('✔ /: P 93 · A 100 · B 96 · LCP 2,1 s · TBT 120 ms · CLS 0,01 · máy chủ 310 ms');
    });

    it('Performance thấp: do máy chủ khi cả ba lần phản hồi trên 600 ms, ngược lại do app', () => {
        const chamMayChu = gop([baoCao(70, 100, 96, 700), baoCao(72, 100, 96, 800), baoCao(71, 100, 96, 650)].map(docBaoCao));
        expect(chamMayChu.mayChuCham).toBe(true);
        expect(cham(chamMayChu).ly).toEqual(['P 71 < 90', 'do máy chủ (phản hồi > 600 ms cả ba lần)']);

        const chamApp = gop([baoCao(70, 100, 96, 700), baoCao(72, 100, 96, 300), baoCao(71, 100, 96, 650)].map(docBaoCao));
        expect(cham(chamApp).ly).toEqual(['P 71 < 90', 'do app']);
        expect(dong('/app/hoc', chamApp, cham(chamApp))).toMatch(/^✘ \/app\/hoc: P 71/);
    });

    it('A hoặc B dưới ngưỡng, hoặc không đo được, thì chưa đạt', () => {
        expect(cham(gop([docBaoCao(baoCao(95, 94, 96, 100))])).ly).toEqual(['A 94 < 95']);
        expect(cham(gop([docBaoCao({ runtimeError: { code: 'X' } })])).dat).toBe(false);
    });

    it('mười trang mặc định, có slug và mã thật', () => {
        const ds = trangMacDinh({ chuDe: 'banh-mi', the: 7, nguPhap: 'artikel' });
        expect(ds).toHaveLength(10);
        expect(ds).toContain('/app/chu-de/banh-mi');
        expect(ds).toContain('/app/tu/7');
        expect(ds).toContain('/app/ngu-phap/artikel');
    });

    it('cổng G5: mười trang G5; trang chi tiết thiếu nội dung trên web thật thì là mục bỏ qua, không phải đường dẫn', () => {
        const du = trangG5({ nghe: 3, doc: 9 });
        expect(du).toHaveLength(10);
        expect(du).toContain('/app/nghe/3');
        expect(du).toContain('/app/doc/9');
        expect(du).toContain('/app/lo-trinh');
        const thieu = trangG5({ nghe: null, doc: null });
        expect(thieu).toContainEqual({ boQua: '/app/nghe/<id>' });
        expect(thieu).toContainEqual({ boQua: '/app/doc/<id>' });
        expect(thieu.filter((x: unknown) => typeof x === 'string')).toHaveLength(8);
    });

    it('cổng mở bán: bảng giá công khai và màn Gói', () => {
        expect(trangMoBan()).toEqual(['/vi/preise', '/app/goi']);
    });
});
