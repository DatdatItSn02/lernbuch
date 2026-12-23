import { describe, expect, it } from 'vitest';
import { capCuaNhom, chuDeTiep, daHocHet, dangHocDo, demMuc, moSan, mucMacDinh, nhanMuc, timMuc } from './cayChuDe';
import type { CayChuDe, ChuDeNho, NhomChuDe } from './noiDung';

const cd = (hoc: number, n = 10, locked = false): ChuDeNho => ({ slug: `s${hoc}-${n}`, name: 'x', icon: null, card_count: n, learned_count: hoc, ...(locked ? { locked: true } : {}) }) as ChuDeNho;
const nhom = (slug: string, ...muc: ChuDeNho[][]): NhomChuDe =>
    ({ slug, name: slug.toUpperCase(), topic_count: 0, card_count: 0, learned_count: 0, parents: muc.map((topics, i) => ({ slug: `${slug}-${i}`, name: `m${i}`, topics })) }) as NhomChuDe;
const cay = (groups: NhomChuDe[], current?: CayChuDe['current']): CayChuDe => ({ collection: { code: 'vocab', name: '' }, topic_count: 0, card_count: 0, levels: [], pos: [], groups, current });

describe('cây chủ đề: đếm và nhãn', () => {
    it('đang học dở, học hết; chủ đề không có từ thì không phải là học hết', () => {
        expect([cd(0), cd(3), cd(10), cd(0, 0)].map((x) => [dangHocDo(x), daHocHet(x)])).toEqual([
            [false, false],
            [true, false],
            [false, true],
            [false, false],
        ]);
    });

    it('số từ của một chương: từ đã học không bao giờ vượt số từ (chủ đề vừa bớt từ)', () => {
        expect(demMuc({ slug: 'p', name: 'p', topics: [cd(4), cd(12, 10), cd(0, 5)] })).toEqual({ daHoc: 14, tong: 25 });
        expect(demMuc({ slug: 'p', name: 'p', topics: [] })).toEqual({ daHoc: 0, tong: 0 });
    });

    it('cấp của nhóm chỉ nhận đúng A1 đến C2', () => {
        expect(['A1', ' B2 ', 'C2', 'A1 · Beginner', 'Wortschatz nach Themen', ''].map((name) => capCuaNhom({ name }))).toEqual([1, 4, 6, null, null, null]);
    });

    it('nhãn: số chương của lộ trình, "+" cho mục từ thêm, còn lại là số thứ tự', () => {
        expect(nhanMuc('lw-k03-im-buero', 7)).toBe('3');
        expect(nhanMuc('lw-k13-reisen', 0)).toBe('13');
        expect(nhanMuc('lw-x-a1', 12)).toBe('+');
        expect(nhanMuc('lw-t05-essen', 4)).toBe('5');
        expect(nhanMuc('banh-va-tiem-banh', 0)).toBe('1');
    });
});

describe('cây chủ đề: chọn chỗ mở sẵn', () => {
    it('chủ đề học tiếp: đang dở trước, rồi chưa học; học hết, bị khoá hay không có từ thì bỏ qua', () => {
        const muc = (topics: ChuDeNho[]) => ({ slug: 'p', name: 'p', topics });
        const [xong, moi, dang] = [cd(10), cd(0), cd(4)];
        expect(chuDeTiep(muc([xong, moi, dang]))).toBe(dang);
        expect(chuDeTiep(muc([xong, moi]))).toBe(moi);
        expect(chuDeTiep(muc([xong]))).toBeNull();
        expect(chuDeTiep(muc([cd(4, 10, true), cd(0, 10, true), cd(0, 0)]))).toBeNull();
        expect(chuDeTiep(muc([]))).toBeNull();
    });

    it('tìm mục theo slug ở mọi nhóm; slug rỗng hay lạ thì null', () => {
        const c = cay([nhom('a1', [cd(0)], [cd(0)]), nhom('a2', [cd(0)])]);
        expect(timMuc(c, 'a1-1')).toEqual({ nhom: c.groups[0], i: 1 });
        expect(timMuc(c, 'a2-0')?.nhom).toBe(c.groups[1]);
        expect([timMuc(c, null), timMuc(c, ''), timMuc(c, 'x')]).toEqual([null, null, null]);
    });

    it('mục mặc định của một nhóm: đang dở, rồi chưa hết, rồi mục đầu', () => {
        expect(mucMacDinh(nhom('a', [cd(10)], [cd(0)], [cd(3)]))).toBe(2);
        expect(mucMacDinh(nhom('a', [cd(10)], [cd(0)], [cd(0)]))).toBe(1);
        expect(mucMacDinh(nhom('a', [cd(10)], [cd(10)]))).toBe(0);
    });

    it('cả trang: theo lộ trình trước hết, kể cả khi nhóm khác đang học dở', () => {
        const [a1, a2] = [nhom('a1', [cd(3)], [cd(0)]), nhom('a2', [cd(0)], [cd(0)])];
        expect(moSan(cay([a1, a2], { group: 'a2', parent: 'a2-1' }))).toEqual({ nhom: a2, i: 1 });
        // Chương của lộ trình chưa có từ: vẫn nhóm đó
        expect(moSan(cay([a1, a2], { group: 'a2', parent: 'khong-co' }))).toEqual({ nhom: a2, i: 0 });
        // Nhóm của lộ trình không có trong cây, hay chưa học lộ trình: theo tiến độ từ vựng
        expect(moSan(cay([a1, a2], { group: 'c9', parent: 'x' }))).toEqual({ nhom: a1, i: 0 });
        expect(moSan(cay([nhom('a1', [cd(10)]), a2]))).toEqual({ nhom: a2, i: 0 });
        expect(moSan(cay([nhom('a1', [cd(10)]), nhom('a2', [cd(10)])]))?.nhom.slug).toBe('a1');
        expect(moSan(cay([]))).toBeNull();
    });
});
