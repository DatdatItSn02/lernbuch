import { describe, expect, it } from 'vitest';
import { biMepCat, chonChoCat, diemTrongKhung, xepNhan } from './anhNgay';

// Đợt 27 (docs/viec-giao-dien-l-dot-27.md mục 2.2): nhãn từ nằm đúng vật khi ảnh bị cắt để phủ hết bề ngang.
describe('diemTrongKhung', () => {
    const giua = { x: 50, y: 50 };
    it('khung cùng tỉ lệ ảnh: đúng phần trăm', () => {
        expect(diemTrongKhung({ rong: 300, cao: 200 }, 1.5, giua, { x: 20, y: 75 })).toEqual({ x: 60, y: 150 });
    });
    it('khung dẹt: ảnh cao hơn khung, cắt trên dưới theo điểm giữ; vật bị cắt mất có toạ độ ngoài khung', () => {
        const k = { rong: 1200, cao: 400 }; // ảnh 3:2 cao 800, giữ giữa: cắt 200 trên, 200 dưới
        expect(diemTrongKhung(k, 1.5, giua, { x: 50, y: 50 })).toEqual({ x: 600, y: 200 });
        expect(diemTrongKhung(k, 1.5, giua, { x: 50, y: 10 }).y).toBe(-120);
        expect(diemTrongKhung(k, 1.5, { x: 50, y: 0 }, { x: 50, y: 10 }).y).toBe(80);
    });
    it('khung đứng: cắt hai bên', () => {
        const k = { rong: 300, cao: 400 }; // ảnh 3:2 rộng 600
        expect(diemTrongKhung(k, 1.5, giua, { x: 50, y: 25 })).toEqual({ x: 150, y: 100 });
        expect(diemTrongKhung(k, 1.5, { x: 100, y: 50 }, { x: 100, y: 25 }).x).toBe(300);
    });
});

describe('chonChoCat: cắt ảnh theo các vật có nhãn (người dùng 25/12: ảnh ở Hôm nay bị lệch trên máy tính)', () => {
    const tu = (x: number, y: number, main = false) => ({ x, y, main });
    // Ảnh 3:2 phủ khung dẹt 980 × 304 (bề ngang máy tính): ảnh cao 653, khung chỉ thấy 304
    const k = { rong: 980, cao: 304 };
    const y = (vt: { x: number; y: number }, d: { x: number; y: number }) => Math.round(diemTrongKhung(k, 1.5, vt, d).y);

    it('điểm giữ đã chứa được mọi vật kèm lề: giữ nguyên điểm giữ', () => {
        const ds = [tu(50, 45, true), tu(30, 55), tu(70, 50)];
        expect(chonChoCat(k, 1.5, { x: 50, y: 50 }, ds)).toEqual({ x: 50, y: 50 });
    });

    it('điểm giữ làm mép khung cắt ngang vật: dời ít nhất cho từ chính và nhiều vật nhất nằm trọn trong khung, vật ở xa thì bỏ', () => {
        // Sương 22 (từ chính), cây 45, ghế 72: khung thấy 46% chiều cao ảnh, không chứa nổi cả ba
        const ds = [tu(50, 22, true), tu(68, 45), tu(38, 72)];
        const vt = chonChoCat(k, 1.5, { x: 50, y: 55 }, ds);
        expect(vt.x).toBe(50);
        // Từ chính cách mép trên đúng lề 64px, cây ở trong khung, ghế rơi hẳn ra ngoài (không còn bị mép dưới cắt ngang)
        expect(y(vt, ds[0])).toBe(64);
        expect(y(vt, ds[1])).toBeGreaterThan(64);
        expect(y(vt, ds[1])).toBeLessThan(304 - 64);
        expect(y(vt, ds[2])).toBeGreaterThan(304 + 32);
        // Điểm giữ cũ: ghế nằm sát mép dưới, bị cắt ngang
        expect(y({ x: 50, y: 55 }, ds[2])).toBeGreaterThan(304 - 32);
        expect(y({ x: 50, y: 55 }, ds[2])).toBeLessThan(304);
    });

    it('nhiều cách cùng chứa chừng ấy vật: chọn cách gần điểm giữ nhất', () => {
        const ds = [tu(50, 50, true), tu(20, 30), tu(80, 70)];
        // Khung chỉ chứa được từ chính kèm một trong hai vật còn lại; phần nhìn thấy dời vừa đủ từ chỗ điểm giữ muốn
        const tren = chonChoCat(k, 1.5, { x: 50, y: 20 }, ds);
        expect([y(tren, ds[0]), y(tren, ds[1])]).toEqual([304 - 64, 109]);
        expect(y(tren, ds[2])).toBeGreaterThan(304);
        const duoi = chonChoCat(k, 1.5, { x: 50, y: 80 }, ds);
        expect([y(duoi, ds[0]), y(duoi, ds[2])]).toEqual([64, 195]);
        expect(y(duoi, ds[1])).toBeLessThan(0);
    });

    it('vật sát mép ảnh: không đòi lề vượt ra ngoài ảnh; không có từ: theo điểm giữ; khung cùng tỉ lệ ảnh: không đổi', () => {
        const sat = chonChoCat(k, 1.5, { x: 50, y: 50 }, [tu(50, 3, true)]);
        expect(sat.y).toBe(0);
        expect(chonChoCat(k, 1.5, { x: 40, y: 30 }, [])).toEqual({ x: 40, y: 30 });
        expect(chonChoCat({ rong: 600, cao: 400 }, 1.5, { x: 40, y: 30 }, [tu(90, 90, true)])).toEqual({ x: 40, y: 30 });
    });

    it('khung đứng cắt hai bên: dời theo chiều ngang; khung thấp hơn hai lần lề: từ chính vào giữa', () => {
        const dung = { rong: 200, cao: 400 };
        const vt = chonChoCat(dung, 1.5, { x: 50, y: 50 }, [tu(15, 50, true)]);
        expect(Math.round(diemTrongKhung(dung, 1.5, vt, { x: 15, y: 50 }).x)).toBe(60);
        const thap = { rong: 980, cao: 80 };
        expect(Math.round(diemTrongKhung(thap, 1.5, chonChoCat(thap, 1.5, { x: 50, y: 50 }, [tu(50, 30, true), tu(50, 34)]), { x: 50, y: 30 }).y)).toBe(24);
    });

    it('không có từ nào đánh dấu chính: từ đầu tiên là chính', () => {
        const ds = [tu(50, 80), tu(50, 10)];
        const vt = chonChoCat(k, 1.5, { x: 50, y: 50 }, ds);
        expect(y(vt, ds[0])).toBe(304 - 64);
    });
});

describe('biMepCat', () => {
    const k = { rong: 980, cao: 304 };
    it('vật sát mép khung mà ảnh còn tiếp ở ngoài: bị cắt; mép khung trùng mép ảnh: không', () => {
        // Ảnh 3:2 cao 653 trong khung 304, đặt 50%: cắt cả trên lẫn dưới, không cắt hai bên
        const giua = { x: 50, y: 50 };
        expect(biMepCat(k, 1.5, giua, { x: 500, y: 20 })).toBe(true);
        expect(biMepCat(k, 1.5, giua, { x: 500, y: 290 })).toBe(true);
        expect(biMepCat(k, 1.5, giua, { x: 500, y: 150 })).toBe(false);
        expect(biMepCat(k, 1.5, giua, { x: 5, y: 150 })).toBe(false);
        expect(biMepCat(k, 1.5, giua, { x: 975, y: 150 })).toBe(false);
        // Đặt sát mép trên của ảnh: mép trên khung là mép ảnh thật
        expect(biMepCat(k, 1.5, { x: 50, y: 0 }, { x: 500, y: 20 })).toBe(false);
        expect(biMepCat(k, 1.5, { x: 50, y: 0 }, { x: 500, y: 290 })).toBe(true);
        expect(biMepCat(k, 1.5, { x: 50, y: 100 }, { x: 500, y: 290 })).toBe(false);
    });
    it('khung đứng: cắt hai bên', () => {
        const dung = { rong: 200, cao: 400 };
        expect(biMepCat(dung, 1.5, { x: 50, y: 50 }, { x: 10, y: 200 })).toBe(true);
        expect(biMepCat(dung, 1.5, { x: 50, y: 50 }, { x: 190, y: 200 })).toBe(true);
        expect(biMepCat(dung, 1.5, { x: 50, y: 50 }, { x: 100, y: 5 })).toBe(false);
    });
});

describe('xepNhan', () => {
    const k = { rong: 400, cao: 200 };
    const n = (x: number, y: number, w = 100, h = 40) => ({ x, y, w, h });

    it('nhãn đủ chỗ thì nằm đúng vật; sát mép thì đẩy vào cho đủ chữ', () => {
        expect(xepNhan(k, [n(200, 100)])).toEqual([{ x: 200, y: 100 }]);
        expect(xepNhan(k, [n(5, 3)])).toEqual([{ x: 60, y: 30 }]);
        expect(xepNhan(k, [n(399, 199)])).toEqual([{ x: 340, y: 170 }]);
    });
    it('vật nằm ngoài khung, nhãn không hiện (rộng 0) hay rộng hơn khung: ẩn', () => {
        expect(xepNhan(k, [n(-5, 50), n(200, 260), n(200, 100, 0), n(200, 100, 395)])).toEqual([null, null, null, null]);
    });
    it('hai nhãn chồng nhau: nhãn sau nhích xuống hoặc lên vừa đủ; hết chỗ thì ẩn', () => {
        expect(xepNhan(k, [n(200, 60), n(220, 70)])).toEqual([{ x: 200, y: 60 }, { x: 220, y: 106 }]);
        expect(xepNhan(k, [n(200, 150), n(220, 140)])).toEqual([{ x: 200, y: 150 }, { x: 220, y: 104 }]);
        expect(xepNhan({ rong: 400, cao: 70 }, [n(200, 35), n(210, 35)])).toEqual([{ x: 200, y: 35 }, null]);
        expect(xepNhan(k, [n(100, 100), n(300, 100)])).toEqual([{ x: 100, y: 100 }, { x: 300, y: 100 }]);
    });
    it('đợt 27i: chồng ít theo bề ngang thì nhích ngang vài px, không đẩy lên xuống', () => {
        expect(xepNhan(k, [n(200, 100), n(300, 110)])).toEqual([{ x: 200, y: 100 }, { x: 306, y: 110 }]);
    });
    it('đợt 27i: chỗ trống xa vật quá 72px thì ẩn, không đặt nhãn cạnh vật khác', () => {
        // Hai nhãn đã xếp chồng dọc, nhãn thứ ba ở giữa: lên hay xuống đều phải đi 92px
        const cao = { rong: 130, cao: 400 };
        expect(xepNhan(cao, [n(65, 177), n(65, 223), n(65, 200)])).toEqual([{ x: 65, y: 177 }, { x: 65, y: 223 }, { x: 65, y: 131 }]);
        expect(xepNhan(cao, [n(65, 154), n(65, 200), n(65, 246), n(65, 200)])).toEqual([{ x: 65, y: 154 }, { x: 65, y: 200 }, { x: 65, y: 246 }, null]);
    });
});
