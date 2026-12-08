// @vitest-environment node
// Cổng beta 1.5: công cụ đo tải tự viết (tools/cong-beta/do_tai.mjs). Phân vị, lịch đến đều, không vượt mức API,
// đếm 429 riêng, dừng sớm khi lỗi; chạy với một máy chủ HTTP giả tại chỗ.
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
// @ts-expect-error file .mjs không có kiểu
import { API_TOI_DA, DUONG_DOC_G5, GHI_MOI_GIAY, chayBac, danhGia, docBac, keHoach, lichDeu, phanVi, tiLeDoc, tomTat } from '../../tools/cong-beta/do_tai.mjs';
// @ts-expect-error file .mjs không có kiểu
import { HopCookie, demChuDe, demLa, khamPha, khamPhaG5, moPhien, timLa } from '../../tools/cong-beta/web.mjs';

type KetQua = { nhom: string; ms: number; status: number };
const IDS = { chuDe: 'banh-mi', the: 7, nguPhap: 'artikel' };

let may: Server | null = null;
afterEach(() => new Promise<void>((xong) => (may ? may.close(() => xong()) : xong())));

async function moMay(xuLy: (req: IncomingMessage, res: ServerResponse) => void): Promise<string> {
    may = createServer(xuLy);
    await new Promise<void>((xong) => may!.listen(0, '127.0.0.1', () => xong()));
    return `http://127.0.0.1:${(may!.address() as AddressInfo).port}`;
}

describe('phanVi', () => {
    it('thứ hạng gần nhất; mảng rỗng là null; không đổi mảng gốc', () => {
        const so = [50, 10, 40, 20, 30, 60, 70, 80, 90, 100];
        expect(phanVi(so, 50)).toBe(50);
        expect(phanVi(so, 95)).toBe(100);
        expect(phanVi(so, 10)).toBe(10);
        expect(phanVi([5], 99)).toBe(5);
        expect(phanVi([], 95)).toBeNull();
        expect(so[0]).toBe(50);
    });
});

describe('lịch và trộn', () => {
    it('lịch đều: đúng số yêu cầu, cách đều', () => {
        const m = lichDeu(3, 180);
        expect(m).toHaveLength(540);
        expect(m[1] - m[0]).toBe(333);
        expect(m.at(-1)).toBeLessThan(180000);
        expect(lichDeu(10, 120)).toHaveLength(1200);
    });

    it('API đọc cộng phần ghi không quá 1,6 mỗi giây ở mọi bậc; trang chiếm phần còn lại, 40:15', () => {
        for (const tocDo of [3, 6, 10]) {
            const giay = 180;
            const v = keHoach(tocDo, tocDo * giay, IDS) as { nhom: string; duong: string }[];
            const doc = v.filter((x) => x.nhom === 'api-doc').length;
            expect(doc / giay + GHI_MOI_GIAY).toBeLessThanOrEqual(API_TOI_DA + 1e-9);
            const app = v.filter((x) => x.duong === '/app/hom-nay').length;
            const chu = v.filter((x) => x.duong === '/').length;
            expect(app / chu).toBeCloseTo(40 / 15, 0);
        }
        expect(tiLeDoc(1)).toBe(0.45);
        const v = keHoach(1, 20, IDS) as { duong: string }[];
        expect(v.map((x) => x.duong)).toContain('/api/v1/chu-de/banh-mi');
        expect(v.map((x) => x.duong)).toContain('/api/v1/the/7');
    });

    it('cổng G5: đường đọc của G5 nằm trong nhóm API đọc, không có đường ghi hay AI, mức API vẫn không vượt', () => {
        const v = keHoach(10, 10 * 600, IDS) as { nhom: string; duong: string }[];
        const doc = v.filter((x) => x.nhom === 'api-doc').map((x) => x.duong);
        for (const d of DUONG_DOC_G5) expect(doc).toContain(`/api/v1/${d}`);
        expect(doc.filter((d) => /ai|nop|tra-loi|bat-dau/.test(d))).toEqual([]);
        expect(doc.length / 600 + GHI_MOI_GIAY).toBeLessThanOrEqual(API_TOI_DA + 1e-9);
    });

    it('đọc bậc: dạng tốcđộxgiây; sai dạng thì báo', () => {
        expect(docBac('3x180, 6x180')).toEqual([
            { ten: 'bậc 1', tocDo: 3, giay: 180 },
            { ten: 'bậc 2', tocDo: 6, giay: 180 },
        ]);
        expect(() => docBac('3/180')).toThrow('bậc không hiểu');
    });
});

describe('tóm tắt và chấm', () => {
    const kq = (nhom: string, ms: number, status = 200): KetQua => ({ nhom, ms, status });

    it('đếm 429 riêng và tính vào lỗi; 429 thì chưa đạt', () => {
        const ds = [...Array.from({ length: 98 }, () => kq('trang', 100)), kq('trang', 100, 429), kq('api-doc', 50), kq('api-doc', 50, 429)];
        const t = tomTat(ds);
        expect(t.trang.so429).toBe(1);
        expect(t['api-doc']).toMatchObject({ n: 2, so429: 1, loi: 0.5 });
        expect(t['api-ghi'].n).toBe(0);
        const d = danhGia(t);
        expect(d.dat).toBe(false);
        expect(d.ly.join(' ')).toContain('2 lần 429');
    });

    it('đạt khi dưới ngưỡng; p95 trang từ 1000 ms thì chưa đạt', () => {
        expect(danhGia(tomTat([kq('trang', 999), kq('api-doc', 799), kq('api-ghi', 100)])).dat).toBe(true);
        const d = danhGia(tomTat([kq('trang', 1000), kq('api-doc', 100)]));
        expect(d).toEqual({ dat: false, ly: ['trang p95 1000 ms'] });
    });
});

describe('chạy bậc trên máy giả', () => {
    it('gửi đủ số yêu cầu theo lịch, ghi kèm XSRF; không dừng sớm khi mọi thứ trả 200', async () => {
        const den: { url: string; xsrf: string | undefined; method: string }[] = [];
        const goc = await moMay((req, res) => {
            den.push({ url: req.url ?? '', xsrf: req.headers['x-xsrf-token'] as string | undefined, method: req.method ?? '' });
            res.setHeader('Content-Type', 'application/json');
            res.end(req.url === '/api/v1/hoc/phien' ? JSON.stringify({ data: { id: 3, cards: [{ id: 11 }, { id: 12 }] } }) : '{}');
        });
        const hop = new HopCookie();
        hop.bang.set('XSRF-TOKEN', encodeURIComponent('ma=xsrf'));
        const kq = await chayBac({ ten: 'thử', tocDo: 20, giay: 1, goc, hop, ids: IDS, cuaSoMs: 300 });

        expect(kq.dungSom).toBe(false);
        expect(kq.ketQua.filter((k: KetQua) => k.nhom !== 'api-ghi')).toHaveLength(20);
        const ghi = den.filter((d) => d.method === 'POST');
        expect(ghi.map((d) => d.url)).toEqual(['/api/v1/hoc/phien', ...Array(5).fill('/api/v1/hoc/luot-cham')]);
        expect(ghi.every((d) => d.xsrf === 'ma=xsrf')).toBe(true);
    });

    it('quá 5% lỗi trong cửa sổ thì dừng sớm, không gửi hết lịch', async () => {
        let dem = 0;
        const goc = await moMay((_req, res) => {
            dem++;
            res.statusCode = 500;
            res.end('{}');
        });
        const kq = await chayBac({ ten: 'thử', tocDo: 20, giay: 3, goc, hop: new HopCookie(), ids: IDS, cuaSoMs: 1000, ghi: false });

        expect(kq.dungSom).toBe(true);
        expect(dem).toBeLessThan(60);
        expect(dem).toBeGreaterThanOrEqual(10);
    });
});

describe('phiên khách và tìm mã', () => {
    it('mở /app lấy cookie; tìm chủ đề lá, thẻ, bài ngữ pháp từ API', async () => {
        const goc = await moMay((req, res) => {
            if (req.url === '/app') {
                res.setHeader('Set-Cookie', ['XSRF-TOKEN=abc%3D; path=/', 'lernbuch_session=xyz; path=/; httponly']);
                return res.end('<html>');
            }
            expect(req.headers.cookie).toContain('lernbuch_session=xyz');
            res.setHeader('Content-Type', 'application/json');
            const ra: Record<string, unknown> = {
                '/api/v1/chu-de?bo=vocab': { data: [{ slug: 'nhom', children: [{ slug: 'vua', topics: [{ slug: 'banh-mi', count: 3 }] }] }] },
                '/api/v1/chu-de/banh-mi': { data: { topic: { slug: 'banh-mi' }, cards: [{ id: 7, front: 'das Brot' }] } },
                '/api/v1/ngu-phap': { data: [{ title: 'A1', lessons: [{ slug: 'artikel' }] }] },
            };
            res.end(JSON.stringify(ra[req.url ?? ''] ?? {}));
        });
        const hop = await moPhien(goc);
        expect(hop.xsrf()).toBe('abc=');
        expect(await khamPha(goc, hop)).toEqual(IDS);
    });

    it('/app không trả 200 (đăng nhập đang bật) thì báo rõ', async () => {
        const goc = await moMay((_req, res) => {
            res.statusCode = 302;
            res.setHeader('Location', '/dang-nhap');
            res.end();
        });
        await expect(moPhien(goc)).rejects.toThrow('không ở chế độ xem thử');
    });

    it('demChuDe gọi thẳng API (không mở /app), đếm chủ đề lá; API lỗi thì báo', async () => {
        const den: string[] = [];
        const goc = await moMay((req, res) => {
            den.push(req.url ?? '');
            if (req.url !== '/api/v1/chu-de?bo=vocab') {
                res.statusCode = 500;
                return res.end();
            }
            res.end(JSON.stringify({ data: [{ slug: 'n', children: [{ slug: 'v', topics: [{ slug: 'a' }, { slug: 'b' }] }] }] }));
        });
        expect(await demChuDe(goc)).toBe(2);
        expect(den).toEqual(['/api/v1/chu-de?bo=vocab']);
    });

    it('cổng G5: khamPhaG5 lấy mã bài nghe, bài đọc đầu tiên; danh sách rỗng hay API lỗi thì null', async () => {
        const goi = (bang: Record<string, unknown>) => (async (url: string) => {
            const duong = String(url).split('/api/v1/')[1];
            const v = bang[duong];
            return v === undefined ? new Response('x', { status: 500 }) : new Response(JSON.stringify(v), { status: 200 });
        }) as unknown as typeof fetch;
        const hop = new HopCookie();
        expect(await khamPhaG5('http://x', hop, goi({ nghe: { data: [{ id: 4, title: 'A' }] }, doc: { data: { groups: [{ items: [{ id: 8 }] }] } } }))).toEqual({ nghe: 4, doc: 8 });
        expect(await khamPhaG5('http://x', hop, goi({ nghe: { data: [] } }))).toEqual({ nghe: null, doc: null });
    });

    it('demLa đếm mục lá của cây', () => {
        expect(
            demLa({
                data: [
                    {
                        slug: 'n',
                        children: [
                            { slug: 'v', topics: [{ slug: 'a' }, { slug: 'b' }] },
                            { slug: 'v2', topics: [{ slug: 'c' }] },
                        ],
                    },
                ],
            }),
        ).toBe(3);
        expect(demLa({ data: [] })).toBe(0);
    });

    it('timLa lấy mục lá đầu tiên', () => {
        expect(timLa({ a: [{ slug: 'x', con: [{ slug: 'y' }] }] })).toEqual({ slug: 'y' });
        expect(timLa([{ id: 1 }], 'id')).toEqual({ id: 1 });
        expect(timLa({ khong: 1 })).toBeNull();
    });
});
