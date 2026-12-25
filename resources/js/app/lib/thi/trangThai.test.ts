// Đề thi thử đợt 26: trạng thái của bài đang làm ở chế độ thi (đồng hồ theo phần thi, thân các lượt nộp, lưu tạm ở máy).
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DE_THI, deThiMau, luotThi } from '../../../test/deThiGia';
import {
    baiMoi,
    batDauPhanThi,
    boBai,
    canBao5,
    canTuCham,
    choVao,
    chuaLam,
    coBai,
    conLai,
    daLam,
    daLamPhan,
    dangChoAi,
    datBai,
    diemXemTruoc,
    docKetQua,
    duocVao,
    giuBanGhi,
    hetPhanThi,
    ketQuaGanNhat,
    layBai,
    layBanGhi,
    luuKetQua,
    moLai,
    ngheBai,
    nhanKetQua,
    quenHetChoTest,
    soOTuCham,
    suaBai,
    thanNopCuoi,
    thanNopPhanThi,
    thanPhanMay,
    thoiVao,
    toiPhanThiKe,
    type BaiThi,
} from './trangThai';

const thi = deThiMau();
const BAY = 1_800_000_000_000;
const bai = (doi: Partial<BaiThi> = {}): BaiThi => ({ ...baiMoi(thi, 40), ...doi });
const TU_NHIEU = 'Sehr geehrte Damen und Herren, ich möchte Volleyball spielen.';

beforeEach(() => {
    quenHetChoTest();
});

describe('bài mới và chuyển phần thi', () => {
    it('bài mới đứng ở tấm đầu của phần thi thứ nhất, chưa có đồng hồ nào chạy', () => {
        expect(baiMoi(thi, 40)).toMatchObject({ v: 1, de: 9, luot: 40, man: 'vao', mo: 0, pi: 0, nop: [], choGui: [], het: {}, hetDe: null, boNghe: false });
    });

    it('bỏ phần Nghe (máy không có giọng Đức): phần Nghe coi như đã nộp, các phần của nó chờ gửi, bắt đầu từ phần thi sau', () => {
        expect(baiMoi(thi, 40, true)).toMatchObject({ mo: 1, pi: 1, nop: [0], choGui: [1], boNghe: true, man: 'vao' });
    });

    it('toiPhanThiKe đưa tới phần thi chưa nộp đầu tiên; hết phần thi thì giữ nguyên chỗ', () => {
        expect(toiPhanThiKe(bai({ nop: [0, 1], man: 'lam' }), thi)).toMatchObject({ mo: 2, pi: 2, man: 'vao' });
        const het = bai({ nop: [0, 1, 2, 3], mo: 3, pi: 4, man: 'lam' });
        expect(toiPhanThiKe(het, thi)).toBe(het);
        expect(hetPhanThi(het, thi)).toBe(true);
        expect(hetPhanThi(bai({ nop: [0, 2, 3] }), thi)).toBe(false);
    });
});

describe('đồng hồ', () => {
    it('bấm Bắt đầu phần: đồng hồ của phần thi chạy từ lúc đó; bấm lần nữa (mở lại) không đặt lại giờ', () => {
        const b = batDauPhanThi(bai(), thi, BAY);
        expect(b).toMatchObject({ man: 'lam', pi: 0, het: { 0: BAY + 20 * 60_000 }, hetDe: null });
        expect(batDauPhanThi({ ...b, man: 'vao' }, thi, BAY + 99_000).het).toEqual({ 0: BAY + 20 * 60_000 });
    });

    it('giây còn lại tính theo lúc hết giờ: vắng mặt bao lâu thì bị trừ bấy nhiêu, quá giờ thì 0; chưa bắt đầu thì null', () => {
        const b = batDauPhanThi(bai(), thi, BAY);
        expect(conLai(bai(), thi, BAY)).toBeNull();
        expect(conLai(b, thi, BAY)).toBe(1200);
        expect(conLai(b, thi, BAY + 500)).toBe(1200);
        expect(conLai(b, thi, BAY + 7 * 60_000 + 1)).toBe(780);
        expect(conLai(b, thi, BAY + 25 * 60_000)).toBe(0);
    });

    it('đề không có đồng hồ riêng cho phần thi: một đồng hồ cho cả đề, chạy từ phần thi đầu và không đặt lại ở phần sau', () => {
        const mot = deThiMau({ ...DE_THI, format: undefined });
        const b = batDauPhanThi(baiMoi(mot, 40), mot, BAY);
        expect(b).toMatchObject({ het: {}, hetDe: BAY + 80 * 60_000 });
        const sau = batDauPhanThi({ ...b, mo: 1, nop: [0], man: 'vao' }, mot, BAY + 600_000);
        expect(sau.hetDe).toBe(BAY + 80 * 60_000);
        expect(conLai(sau, mot, BAY + 600_000)).toBe(70 * 60);
    });

    it('báo "còn 5 phút" đúng một lần cho mỗi phần thi, không báo khi đã hết giờ hay đồng hồ chưa chạy', () => {
        const b = bai({ man: 'lam' });
        expect(canBao5(b, 301)).toBe(false);
        expect(canBao5(b, 300)).toBe(true);
        expect(canBao5(b, 1)).toBe(true);
        expect(canBao5(b, 0)).toBe(false);
        expect(canBao5(b, null)).toBe(false);
        expect(canBao5({ ...b, bao5: [0] }, 200)).toBe(false);
        expect(canBao5({ ...b, bao5: [0], mo: 1 }, 200)).toBe(true);
    });
});

describe('đã làm, chưa làm', () => {
    it('Nghe, Đọc đếm theo câu; Viết, Nói mỗi Teil một việc', () => {
        const b = bai({ tl: { 1: { 111: 'Äpfel.' }, 3: { name: 'Rossi' }, 4: { text: TU_NHIEU } }, ghi: { 5: 12 } });
        expect(daLam(b, thi, 0)).toEqual({ xong: 1, tong: 2 });
        expect(daLam(b, thi, 1)).toEqual({ xong: 0, tong: 2 });
        // Biểu mẫu mới điền một trong hai ô: chưa xong
        expect(daLam(b, thi, 2)).toEqual({ xong: 1, tong: 2 });
        expect(daLam(b, thi, 3)).toEqual({ xong: 1, tong: 1 });
        expect(chuaLam(b, thi, 0)).toEqual({ cau: [2], teil: [] });
        expect(chuaLam(b, thi, 2)).toEqual({ cau: [], teil: ['Teil 1'] });
        expect(chuaLam(b, thi, 3)).toEqual({ cau: [], teil: [] });
    });

    it('chữ toàn dấu cách không tính là đã làm; phần Nói: có bản ghi và app nghe được, hoặc đã bấm "Tôi đã nói xong"', () => {
        expect(daLamPhan(bai({ tl: { 4: { text: '   ' } } }), thi.phan[3])).toBe(false);
        expect(daLamPhan(bai({ tl: { 3: { name: 'Rossi', ort: ' ' } } }), thi.phan[2])).toBe(false);
        expect(daLamPhan(bai({ tl: { 3: { name: 'Rossi', ort: 'Köln' } } }), thi.phan[2])).toBe(true);
        expect(daLamPhan(bai(), thi.phan[4])).toBe(false);
        expect(daLamPhan(bai({ ghi: { 5: 9 } }), thi.phan[4])).toBe(true);
        expect(daLamPhan(bai({ ghi: { 5: 9 }, im: [5] }), thi.phan[4])).toBe(false);
        expect(daLamPhan(bai({ noiXong: [5] }), thi.phan[4])).toBe(true);
    });
});

describe('thân các lượt nộp', () => {
    it('phần chấm máy: chỉ gửi câu đã trả lời và ô đã điền (cắt khoảng trắng, tối đa 200 ký tự); phần tự do không có thân', () => {
        const b = bai({ tl: { 1: { 111: 'Äpfel.', 112: '' }, 3: { name: '  Rossi ', ort: 'x'.repeat(250) } } });
        expect(thanPhanMay(b, thi.phan[0])).toEqual({ part: 1, answers: [{ question_id: 111, choice: 'Äpfel.' }] });
        expect(thanPhanMay(bai(), thi.phan[1])).toEqual({ part: 2, answers: [] });
        expect(thanPhanMay(b, thi.phan[2])).toEqual({ part: 3, fields: { name: 'Rossi', ort: 'x'.repeat(200) } });
        expect(thanPhanMay(b, thi.phan[3])).toBeNull();
        expect(thanPhanMay(b, thi.phan[4])).toBeNull();
    });

    it('nộp một phần thi: các phần chấm máy của nó, kèm phần còn chờ gửi từ trước; phần đã có kết quả thì thôi', () => {
        expect(thanNopPhanThi(bai({ mo: 2 }), thi, 2).map((x) => x.part)).toEqual([3]);
        expect(thanNopPhanThi(bai({ mo: 1, choGui: [1] }), thi, 1).map((x) => x.part)).toEqual([1, 2]);
        const daCo = bai({ mo: 1, choGui: [1], kq: { 1: { recorded: true, score: 3, points: 6, review: [] } } });
        expect(thanNopPhanThi(daCo, thi, 1).map((x) => x.part)).toEqual([2]);
        // Phần Nói không có phần chấm máy nào
        expect(thanNopPhanThi(bai({ mo: 3 }), thi, 3)).toEqual([]);
    });

    it('lượt nộp cuối: phần tự do AI chưa ghi điểm (có tự chấm đủ ô thì kèm, không thì 0 điểm), cùng các phần chấm máy chưa có kết quả', () => {
        const b = bai({
            tl: { 4: { text: TU_NHIEU } },
            ghi: { 5: 10 },
            kq: { 1: { recorded: true, score: 3, points: 6, review: [] }, 2: { recorded: true, score: 2, points: 4, review: [] } },
            tc: { 4: { y: [true, false], nn: 2 }, 5: { y: [true], nn: 1 } },
        });
        expect(thanNopCuoi(b, thi)).toEqual([
            { part: 3, fields: {} },
            { part: 4, self: { done: [true, false], language: 2 } },
            // Số ô tự chấm không khớp số ý của đề: không gửi tự chấm
            { part: 5 },
        ]);
        expect(thanNopCuoi({ ...b, ai: { 4: 'xong', 5: 'loi' }, tc: { 5: { y: [true, true], nn: 0 } } }, thi)).toEqual([{ part: 3, fields: {} }, { part: 5, self: { done: [true, true], language: 0 } }]);
        // Không có bài thì không gửi tự chấm dù có ô đã đánh dấu
        expect(thanNopCuoi(bai({ tc: { 4: { y: [true, true], nn: 2 } } }), thi).find((x) => x.part === 4)).toEqual({ part: 4 });
    });

    it('nhận kết quả: ghi kết quả từng phần, bỏ chúng khỏi hàng chờ gửi', () => {
        const sau = nhanKetQua(bai({ choGui: [1, 2, 3] }), { 1: { recorded: true, score: 3, points: 6, review: [] }, 3: { recorded: false, score: 4, points: 4, review: [] } });
        expect(sau.choGui).toEqual([2]);
        expect(Object.keys(sau.kq)).toEqual(['1', '3']);
    });
});

describe('AI chấm và tự chấm', () => {
    it('có bài để chấm: viết tự do có chữ, nói có bản ghi; biểu mẫu, Đọc, Nghe thì không', () => {
        const b = bai({ tl: { 1: { 111: 'x' }, 3: { name: 'a', ort: 'b' }, 4: { text: TU_NHIEU } }, ghi: { 5: 8 } });
        expect(thi.phan.map((p) => coBai(b, p))).toEqual([false, false, false, true, true]);
        expect(coBai(bai(), thi.phan[3])).toBe(false);
    });

    it('phải tự chấm: phần tự do có bài mà AI không chấm (lỗi hoặc chưa gửi); đang chờ AI, AI chấm xong, đã có kết quả thì không', () => {
        const b = bai({ tl: { 4: { text: TU_NHIEU } }, ghi: { 5: 8 } });
        expect(canTuCham(b, thi)).toEqual([3, 4]);
        expect(canTuCham({ ...b, ai: { 4: 'xong', 5: 'loi' } }, thi)).toEqual([4]);
        expect(canTuCham({ ...b, ai: { 4: 'cho', 5: 'cho' } }, thi)).toEqual([]);
        expect(canTuCham({ ...b, kq: { 5: { recorded: true, score: 0, points: 6, review: null } } }, thi)).toEqual([3]);
        expect(canTuCham(bai(), thi)).toEqual([]);
        expect(dangChoAi({ ...b, ai: { 4: 'cho', 5: 'xong' } })).toEqual([4]);
    });

    it('điểm xem trước theo công thức của máy chủ; số ô tự chấm bằng số ý của đề', () => {
        expect(thi.phan.map(soOTuCham)).toEqual([0, 0, 0, 2, 2]);
        expect(diemXemTruoc(thi.phan[3], { y: [true, true], nn: 2 })).toBe(10);
        expect(diemXemTruoc(thi.phan[3], { y: [true, false], nn: 1 })).toBe(4);
        expect(diemXemTruoc(thi.phan[3], { y: [false, false], nn: 2 })).toBe(0);
        expect(diemXemTruoc(thi.phan[3], undefined)).toBe(0);
    });
});

describe('lưu tạm ở máy', () => {
    it('ghi rồi đọc lại; mở lại sau khi tải trang thì bài nghe đang phát dở về trạng thái chờ ở đúng đoạn đó', () => {
        const b = datBai(bai({ man: 'lam', nghe: { 1: { tt: 'dang', i: 1, l: 2 } }, tl: { 1: { 111: 'Äpfel.' } } }));
        expect(layBai(9)).toBe(b);
        quenHetChoTest();
        expect(layBai(9)).toMatchObject({ luot: 40, man: 'lam', nghe: { 1: { tt: 'cho', i: 1, l: 2 } }, tl: { 1: { 111: 'Äpfel.' } } });
        expect(moLai(bai({ nghe: { 1: { tt: 'xong', i: 2, l: 1 } } })).nghe[1].tt).toBe('xong');
    });

    it('bài hỏng, bài của đề khác, bản lưu khác phiên bản: coi như không có', () => {
        expect(layBai(9)).toBeNull();
        window.localStorage.setItem('lb.thi.9', '{hỏng');
        expect(layBai(9)).toBeNull();
        window.localStorage.setItem('lb.thi.9', JSON.stringify({ ...bai(), de: 8 }));
        expect(layBai(9)).toBeNull();
        window.localStorage.setItem('lb.thi.9', JSON.stringify({ ...bai(), v: 2 }));
        expect(layBai(9)).toBeNull();
        window.localStorage.setItem('lb.thi.9', JSON.stringify({ v: 1, de: 9, luot: 40 }));
        expect(layBai(9)).toBeNull();
    });

    it('suaBai chỉ sửa bài của đúng lượt; boBai xoá cả ở máy; người theo dõi được báo mỗi lần đổi', () => {
        datBai(bai());
        const nghe = vi.fn();
        const thoi = ngheBai(nghe);
        expect(suaBai(9, 41, (b) => ({ ...b, pi: 3 }))).toBeNull();
        expect(layBai(9)?.pi).toBe(0);
        expect(suaBai(9, 40, (b) => ({ ...b, pi: 3 }))?.pi).toBe(3);
        expect(nghe).toHaveBeenCalledTimes(1);
        expect(JSON.parse(window.localStorage.getItem('lb.thi.9') ?? '{}').pi).toBe(3);
        thoi();
        suaBai(9, 40, (b) => ({ ...b, pi: 4 }));
        expect(nghe).toHaveBeenCalledTimes(1);

        boBai(9);
        expect(layBai(9)).toBeNull();
        expect(window.localStorage.getItem('lb.thi.9')).toBeNull();
        expect(suaBai(9, 40, (b) => b)).toBeNull();
    });

    it('máy không cho dùng localStorage: vẫn làm được trong lần mở này, chỉ mất khả năng làm tiếp sau khi tải lại', () => {
        const hong = () => {
            throw new Error('bị chặn');
        };
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(hong);
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(hong);
        vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(hong);
        datBai(bai());
        expect(suaBai(9, 40, (b) => ({ ...b, pi: 2 }))?.pi).toBe(2);
        expect(layBai(9)?.pi).toBe(2);
        expect(() => boBai(9)).not.toThrow();
        expect(() => luuKetQua(9, bai(), luotThi({ status: 'done' }))).not.toThrow();
        expect(ketQuaGanNhat(9)).toBeNull();
        quenHetChoTest();
        expect(layBai(9)).toBeNull();
    });

    it('kết quả gần nhất giữ ở máy để xem lại: đúng lượt thì đọc được, lượt khác thì không; bản hỏng thì null', () => {
        const b = bai({ tl: { 1: { 111: 'Äpfel.' } }, chu: { 5: 'Ich heiße Linh.' }, tc: { 4: { y: [true, true], nn: 2 } }, kq: { 1: { recorded: true, score: 3, points: 6, review: [] } }, boNghe: true });
        luuKetQua(9, b, luotThi({ status: 'done' }, { 1: { score: 3 } }));
        expect(ketQuaGanNhat(9)).toMatchObject({ luot: { id: 40, status: 'done' }, tl: b.tl, chu: b.chu, tc: b.tc, kq: b.kq, boNghe: true });
        expect(docKetQua(9, 40)?.luot.id).toBe(40);
        expect(docKetQua(9, 41)).toBeNull();
        expect(ketQuaGanNhat(8)).toBeNull();
        window.localStorage.setItem('lb.thi.kq.9', '"x"');
        expect(ketQuaGanNhat(9)).toBeNull();
    });

    it('cờ vào phòng thi chỉ ở trong bộ nhớ; bản ghi âm giữ theo đề và phần, ghi lại thì thay bản cũ, bỏ bài thì bỏ cả bản ghi', () => {
        expect(duocVao(9)).toBe(false);
        choVao(9);
        expect(duocVao(9)).toBe(true);
        thoiVao(9);
        expect(duocVao(9)).toBe(false);

        let n = 0;
        const tao = vi.fn(() => `blob:${++n}`);
        const thu = vi.fn();
        vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: tao, revokeObjectURL: thu }));
        expect(layBanGhi(9, 5)).toBeNull();
        const a = new Blob(['a']);
        expect(giuBanGhi(9, 5, a)).toBe('blob:1');
        expect(layBanGhi(9, 5)).toEqual({ blob: a, url: 'blob:1' });
        giuBanGhi(9, 5, new Blob(['b']));
        expect(thu).toHaveBeenCalledWith('blob:1');
        expect(layBanGhi(9, 5)?.url).toBe('blob:2');
        giuBanGhi(8, 5, new Blob(['c']));
        boBai(9);
        expect(layBanGhi(9, 5)).toBeNull();
        expect(layBanGhi(8, 5)?.url).toBe('blob:3');
    });
});
