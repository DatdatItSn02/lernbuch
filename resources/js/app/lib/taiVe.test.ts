import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { giaApi, type Tuyen } from '../../test/fakeApi';
import { giaCaches } from '../../test/fakeCaches';
import { datNgonNgu } from '../i18n';
import { cacChuongTai, KHO_TAI, phienBoDaTai, taiChuong, xoaChuongTai, xoaHetChuong, type TienDoChuong } from './taiVe';

// G3 tuần 9, mục tự kiểm 8: tải một chương ngữ pháp (bài và bộ bài) về máy.

const GOC = window.location.origin;
const cau = (id: number, slug: string) => ({ id, kind: 'fill', prompt: `Câu ${id} ____.`, answers: ['x'], set: { slug, title: slug, group: null, note: null } });

function tuyenChuong(them: Record<string, Tuyen> = {}): Record<string, Tuyen> {
    return {
        'GET /api/v1/ngu-phap': () => ({
            json: {
                data: {
                    chapters: [{ code: 'A1-1', level: 'A1', no: 1, name: 'Danh từ' }, { code: 'A1-2', level: 'A1', no: 2, name: 'Động từ' }],
                    lessons: [
                        { slug: 'g-1', title: 'Bài 1', level: 'A1', chapter: 'A1-1', exercises: 1 },
                        { slug: 'g-2', title: 'Bài 2', level: 'A1', chapter: 'A1-1', exercises: 1 },
                        { slug: 'g-3', title: 'Bài 3', level: 'A1', chapter: 'A1-2', exercises: 1 },
                    ],
                },
            },
        }),
        'GET /api/v1/ngu-phap/g-1': () => ({ json: { data: { slug: 'g-1', sets: [{ slug: 'bo-a', title: 'A', count: 2 }] } } }),
        'GET /api/v1/ngu-phap/g-2': () => ({ json: { data: { slug: 'g-2', sets: [{ slug: 'bo-a', title: 'A', count: 2 }, { slug: 'bo-b', title: 'B', count: 3 }] } } }),
        'GET /api/v1/ngu-phap/g-3': () => ({ json: { data: { slug: 'g-3', sets: [{ slug: 'bo-c', title: 'C', count: 1 }] } } }),
        'GET /api/v1/bai-tap/tai/bo-a': () => ({ json: { data: [cau(1, 'bo-a'), cau(2, 'bo-a')] } }),
        'GET /api/v1/bai-tap/tai/bo-b': () => ({ json: { data: [cau(3, 'bo-b'), cau(4, 'bo-b'), cau(5, 'bo-b')] } }),
        'GET /api/v1/bai-tap/tai/bo-c': () => ({ json: { data: [cau(6, 'bo-c')] } }),
        'GET /api/v1/bai-tap': () => ({ json: { data: { sets: [], lessons: [], chapters: [] } } }),
        ...them,
    };
}

let kho: Map<string, Map<string, Response>>;
beforeEach(() => {
    kho = giaCaches();
    localStorage.clear();
});
afterEach(() => {
    vi.unstubAllGlobals();
    datNgonNgu('vi');
});

describe('taiChuong', () => {
    it('gọi đúng các URL, cất đúng khoá, tiến độ tăng dần, ghi mục lục có tiếng', async () => {
        const goi = giaApi(tuyenChuong());
        const tienDo: TienDoChuong[] = [];
        const ch = await taiChuong('A1-1', (t) => tienDo.push(t));

        expect(goi.map((g) => g.url).sort()).toEqual(
            ['/api/v1/bai-tap', '/api/v1/bai-tap/tai/bo-a', '/api/v1/bai-tap/tai/bo-b', '/api/v1/ngu-phap', '/api/v1/ngu-phap/g-1', '/api/v1/ngu-phap/g-2'].sort(),
        );
        expect([...kho.get(KHO_TAI)!.keys()].sort()).toEqual(
            ['/api/v1/bai-tap', '/api/v1/bai-tap/tai/bo-a', '/api/v1/bai-tap/tai/bo-b', '/api/v1/ngu-phap', '/api/v1/ngu-phap/g-1', '/api/v1/ngu-phap/g-2'].map((u) => GOC + u).sort(),
        );
        expect(ch).toMatchObject({ name: 'Danh từ', lessons: ['g-1', 'g-2'], sets: ['bo-a', 'bo-b'], lang: 'vi' });
        expect(cacChuongTai()['A1-1'].sets).toEqual(['bo-a', 'bo-b']);
        const cuoi = tienDo.at(-1)!;
        expect(cuoi.xong).toBe(cuoi.tong);
        expect(tienDo.every((t, i) => i === 0 || t.xong >= tienDo[i - 1].xong)).toBe(true);
    });

    it('một yêu cầu 500: báo lỗi, không ghi mục lục; lần sau tải tiếp được', async () => {
        let hong = true;
        giaApi(tuyenChuong({ 'GET /api/v1/bai-tap/tai/bo-b': () => (hong ? { status: 500, json: {} } : { json: { data: [cau(3, 'bo-b')] } }) }));
        await expect(taiChuong('A1-1')).rejects.toMatchObject({ trangThai: 500 });
        expect(cacChuongTai()).toEqual({});
        hong = false;
        await taiChuong('A1-1');
        expect(Object.keys(cacChuongTai())).toEqual(['A1-1']);
    });

    it('mất mạng: lỗi trangThai 0', async () => {
        vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))));
        await expect(taiChuong('A1-1')).rejects.toMatchObject({ trangThai: 0 });
    });

    it('xoá một chương: giữ danh sách chung và bộ dùng chung khi còn chương khác; xoá hết thì xoá cả kho', async () => {
        giaApi(tuyenChuong({ 'GET /api/v1/ngu-phap/g-3': () => ({ json: { data: { slug: 'g-3', sets: [{ slug: 'bo-a', title: 'A', count: 2 }] } } }) }));
        await taiChuong('A1-1');
        await taiChuong('A1-2');
        await xoaChuongTai('A1-1');
        const con = [...kho.get(KHO_TAI)!.keys()].map((u) => u.slice(GOC.length)).sort();
        expect(con).toEqual(['/api/v1/bai-tap', '/api/v1/bai-tap/tai/bo-a', '/api/v1/ngu-phap', '/api/v1/ngu-phap/g-3']);
        await xoaChuongTai('A1-2');
        expect([...kho.get(KHO_TAI)!.keys()]).toEqual([]);
        await taiChuong('A1-1');
        await xoaHetChuong();
        expect(kho.has(KHO_TAI)).toBe(false);
        expect(cacChuongTai()).toEqual({});
    });
});

describe('phienBoDaTai', () => {
    beforeEach(async () => {
        giaApi(tuyenChuong());
        await taiChuong('A1-1');
    });

    it('theo thứ tự: nối đủ theo thứ tự đã chọn', async () => {
        const ds = await phienBoDaTai(['bo-b', 'bo-a'], 2, true);
        expect(ds!.map((c) => c.id)).toEqual([3, 4, 5, 1, 2]);
    });

    it('không theo thứ tự: đúng n câu, không trùng', async () => {
        const ds = await phienBoDaTai(['bo-a', 'bo-b'], 3, false);
        expect(ds).toHaveLength(3);
        expect(new Set(ds!.map((c) => c.id)).size).toBe(3);
    });

    it('thiếu một bộ: null', async () => {
        expect(await phienBoDaTai(['bo-a', 'bo-c'], 5, false)).toBeNull();
        expect(await phienBoDaTai([], 5, false)).toBeNull();
    });
});
