import { describe, expect, it } from 'vitest';
import tep from '../../../../public/anh/bia/bia.json';
import { bia, biaChuDeVua, biaChuong, biaTheoChuDe, CAC_BIA } from './bia';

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

    it('bia theo tên; chủ đề vừa theo slug', () => {
        expect(bia('lt-doc')?.ten).toBe('lt-doc');
        expect(bia('khong-co')).toBeNull();
        expect(biaChuDeVua('lw-k01-hallo')?.ten).toBe('k01');
        expect(biaChuDeVua('lw-k12-arbeit-lernen')?.ten).toBe('k12');
        expect(biaChuDeVua('lw-k13-neu-in-der-nachbarschaft')).toBeNull();
        expect(biaChuDeVua('lw-x-a1')).toBeNull();
        expect(biaChuDeVua('banh-va-tiem-banh')).toBeNull();
    });

    it('đợt 27g: chủ đề ngoài lộ trình mượn ảnh hợp nghĩa đang có; chủ đề không có ảnh hợp thì để trống', () => {
        expect(biaChuDeVua('lw-t05-essen-und-trinken')?.ten).toBe('k05');
        expect(biaChuDeVua('lw-t05a-obst')).toBeNull();
        expect(biaChuDeVua('lw-p2-meinung')?.ten).toBe('lt-noi');
        expect(biaChuDeVua('lw-g-verben')?.ten).toBe('lt-ngu-phap');
        expect(biaChuDeVua('lw-t04-x')).toBeNull();
        expect(biaChuDeVua('lw-g-khong-co')).toBeNull();
        // Mọi ảnh được mượn đều có thật
        for (const s of ['t01', 't02', 't03', 't05', 't06', 't07', 't09', 't11', 't12', 't13', 't14', 't16', 't17', 't19', 't20', 't21', 't27', 'p1', 'p2', 'p3', 'g-verben', 'g-adjektive', 'g-nomen'])
            expect([s, biaChuDeVua(`lw-${s}-x`)?.ten]).toEqual([s, expect.any(String)]);
    });

    it('đợt 12: bìa theo chủ đề nhỏ và mã chương', () => {
        expect(biaTheoChuDe('lw-k01b-woher-kommst-du')?.ten).toBe('k01');
        expect(biaTheoChuDe('lw-k01-hallo')?.ten).toBe('k01');
        expect(biaTheoChuDe('bo-12')).toBeNull();
        expect(biaTheoChuDe(null)).toBeNull();
        expect(biaTheoChuDe('lw-k40a-abc')).toBeNull();
        expect(biaChuong('K01')?.ten).toBe('k01');
        expect(biaChuong('K13')).toBeNull();
        expect(bia('dinh-nui')?.ten).toBe('dinh-nui');
    });
});
