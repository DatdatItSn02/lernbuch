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

    it('mỗi ảnh có đủ hai cỡ trong public/', () => {
        for (const b of CAC_BIA) for (const r of [600, 1200]) expect(CAC_FILE).toContain(`${b.ten}-${r}.jpg`);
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

    it('đợt 12: bìa theo chủ đề nhỏ và mã chương', () => {
        expect(biaTheoChuDe('lw-k01b-woher-kommst-du')?.ten).toBe('k01');
        expect(biaTheoChuDe('lw-k01-hallo')?.ten).toBe('k01');
        expect(biaTheoChuDe('bo-12')).toBeNull();
        expect(biaTheoChuDe(null)).toBeNull();
        expect(biaTheoChuDe('lw-k40a-abc')).toBeNull();
        expect(biaChuong('K01')?.ten).toBe('k01');
        expect(biaChuong('K13')).toBeNull();
        expect(bia('xong')?.ten).toBe('xong');
    });
});
