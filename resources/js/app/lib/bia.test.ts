import { describe, expect, it } from 'vitest';
import tep from '../../../../public/anh/bia/bia.json';
import { bia, biaBaiDoc, biaChuDeVua, biaChuong, biaTheoChuDe, CAC_BIA } from './bia';

// Chỉ lấy tên file (không nạp ảnh): kiểm mỗi ảnh có đủ hai cỡ trong public/anh/bia/
const CAC_FILE = Object.keys(import.meta.glob('../../../../public/anh/bia/*.jpg', { query: '?url' })).map((p) => p.split('/').pop());

describe('ảnh bìa', () => {
    it('danh sách khớp public/anh/bia/bia.json (tên, điểm nhìn, màu nền)', () => {
        expect(CAC_BIA).toEqual(tep.map(({ ten, focus, mau }) => ({ ten, focus, mau })));
        for (const b of CAC_BIA) expect(b.mau).toMatch(/^#[0-9a-f]{6}$/);
    });

    it('mỗi ảnh có đủ hai cỡ trong public/; dinh-nui thêm bản 1920 cho khối cuối trang giới thiệu', () => {
        for (const b of CAC_BIA) for (const r of [600, 1200]) expect(CAC_FILE).toContain(`${b.ten}-${r}.jpg`);
        expect(CAC_FILE).toContain('dinh-nui-1920.jpg');
        // Không còn file ảnh nào ngoài danh sách (ảnh đã thay thì xoá hẳn)
        const ten = new Set(CAC_BIA.map((b) => b.ten));
        expect(CAC_FILE.filter((f) => !ten.has((f ?? '').replace(/-\d+\.jpg$/, '')))).toEqual([]);
    });

    it('tên ảnh viết thẳng trong code đều có thật (bia() trả null khi sai tên, màn hình mất ảnh mà không báo lỗi)', () => {
        const code = import.meta.glob('../**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
        const dung = Object.entries(code)
            .filter(([tep]) => !tep.includes('.test.'))
            .flatMap(([tep, chu]) => [...chu.matchAll(/\bbia\(\s*['"]([^'"]+)['"]\s*\)/g)].map((m) => [tep, m[1]]));
        expect(dung.length).toBeGreaterThan(5);
        expect(dung.filter(([, ten]) => bia(ten) === null)).toEqual([]);
    });

    it('bia theo tên; mỗi chương K01 đến K72 một ảnh riêng, theo slug chủ đề vừa, chủ đề nhỏ và mã chương', () => {
        expect(bia('lt-doc')?.ten).toBe('lt-doc');
        expect(bia('dinh-nui')?.ten).toBe('dinh-nui');
        expect(bia('khong-co')).toBeNull();
        for (let i = 1; i <= 72; i++) {
            const so = String(i).padStart(2, '0');
            expect([biaChuDeVua(`lw-k${so}-ten`)?.ten, biaTheoChuDe(`lw-k${so}b-ten`)?.ten, biaChuong(`K${so}`)?.ten]).toEqual([`ch-${so}`, `ch-${so}`, `ch-${so}`]);
        }
        expect([biaChuong('K73'), biaChuDeVua('lw-k73-x')]).toEqual([null, null]);
    });

    it('chủ đề ngoài lộ trình cũng có ảnh riêng: mọi mục đang có trong dữ liệu; không ảnh nào dùng hai lần', () => {
        const muc = [
            ...['01', '02', '03', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23', '29', '30'].map((n) => `lw-t${n}-ten`),
            'lw-p1-alltag-und-themen', 'lw-p2-feste-wendungen', 'lw-p3-diskutieren-und-schreiben',
            'lw-g-verben', 'lw-g-adjektive', 'lw-g-nomen',
            'lw-x-a1', 'lw-x-a2', 'lw-x-b1', 'lw-x-b2', 'lw-x-c1', 'lw-x-c2',
        ];
        const ten = muc.map((s) => biaChuDeVua(s)?.ten);
        expect(muc.filter((_, i) => ten[i] === undefined)).toEqual([]);
        expect(new Set(ten).size).toBe(muc.length);
        expect([biaTheoChuDe('lw-t07-obst')?.ten, biaTheoChuDe('lw-g-verben-a1')?.ten, biaTheoChuDe('lw-x-c2')?.ten]).toEqual(['cd-t07', 'cd-gv', 'cd-x6']);
        // Mọi ảnh cd-* đều có chủ đề dùng tới
        expect(CAC_BIA.map((b) => b.ten).filter((t) => t.startsWith('cd-') && !ten.includes(t))).toEqual([]);
        // Không hai mục nào trỏ tới cùng một ảnh gốc
        expect(new Set(tep.map((a) => a.nguon)).size).toBe(tep.length);
    });

    it('mỗi bài đọc Đức–Anh một ảnh riêng theo mã thật trong dữ liệu; bài khác không có ảnh', () => {
        // Mã trên web thật: a1 01–20, a2 01–34, b1 01–29, b2 01–17
        const ma = ([['a1', 20], ['a2', 34], ['b1', 29], ['b2', 17]] as const).flatMap(([cap, n]) => Array.from({ length: n }, (_, i) => `lesen-${cap}-${String(i + 1).padStart(2, '0')}`));
        const ten = ma.map((m) => biaBaiDoc(m)?.ten);
        expect(ten).not.toContain(undefined);
        expect(new Set(ten)).toEqual(new Set(CAC_BIA.map((b) => b.ten).filter((t) => t.startsWith('ls-'))));
        expect(new Set(ten).size).toBe(100);
        // Mit dem Ballon unterwegs, Lästig aber nützlich (cấp B1, mã b2), Leben hoch über der Stadt, Mehrsprachig aufwachsen (cấp B2)
        expect(['lesen-b2-01', 'lesen-b2-10', 'lesen-b2-11', 'lesen-b2-17'].map((m) => biaBaiDoc(m)?.ten)).toEqual(['ls-b1-30', 'ls-b1-39', 'ls-b2-01', 'ls-b2-07']);
        expect(['lesen-a1-21', 'lesen-b1-30', 'lesen-b2-18', 'lesen-mau', 'ls', '', null, undefined].map(biaBaiDoc)).toEqual(Array(8).fill(null));
    });

    it('slug lạ, bộ thẻ, null: không có ảnh, không lỗi', () => {
        for (const s of [null, '', 'bo-12', 'banh-va-tiem-banh', 'lw-t04-x', 'lw-t05a-obst', 'lw-g-khong-co', 'lw-x-d1', 'lw-x-a3', 'lw-p-greetings', 'lw-a1']) expect([s, biaTheoChuDe(s)]).toEqual([s, null]);
    });
});
