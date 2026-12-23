import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderApp } from '../../test/render';
import { en } from './en';
import { datNgonNgu, maTrang, ngonNgu, so, t, taiNgonNgu, themBanDich } from './index';
import { vi as tuDienVi } from './vi';

afterEach(() => {
    themBanDich('en', {});
    datNgonNgu('vi');
});

describe('t(): chữ giao diện theo ngôn ngữ', () => {
    it('tiếng Việt, thay tham số', () => {
        expect(t('caiDat.sang')).toBe('Sáng');
        expect(t('chuDe.demTu', { tu: 12, denHan: 3, moi: 5 })).toBe('12 từ · 3 đến hạn · 5 từ mới');
    });

    it('thiếu tham số thì giữ chỗ trống {ten} để dễ thấy, không làm hỏng câu', () => {
        expect(t('thoiGian.ngay', {})).toBe('{n} ngày');
    });

    it('ngôn ngữ chưa có bản dịch (tiếng Anh) thì hiện tiếng Việt, không hiện mã khoá', () => {
        datNgonNgu('en');
        expect(ngonNgu()).toBe('en');
        expect(t('caiDat.sang')).toBe('Sáng');
        expect(t('khung.caiDat')).not.toContain('khung.');
    });

    it('bản dịch thiếu một phần: khoá đã dịch hiện bản dịch, khoá thiếu hiện tiếng Việt; mã vùng dùng bản chung', () => {
        themBanDich('en', { caiDat: { sang: 'Light' } });
        datNgonNgu('en-GB');
        expect(t('caiDat.sang')).toBe('Light');
        expect(t('caiDat.toi')).toBe('Tối');
    });

    it('mã ngôn ngữ rỗng hoặc lạ không làm vỡ: dùng tiếng Việt', () => {
        datNgonNgu('');
        expect(ngonNgu()).toBe('vi');
        datNgonNgu('xx');
        expect(t('caiDat.lon')).toBe('Lớn');
    });

    it('số viết theo tiếng Việt', () => {
        expect(so(1.5)).toBe('1,5');
        expect(so(2466)).toBe('2.466');
    });

    it('từ điển tiếng Việt: mọi chữ khác rỗng, không thừa khoảng trắng đầu cuối', () => {
        // Nhóm có thể lồng nhiều tầng (vd ai.ngaySinh.tieuDe): gom mọi chữ ở mọi tầng
        const gom = (nut: unknown): string[] => (typeof nut === 'string' ? [nut] : Object.values(nut as Record<string, unknown>).flatMap(gom));
        const chu = gom(tuDienVi);
        expect(chu.length).toBeGreaterThan(200);
        for (const c of chu) {
            expect(c.trim()).not.toBe('');
            if (!c.startsWith(', ')) expect(c).toBe(c.trim());
        }
    });
});

describe('cả màn hình khi tài khoản đặt tiếng Anh mà chưa có bản dịch', () => {
    it('Cài đặt vẫn hiện đủ chữ tiếng Việt', () => {
        datNgonNgu('en');
        renderApp('/cai-dat/hien-thi');
        expect(screen.getByRole('heading', { level: 1, name: 'Hiển thị' })).toBeTruthy();
        expect(screen.getByRole('radio', { name: 'Tối' })).toBeTruthy();
        expect(document.body.textContent).not.toMatch(/\b(caiDat|khung|chung)\.[a-zA-Z]/);
    });
});

describe('từ điển tiếng Anh (en.ts)', () => {
    type Cay = { [k: string]: string | Cay };
    const phang = (cay: Cay, dau = ''): Record<string, string> =>
        Object.fromEntries(Object.entries(cay).flatMap(([k, v]) => (typeof v === 'string' ? [[dau + k, v]] : Object.entries(phang(v, `${dau}${k}.`)))));
    const thamSo = (chuoi: string) => [...new Set([...chuoi.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();
    const banVi = phang(tuDienVi as unknown as Cay);
    const banEn = phang(en as unknown as Cay);

    it('cùng tập khoá với vi.ts và cùng tham số ở từng khoá (hai vế số nhiều cũng vậy)', () => {
        expect(Object.keys(banEn).sort()).toEqual(Object.keys(banVi).sort());
        for (const [khoa, chuoi] of Object.entries(banEn)) {
            for (const ve of chuoi.split('||')) expect([khoa, thamSo(ve)]).toEqual([khoa, thamSo(banVi[khoa])]);
        }
    });

    it('không còn chữ có dấu tiếng Việt, trừ tên riêng "Tiếng Việt"; không rỗng', () => {
        const coDau = /[ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ]/i;
        for (const [khoa, chuoi] of Object.entries(banEn)) {
            expect(chuoi.trim(), khoa).not.toBe('');
            if (khoa !== 'ngonNgu.tenRieng.vi') expect([khoa, coDau.test(chuoi)]).toEqual([khoa, false]);
        }
        expect(banEn['ngonNgu.tenRieng.vi']).toBe('Tiếng Việt');
    });

    it('số nhiều đúng với 0, 1, 2, kể cả n đã qua so() (là chữ)', () => {
        themBanDich('en', en);
        datNgonNgu('en');
        expect(t('thoiGian.ngay', { n: 0 })).toBe('0 days');
        expect(t('thoiGian.ngay', { n: 1 })).toBe('1 day');
        expect(t('thoiGian.ngay', { n: 2 })).toBe('2 days');
        expect(t('thoiGian.ngay', { n: so(1) })).toBe('1 day');
        expect(t('thoiGian.ngay', { n: so(1200) })).toBe('1,200 days');
    });

    it('tiếng Việt không có "||" nên không bị cắt; khoá thiếu trong bản dịch thì lùi về tiếng Việt', () => {
        expect(Object.values(banVi).some((c) => c.includes('||'))).toBe(false);
        themBanDich('en', { caiDat: { sang: 'Light' } });
        datNgonNgu('en');
        expect(t('caiDat.toi')).toBe('Tối');
    });
});

describe('chọn tiếng của trang và tải từ điển', () => {
    it('maTrang: cookie hợp lệ thắng <html lang>; cookie lạ bị bỏ; lang có mã vùng; lạ hết thì vi', () => {
        expect(maTrang('a=1; ngon_ngu=en', 'vi')).toBe('en');
        expect(maTrang('ngon_ngu=vi', 'en')).toBe('vi');
        expect(maTrang('ngon_ngu=zh', 'en-US')).toBe('en');
        expect(maTrang('', 'de')).toBe('vi');
        expect(maTrang('xngon_ngu=en', 'vi')).toBe('vi');
    });

    it('taiNgonNgu("en") nạp từ điển tiếng Anh và đặt <html lang>; "vi" không nạp gì', async () => {
        expect(await taiNgonNgu('en')).toBe('en');
        expect(t('caiDat.sang')).toBe(en.caiDat.sang);
        expect(document.documentElement.lang).toBe('en');
        expect(await taiNgonNgu('vi')).toBe('vi');
        expect(t('caiDat.sang')).toBe('Sáng');
        expect(document.documentElement.lang).toBe('vi');
    });
});
