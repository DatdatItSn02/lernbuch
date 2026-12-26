import { describe, expect, it } from 'vitest';
import { biMepCat, chonChoCat, datNhan, diemTrongKhung, xepNhan } from './anhNgay';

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
    // Ảnh 3:2 phủ khung dẹt 980 × 304 (bề ngang máy tính): ảnh cao 653, khung chỉ thấy 304.
    // Lề: vật thường 48px, vật của từ chính 72px; vật bị đẩy ra ngoài cách mép 72px ở khung này (11% của 653 chưa tới 72)
    const k = { rong: 980, cao: 304 };
    const y = (vt: { x: number; y: number }, d: { x: number; y: number }) => Math.round(diemTrongKhung(k, 1.5, vt, d).y);

    it('điểm giữ đã chứa được mọi vật kèm lề: giữ nguyên điểm giữ', () => {
        const ds = [tu(50, 45, true), tu(30, 55), tu(70, 50)];
        expect(chonChoCat(k, 1.5, { x: 50, y: 50 }, ds)).toEqual({ x: 50, y: 50 });
    });

    it('điểm giữ làm mép khung cắt ngang vật: dời ít nhất cho từ chính và nhiều vật nhất nằm trọn trong khung, vật không chứa nổi nằm hẳn ngoài khung', () => {
        // Sương 22 (từ chính), cây 45, ghế 72: khung thấy 46% chiều cao ảnh, không chứa nổi cả ba
        const ds = [tu(50, 22, true), tu(68, 45), tu(38, 72)];
        const vt = chonChoCat(k, 1.5, { x: 50, y: 55 }, ds);
        expect(vt.x).toBe(50);
        // Từ chính cách mép trên đúng lề 72px, cây ở trong khung, ghế nằm hẳn dưới khung (không còn bị mép dưới cắt ngang)
        expect(y(vt, ds[0])).toBe(72);
        expect(y(vt, ds[1])).toBeGreaterThan(48);
        expect(y(vt, ds[1])).toBeLessThan(304 - 48);
        expect(y(vt, ds[2])).toBeGreaterThan(304 + 72);
        // Điểm giữ cũ: ghế nằm sát mép dưới, bị cắt ngang
        expect(y({ x: 50, y: 55 }, ds[2])).toBeGreaterThan(304 - 32);
        expect(y({ x: 50, y: 55 }, ds[2])).toBeLessThan(304);
    });

    it('lề đầy đủ không chứa nổi mọi vật: co lề, không dưới 36px, để hiện đủ các từ; lấy lề lớn nhất còn vừa (người dùng 26/12)', () => {
        // Từ chính 50, vật kia 80: cách nhau 196px. Lề 72 và 48 thì cần 316px mà khung chỉ 304: co còn 63 và 45
        const ds = [tu(50, 50, true), tu(50, 80)];
        const vt = chonChoCat(k, 1.5, { x: 50, y: 50 }, ds);
        expect([y(vt, ds[0]), y(vt, ds[1])]).toEqual([63, 304 - 45]);
        // Ba vật trải 222px: hai vật ngoài cùng co lề từ 48 còn 41, từ chính ở giữa không bị ép
        const ba = [tu(50, 50, true), tu(30, 33), tu(70, 67)];
        const vt2 = chonChoCat(k, 1.5, { x: 50, y: 50 }, ba);
        expect(ba.map((d) => y(vt2, d))).toEqual([152, 41, 304 - 41]);
        // Trải 248px: co hết cỡ (36 và 36) vẫn không nổi. Chịu bỏ một vật, vật còn lại giữ lề đầy đủ 48px
        const rong = [tu(50, 50, true), tu(30, 31), tu(70, 69)];
        const vt3 = chonChoCat(k, 1.5, { x: 50, y: 50 }, rong);
        expect(rong.map((d) => y(vt3, d))).toEqual([172, 48, 296]);
    });

    it('vật không chứa nổi dù đã co lề: đẩy hẳn ra ngoài khung khi còn chỗ; không còn chỗ thì thôi, nhóm vật đã chọn vẫn giữ đủ lề', () => {
        // Từ chính 40, vật kia 80: cách nhau 261px, khung 304 trừ hai lề nhỏ nhất (36 và 36) chỉ còn 232 nên không chứa nổi cả hai.
        // Từ chính còn dời được nên vật kia bị đẩy ra ngoài, cách mép dưới đúng 72px
        const ds = [tu(50, 40, true), tu(50, 80)];
        const vt = chonChoCat(k, 1.5, { x: 50, y: 50 }, ds);
        expect([y(vt, ds[0]), y(vt, ds[1])]).toEqual([115, 304 + 72]);
        // Vật kia ở 68: cách từ chính 118px, chứa được cả hai, không đẩy ai; vật kia cách mép dưới đúng lề 48px
        const gan = [tu(50, 50, true), tu(50, 68)];
        const vt2 = chonChoCat(k, 1.5, { x: 50, y: 50 }, gan);
        expect(y(vt2, gan[0])).toBeGreaterThanOrEqual(72);
        expect(y(vt2, gan[1])).toBe(304 - 48);
        // Hai vật kẹp hai bên từ chính, mỗi bên cách 150px: co lề hết cỡ vẫn không chứa nổi cả ba. Khung chứa từ chính với một trong
        // hai, vật còn lại bị đẩy ra ngoài
        const kep = [tu(50, 50, true), tu(50, 27), tu(50, 73)];
        const vt3 = chonChoCat(k, 1.5, { x: 50, y: 50 }, kep);
        expect(kep.map((d) => y(vt3, d))).toEqual([226, 75, 304 + 72]);
    });

    it('nhiều cách cùng chứa chừng ấy vật: chọn cách gần điểm giữ nhất; vật kia không đẩy xa thêm được thì chỉ nằm ngoài khung', () => {
        const ds = [tu(50, 50, true), tu(20, 30), tu(80, 70)];
        // Khung chỉ chứa được từ chính kèm một trong hai vật còn lại; phần nhìn thấy dời vừa đủ từ chỗ điểm giữ muốn
        const tren = chonChoCat(k, 1.5, { x: 50, y: 20 }, ds);
        expect([y(tren, ds[0]), y(tren, ds[1])]).toEqual([304 - 72, 101]);
        expect(y(tren, ds[2])).toBeGreaterThan(304);
        const duoi = chonChoCat(k, 1.5, { x: 50, y: 80 }, ds);
        expect([y(duoi, ds[0]), y(duoi, ds[2])]).toEqual([72, 203]);
        expect(y(duoi, ds[1])).toBeLessThan(0);
    });

    it('ảnh hiện to hơn (khung 1280 × 397): vật bị loại được đẩy xa hơn, tới 11% chiều cao ảnh, để phần trên của nó không ló ở mép khung', () => {
        // Ảnh sương sớm với vị trí từ của ngày 25/12 (ghế ở 80, khung không chứa nổi cả ba): ảnh cao 853, 11% là 94px. Với 72px
        // lưng ghế vẫn ló chừng 8px ở mép dưới
        const k2 = { rong: 1280, cao: 397 };
        const y2 = (vt: { x: number; y: number }, d: { x: number; y: number }) => Math.round(diemTrongKhung(k2, 1.5, vt, d).y);
        const ds = [tu(22, 47, true), tu(73, 38), tu(70, 80)];
        const vt = chonChoCat(k2, 1.5, { x: 50, y: 55 }, ds);
        expect(ds.map((d) => y2(vt, d))).toEqual([209, 132, 397 + 94]);
        // Không đủ chỗ cho 11% (từ chính sát mép trên của ảnh): đẩy xa hết mức còn dời được, ở đây 89px
        const chat = [tu(50, 18, true), tu(50, 57)];
        const vt2 = chonChoCat(k2, 1.5, { x: 50, y: 50 }, chat);
        expect(vt2.y).toBe(0);
        expect(chat.map((d) => y2(vt2, d))).toEqual([154, 397 + 89]);
        // Dời hết mức vẫn chưa được một lề rưỡi (72px): để yên, vật kia nằm ngay dưới mép khung
        const sat = [tu(50, 12, true), tu(50, 54)];
        const vt3 = chonChoCat(k2, 1.5, { x: 50, y: 50 }, sat);
        expect(sat.map((d) => y2(vt3, d))).toEqual([72, 430]);
    });

    it('màn rất rộng (khung 1920 × 420, ảnh cao 1280): khoảng đẩy không quá một phần tư khung, để bố cục không lệch xa điểm giữ', () => {
        const k3 = { rong: 1920, cao: 420 };
        const y3 = (vt: { x: number; y: number }, d: { x: number; y: number }) => Math.round(diemTrongKhung(k3, 1.5, vt, d).y);
        const ds = [tu(50, 40, true), tu(50, 75)];
        // 11% của 1280 là 141px, một phần tư khung là 105px: vật kia cách mép dưới 105px
        const vt = chonChoCat(k3, 1.5, { x: 50, y: 60 }, ds);
        expect(ds.map((d) => y3(vt, d))).toEqual([77, 420 + 105]);
        // Điểm giữ vốn đã để vật kia xa hơn thế: không dời
        expect(chonChoCat(k3, 1.5, { x: 50, y: 45 }, ds)).toEqual({ x: 50, y: 45 });
    });

    it('vật sát mép ảnh: không đòi lề vượt ra ngoài ảnh; không có từ: theo điểm giữ; khung cùng tỉ lệ ảnh: không đổi', () => {
        const sat = chonChoCat(k, 1.5, { x: 50, y: 50 }, [tu(50, 3, true)]);
        expect(sat.y).toBe(0);
        expect(chonChoCat(k, 1.5, { x: 40, y: 30 }, [])).toEqual({ x: 40, y: 30 });
        expect(chonChoCat({ rong: 600, cao: 400 }, 1.5, { x: 40, y: 30 }, [tu(90, 90, true)])).toEqual({ x: 40, y: 30 });
    });

    it('khung đứng cắt hai bên: dời theo chiều ngang; khung thấp: lề không quá 30% khung', () => {
        // Khung rộng 200: lề của từ chính là 60px (30%), không phải 72
        const dung = { rong: 200, cao: 400 };
        const vt = chonChoCat(dung, 1.5, { x: 50, y: 50 }, [tu(15, 50, true)]);
        expect(Math.round(diemTrongKhung(dung, 1.5, vt, { x: 15, y: 50 }).x)).toBe(60);
        const thap = { rong: 980, cao: 80 };
        expect(Math.round(diemTrongKhung(thap, 1.5, chonChoCat(thap, 1.5, { x: 50, y: 50 }, [tu(50, 30, true), tu(50, 34)]), { x: 50, y: 30 }).y)).toBe(24);
    });

    it('không có từ nào đánh dấu chính: từ đầu tiên là chính; lề truyền vào thay lề mặc định', () => {
        const ds = [tu(50, 80), tu(50, 10)];
        expect(y(chonChoCat(k, 1.5, { x: 50, y: 50 }, ds), ds[0])).toBe(304 - 72);
        // Lề 60: từ chính cần 90px
        expect(y(chonChoCat(k, 1.5, { x: 50, y: 50 }, ds, 60), ds[0])).toBe(304 - 90);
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
    it('đợt 27i: nhãn sau nhích tới chỗ trống gần nhất, không quá 72px', () => {
        // Hai nhãn đã xếp chồng dọc, nhãn thứ ba ở giữa: lên trên nhãn đầu là đi 69px
        const cao = { rong: 130, cao: 400 };
        expect(xepNhan(cao, [n(65, 177), n(65, 223), n(65, 200)])).toEqual([{ x: 65, y: 177 }, { x: 65, y: 223 }, { x: 65, y: 131 }]);
    });
    it('26/12: nhãn không còn chỗ trong 72px thì dàn mọi nhãn theo chiều dọc, mỗi nhãn nhích một ít, thay vì ẩn một nhãn', () => {
        // Ba nhãn đã xếp chồng dọc, nhãn thứ tư trùng nhãn thứ hai: đặt lần lượt thì nó phải đi 92px (ẩn). Dàn ra thì cả bốn có chỗ
        const cao = { rong: 130, cao: 400 };
        const ds = [n(65, 154), n(65, 200), n(65, 246), n(65, 200)];
        const kq = xepNhan(cao, ds);
        expect(kq.every((c) => c !== null)).toBe(true);
        const ys = kq.map((c) => c?.y ?? 0);
        // Thứ tự trên dưới theo vật (hai nhãn cùng vật: nhãn đứng trước ở trên), hai nhãn kề nhau cách đúng 46px (cao 40, hở 6)
        expect([ys[0] < ys[1], ys[1] < ys[3], ys[3] < ys[2]]).toEqual([true, true, true]);
        expect([ys[1] - ys[0], ys[3] - ys[1], ys[2] - ys[3]].every((d) => d >= 45.5)).toBe(true);
        expect(ys.every((yy, i) => Math.abs(yy - ds[i].y) <= 72)).toBe(true);
        // Ảnh nhỏ trên điện thoại (350 × 233): ba nhãn rộng chen nhau quanh giữa ảnh đều có chỗ
        const nho = { rong: 350, cao: 233 };
        const ba = [n(122, 158, 141, 44), n(210, 126, 157, 44), n(224, 184, 157, 44)];
        const kq2 = xepNhan(nho, ba);
        expect(kq2.every((c) => c !== null)).toBe(true);
        expect(kq2.every((c, i) => c !== null && Math.hypot(c.x - Math.min(Math.max(ba[i].x, ba[i].w / 2 + 10), 350 - ba[i].w / 2 - 10), c.y - ba[i].y) <= 72)).toBe(true);
        // Khung quá thấp cho hai nhãn chồng dọc: dàn cũng không được, nhãn sau ẩn như trước
        expect(xepNhan({ rong: 400, cao: 70 }, [n(200, 35), n(210, 35)])).toEqual([{ x: 200, y: 35 }, null]);
    });
});

// 26/12: `x`, `y` của từ là tâm vật, `label` là chỗ đứng của mép nhãn gần vật. Vật có `label` là nhân vật của ảnh, không nhãn nào che nó.
describe('xepNhan với nhân vật của ảnh (vat)', () => {
    const k = { rong: 400, cao: 200 };
    /** Nhãn 100 × 40 muốn đứng ở (x, y), cạnh nhân vật ở (vx, vy), mép nhãn cách tâm nhân vật `cach`. */
    const v = (x: number, y: number, vx: number, vy: number, cach = 20) => ({ x, y, w: 100, h: 40, vat: { x: vx, y: vy, cach } });

    it('đủ chỗ thì đứng đúng chỗ muốn; hết chỗ bên đó thì sang phía gần nhất còn trống quanh vật, không đè lên vật', () => {
        expect(xepNhan(k, [v(170, 100, 100, 100)])).toEqual([{ x: 170, y: 100 }]);
        // Vật ở 350, nhãn muốn đứng bên phải (420) nhưng khung chỉ tới 400: đẩy vào thì che vật, nên lên trên vật, sát mép phải
        expect(xepNhan(k, [v(420, 100, 350, 100)])).toEqual([{ x: 340, y: 60 }]);
        // Trên cũng hết chỗ: xuống dưới
        expect(xepNhan(k, [v(420, 40, 350, 40)])).toEqual([{ x: 340, y: 80 }]);
    });
    it('vật rộng mà hết chỗ bên phải: sang bên trái, vì `cach` đo theo bề ngang, lên trên đúng chừng đó thì nhãn lơ lửng xa vật', () => {
        const to = { rong: 400, cao: 260 };
        expect(xepNhan(to, [v(360, 130, 250, 130, 60)])).toEqual([{ x: 140, y: 130 }]);
        // Vật nhỏ ở cùng chỗ: lên trên vẫn sát vật nên gần hơn sang trái
        expect(xepNhan(to, [v(380, 130, 310, 130, 20)])).toEqual([{ x: 340, y: 90 }]);
    });
    it('nhãn của từ khác nhường nhân vật: chọn cách mà các nhãn nhích ít nhất, nhãn cạnh nhân vật trượt dọc theo cạnh vật cho nhãn kia có chỗ', () => {
        // Ô không được che là 26px quanh tâm nhân vật (100, 100). Nhãn thứ hai muốn đứng ở (110, 110): xuống 135 là vừa qua ô đó; nhãn
        // của nhân vật nhích lên 20px, vẫn ngay bên phải vật
        expect(xepNhan(k, [v(170, 100, 100, 100), { x: 110, y: 110, w: 100, h: 40 }])).toEqual([{ x: 170, y: 80 }, { x: 110, y: 135 }]);
    });
    it('nhãn đứng trên vật không bị đẩy khỏi vật của nó khi nhãn của nhân vật còn phía khác để đứng', () => {
        // Nhân vật ở (330, 60), nhãn muốn đứng bên phải nhưng hết khung. Xuống dưới thì đẩy nhãn kia (330, 110) rời vật; bên trái trống
        const kq = xepNhan(k, [v(400, 60, 330, 60), { x: 330, y: 110, w: 100, h: 40 }]);
        expect(kq).toEqual([{ x: 260, y: 60 }, { x: 330, y: 110 }]);
    });
    it('nhân vật ở ngoài mép khung nhưng còn ló vào: vẫn có nhãn; ra hẳn ngoài khung thì ẩn', () => {
        expect(xepNhan(k, [v(200, 160, 200, 215, 35)])).toEqual([{ x: 200, y: 160 }]);
        expect(xepNhan(k, [v(200, 160, 200, 240, 35)])).toEqual([null]);
    });
    it('nhãn đang ẩn (rộng 0) không chiếm chỗ, nhưng nhân vật của nó vẫn không bị nhãn khác che', () => {
        const an = { ...v(170, 100, 100, 100), w: 0 };
        const kq = xepNhan(k, [{ x: 100, y: 100, w: 100, h: 40 }, an]);
        expect(kq[1]).toBeNull();
        expect(kq[0]).toEqual({ x: 100, y: 65 });
    });
    it('khung chật tới mức không cách nào tránh được: vẫn hiện nhãn, chấp nhận che một phần', () => {
        expect(xepNhan({ rong: 130, cao: 62 }, [v(65, 31, 65, 31)])).toEqual([{ x: 65, y: 31 }]);
    });
});

describe('datNhan: chỗ cắt ảnh và chỗ của mọi nhãn', () => {
    const giua = { x: 50, y: 50 };
    const co = (...rong: number[]) => rong.map((w) => ({ w, h: 44 }));
    const k = { rong: 600, cao: 400 }; // ảnh 3:2 nguyên khung

    it('từ không có label (null, hay dữ liệu cũ không có khoá này): nhãn đứng ngay trên vật', () => {
        const kq = datNhan(k, 1.5, giua, [{ x: 50, y: 40, label: null, main: true }, { x: 20, y: 70 }], co(120, 100), false);
        expect(kq).toEqual({ anh: giua, cho: [{ x: 300, y: 160 }, { x: 120, y: 280 }] });
    });
    it('có label: mép gần vật của nhãn ở đúng label, nhãn dài hay ngắn đều toả ra phía xa vật; bốn phía như nhau', () => {
        const dat = (label: { x: number; y: number }, w: number) => datNhan(k, 1.5, giua, [{ x: 50, y: 40, label, main: true }], co(w), false).cho[0];
        // Vật ở (300, 160). Bên phải: mép trái của nhãn ở 56% (336px)
        expect(dat({ x: 56, y: 40 }, 120)).toEqual({ x: 336 + 60, y: 160 });
        expect(dat({ x: 56, y: 40 }, 200)).toEqual({ x: 336 + 100, y: 160 });
        expect(dat({ x: 44, y: 42 }, 120)).toEqual({ x: 264 - 60, y: 168 });
        // Lệch theo chiều dọc nhiều hơn: nhãn ở trên, ở dưới vật
        expect(dat({ x: 50, y: 30 }, 120)).toEqual({ x: 300, y: 120 - 22 });
        expect(dat({ x: 52, y: 50 }, 120)).toEqual({ x: 312, y: 200 + 22 });
    });
    it('cùng một label: ảnh nhỏ trên điện thoại hết chỗ bên phải thì nhãn lên trên vật, không đè lên vật', () => {
        const tu = [{ x: 78, y: 38, label: { x: 84, y: 38 }, main: true }];
        const to = datNhan({ rong: 620, cao: 620 / 1.5 }, 1.5, giua, tu, co(80), false).cho[0];
        expect([Math.round(to?.x ?? 0), Math.round(to?.y ?? 0)]).toEqual([Math.round(620 * 0.84 + 40), Math.round((620 / 1.5) * 0.38)]);
        const nho = datNhan({ rong: 350, cao: 350 / 1.5 }, 1.5, giua, tu, co(96), false).cho[0];
        // Vật ở (273, 88,7), mép nhãn cách tâm vật 21px như bên phải
        expect(nho?.x).toBe(292);
        expect(nho?.y).toBeCloseTo(88.667 - 21 - 22, 2);
    });
    it('cat: ảnh phủ khung dẹt thì cắt sao cho cả nhãn nằm trọn trong khung; vật ngoài khung thì ẩn nhãn', () => {
        // Khung 1200 × 300, ảnh cao 800. Mặt trời ở 60%, nhãn đứng dưới nó: mép trên của nhãn ở 68% (544px), tâm nhãn 566px
        const dai = { rong: 1200, cao: 300 };
        const kq = datNhan(dai, 1.5, { x: 50, y: 20 }, [{ x: 50, y: 60, label: { x: 50, y: 68 }, main: true }, { x: 20, y: 5 }], co(120, 100), true);
        const tam = kq.cho[0];
        expect(kq.anh.x).toBe(50);
        // Điểm giữ ở phía trên ảnh: khung dời xuống vừa đủ để tâm nhãn cách mép dưới một lề rưỡi (72px)
        expect(tam?.y).toBeCloseTo(300 - 72, 5);
        expect(kq.cho[1]).toBeNull();
    });
    it('nhãn cạnh nhân vật chọn chỗ trước, từ chính đứng trên vật nhích vài px cho nó (ảnh nhà gỗ giữa đồng hoa, màn 1024px)', () => {
        const tu = [{ x: 66, y: 68, main: true }, { x: 26, y: 64, label: { x: 40, y: 61 } }, { x: 44, y: 46 }];
        const kq = datNhan({ rong: 1024, cao: 317 }, 1.5, { x: 50, y: 65 }, tu, co(205, 181, 167), true);
        // Nhà gỗ rộng: nhãn của nó ở nguyên bên phải nhà, không bay lên trời; nhãn hoa nhích chưa tới 5px
        expect(kq.cho[1]?.x).toBeCloseTo(1024 * 0.4 + 181 / 2, 5);
        expect(Math.abs((kq.cho[0]?.x ?? 0) - 1024 * 0.66)).toBeLessThan(5);
        expect((kq.cho[0]?.y ?? 0) - (kq.cho[1]?.y ?? 0)).toBeCloseTo(50, 5);
        expect(kq.cho[2]).not.toBeNull();
    });
    it('không từ nào đánh dấu chính thì từ đầu tiên được đặt trước; kết quả theo đúng thứ tự của các từ', () => {
        const kq = datNhan(k, 1.5, giua, [{ x: 50, y: 50 }, { x: 51, y: 52, main: true }], co(100, 100), false);
        expect(kq.cho[1]).toEqual({ x: 306, y: 208 });
        expect(kq.cho[0]?.y).toBe(208 - 50);
        const kq2 = datNhan(k, 1.5, giua, [{ x: 50, y: 50 }, { x: 51, y: 52 }], co(100, 100), false);
        expect(kq2.cho[0]).toEqual({ x: 300, y: 200 });
        expect(kq2.cho[1]?.y).toBe(200 + 50);
    });
});
