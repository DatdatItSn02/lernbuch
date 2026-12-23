import { describe, expect, it } from 'vitest';
import { diemTrongKhung, xepNhan } from './anhNgay';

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
