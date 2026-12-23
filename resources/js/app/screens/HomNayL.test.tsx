import 'fake-indexeddb/auto';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { anhMau } from '../../test/anhNgayGia';
import { giaApi, type Tuyen } from '../../test/fakeApi';
import { homNayMau } from '../../test/noiDungGia';
import { renderAppCoTaiKhoan } from '../../test/render';
import { toiBeta, toiFree } from '../../test/goiGia';
import { ghiCheDo } from '../lib/cheDoGanNhat';
import { datLaiChoTest } from '../lib/hangCho';
import type { HomNayData } from '../lib/hoc';
import type { Toi } from '../state/taiKhoan';
import { gioO, loiChao } from './HomNayL';

// Giao diện L, đợt 4: Hôm nay mới (docs/viec-giao-dien-l-dot-4.md 1.4).
const mo = (o: { doi?: Partial<HomNayData>; anh?: Tuyen; toi?: Toi } = {}) => {
    const goi = giaApi({
        'GET /api/v1/toi': () => ({ json: { data: o.toi ?? toiBeta() } }),
        'GET /api/v1/hom-nay': () => ({ json: { data: homNayMau(o.doi) } }),
        'GET /api/v1/anh-hom-nay': o.anh ?? (() => ({ json: { data: anhMau() } })),
        // Đợt 16: khối Tiến độ ở cuối màn gọi GET thanh-tich; thiếu thì khối báo lỗi (role alert) tuỳ lúc về
        'GET /api/v1/thanh-tich': () => ({
            json: { data: { coins: { balance: 0, total: 0 }, streak: { current: 5, longest: 12, freezes: 0, freeze_max: 2, freeze_price: 300 }, badges: [], coin_log: [] } },
        }),
    });
    renderAppCoTaiKhoan('/hom-nay');
    return goi;
};
const nutHoc = () => screen.findByRole('link', { name: 'Bắt đầu học' });

beforeEach(async () => {
    document.documentElement.dataset.skin = 'l';
    await datLaiChoTest();
});

afterEach(async () => {
    delete document.documentElement.dataset.skin;
    localStorage.clear();
    vi.useRealTimers();
    await datLaiChoTest();
});

describe('Hôm nay L', () => {
    it('có ảnh ba cỡ, số thẻ bằng ôn cộng mới, chi tiết và chủ đề; không còn hộp thẻ, 14 ngày, 7 ô chế độ', async () => {
        mo();
        await nutHoc();
        const anh = await screen.findByRole('img', { name: 'Quầy bánh mì trong một tiệm bánh' });
        expect(anh.getAttribute('srcset')).toBe('/anh-ngay/p1-480.jpg 480w, /anh-ngay/p1-960.jpg 960w, /anh-ngay/p1-1920.jpg 1920w');
        expect(screen.getByText('21 thẻ')).toBeTruthy();
        expect(screen.getByText(/12 thẻ cần ôn và 9 từ mới, chủ đề/)).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Bánh mì · bánh ngọt' }).getAttribute('href')).toBe('/chu-de/banh-mi-tu-vung');
        // Đợt 16: 14 ngày nằm ở khối Tiến độ cuối trang, sau thẻ chính; không còn hộp thẻ
        const tien = document.getElementById('tien-do')!;
        expect(within(tien).getByRole('tablist', { name: 'Chọn ngày' })).toBeTruthy();
        expect(screen.getAllByRole('tablist')).toHaveLength(1);
        expect(screen.getByRole('region', { name: 'Bắt đầu học' }).compareDocumentPosition(tien) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(screen.queryByRole('img', { name: /^Hộp thẻ theo mức thuộc/ })).toBeNull();
        expect(screen.queryByRole('navigation', { name: 'Chế độ học' })).toBeNull();
        expect(screen.getByRole('progressbar', { name: 'Mục tiêu ngày' }).getAttribute('aria-valuenow')).toBe('8');
        expect(screen.getByRole('link', { name: 'Ảnh hôm nay có 3 từ' }).getAttribute('href')).toBe('/anh-hom-nay');
    });

    it('Bắt đầu học mở chế độ gần nhất; chế độ ngoài gói thì Flashcard', async () => {
        mo();
        expect((await nutHoc()).getAttribute('href')).toBe('/hoc');
        expect(screen.getByText(/Chế độ: Flashcard\./)).toBeTruthy();
    });

    it('đã ghi quiz: nút mở /hoc?che-do=quiz', async () => {
        ghiCheDo('quiz');
        mo();
        expect((await nutHoc()).getAttribute('href')).toBe('/hoc?che-do=quiz');
    });

    it('gói Free không có listening: chế độ gần nhất listening thì về Flashcard', async () => {
        ghiCheDo('listening');
        mo({ toi: toiFree() });
        await waitFor(() => expect(screen.getByText(/Chế độ: Flashcard\./)).toBeTruthy());
        expect((await nutHoc()).getAttribute('href')).toBe('/hoc');
    });

    it('Đổi chế độ mở 7 ô; Esc đóng và trả tiêu điểm về nút', async () => {
        mo();
        await nutHoc();
        const nut = screen.getByRole('button', { name: 'Đổi chế độ' });
        expect(nut.getAttribute('aria-expanded')).toBe('false');
        fireEvent.click(nut);
        expect(nut.getAttribute('aria-expanded')).toBe('true');
        const ds = screen.getByRole('navigation', { name: 'Chế độ học' });
        expect(within(ds).getAllByRole('link')).toHaveLength(7);
        fireEvent.keyDown(within(ds).getAllByRole('link')[0], { key: 'Escape' });
        expect(nut.getAttribute('aria-expanded')).toBe('false');
        expect(document.activeElement).toBe(nut);
    });

    // Lộ trình học đợt 5: có bài để học tiếp thì lộ trình là thẻ chính, ôn thẻ nằm dưới (nút phụ)
    it('có Học tiếp của lộ trình: thẻ Lộ trình học trước, nút Học tiếp vào trình học; thẻ ôn thẻ dưới, nút phụ', async () => {
        mo({ doi: { course: { next: { chapter: 'K03', section: 'S02', title_de: 'Im Café', title_en: 'At the café' } } } });
        const lt = await screen.findByRole('region', { name: 'Lộ trình học' });
        expect(within(lt).getByText('Lộ trình học · Chương K03')).toBeTruthy();
        expect(within(lt).getByText('Im Café').getAttribute('lang')).toBe('de');
        expect(within(lt).getByText('At the café')).toBeTruthy();
        expect(within(lt).getByRole('link', { name: 'Học tiếp' }).getAttribute('href')).toBe('/khoa-hoc/K03/S02/hoc');
        expect(within(lt).getByRole('link', { name: 'Xem lộ trình' }).getAttribute('href')).toBe('/khoa-hoc');
        const on = screen.getByRole('region', { name: 'Ôn thẻ hôm nay' });
        expect(lt.compareDocumentPosition(on) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(within(on).getByText('21 thẻ').className).toContain('text-title');
        const nut = within(on).getByRole('link', { name: 'Bắt đầu học' });
        expect(nut.className).not.toContain('bg-tim');
        expect(screen.queryByRole('link', { name: /^Khoá học: học tiếp/ })).toBeNull();
    });

    it('khoá học chưa có bài học tiếp: thẻ ôn thẻ là thẻ chính, link Khoá học như cũ', async () => {
        mo({ doi: { course: { next: null } } });
        expect((await nutHoc()).className).toContain('bg-tim');
        expect(screen.queryByRole('region', { name: 'Lộ trình học' })).toBeNull();
        expect(screen.getByRole('region', { name: 'Bắt đầu học' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Khoá học theo chương A1–C2' }).getAttribute('href')).toBe('/khoa-hoc');
    });

    it('lời chào theo giờ ở múi giờ người học', () => {
        expect(loiChao(gioO('Asia/Ho_Chi_Minh', new Date('2026-11-27T01:00:00Z')))).toBe('Chào buổi sáng');
        expect(loiChao(gioO('Asia/Ho_Chi_Minh', new Date('2026-11-27T07:00:00Z')))).toBe('Chào buổi chiều');
        expect(loiChao(gioO('Asia/Ho_Chi_Minh', new Date('2026-11-27T14:00:00Z')))).toBe('Chào buổi tối');
        expect(loiChao(gioO('Asia/Ho_Chi_Minh', new Date('2026-11-27T20:30:00Z')))).toBe('Chào buổi tối');
        expect(gioO('Khong/Co', new Date('2026-11-27T01:00:00Z'))).toBe(new Date('2026-11-27T01:00:00Z').getHours());
    });

    it('chưa có ảnh hoặc ảnh lỗi: thẻ chính vẫn có, không có ảnh, không báo lỗi', async () => {
        mo({ anh: () => ({ json: { data: null } }) });
        await nutHoc();
        expect(screen.queryByRole('img', { name: 'Quầy bánh mì trong một tiệm bánh' })).toBeNull();
    });

    it('ảnh lỗi 500: không có ảnh, không có role alert', async () => {
        mo({ anh: () => ({ status: 500, json: { code: 'loi', message: '' } }) });
        await nutHoc();
        expect(screen.queryByRole('img', { name: 'Quầy bánh mì trong một tiệm bánh' })).toBeNull();
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('không còn gì học: không có nút, có link Chủ đề', async () => {
        mo({ doi: { due: 0, new_available: 0, new_topic: null } });
        await screen.findByText('Hôm nay đã ôn hết thẻ đến hạn.');
        expect(screen.queryByRole('link', { name: 'Bắt đầu học' })).toBeNull();
        expect(screen.getAllByRole('link', { name: 'Chủ đề' }).some((a) => a.getAttribute('href') === '/chu-de')).toBe(true);
    });

    it('đợt 16: kéo xuống là Tiến độ (tiêu đề h2, chuỗi, huy hiệu, đường lên đỉnh); link Xem tiến độ trỏ #tien-do; khối Tiến độ không lặp link khoá học', async () => {
        giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiBeta() } }),
            'GET /api/v1/hom-nay': () => ({ json: { data: homNayMau({ course: { next: null } } as Partial<HomNayData>) } }),
            'GET /api/v1/anh-hom-nay': () => ({ json: { data: anhMau() } }),
            'GET /api/v1/thanh-tich': () => ({
                json: { data: { coins: { balance: 0, total: 0 }, streak: { current: 4, longest: 9, freezes: 1, freeze_max: 2, freeze_price: 300 }, badges: [], coin_log: [] } },
            }),
        });
        renderAppCoTaiKhoan('/hom-nay');
        await nutHoc();
        const tien = document.getElementById('tien-do')!;
        expect(within(tien).getByRole('heading', { level: 2, name: 'Tiến độ' })).toBeTruthy();
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(within(tien).getByRole('heading', { level: 2, name: 'Đường lên đỉnh' })).toBeTruthy();
        expect(await within(tien).findByText('Hiện tại: 4 ngày')).toBeTruthy();
        // Đợt 27: huy hiệu tạm ẩn
        expect(within(tien).queryByRole('region', { name: 'Huy hiệu' })).toBeNull();
        expect(screen.getByRole('link', { name: 'Xem tiến độ' }).getAttribute('href')).toBe('/hom-nay#tien-do');
        expect(within(tien).queryByRole('link', { name: 'Khoá học theo chương A1–C2' })).toBeNull();
        expect(screen.getAllByRole('link', { name: 'Khoá học theo chương A1–C2' })).toHaveLength(1);
    });

    it('đợt 16: /thanh-tich chuyển về Hôm nay và cuộn tới khối Tiến độ; Tiến độ lỗi thì Hôm nay vẫn dùng được', async () => {
        const cuon = vi.fn();
        Element.prototype.scrollIntoView = cuon;
        giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiBeta() } }),
            'GET /api/v1/hom-nay': () => ({ json: { data: homNayMau() } }),
            'GET /api/v1/anh-hom-nay': () => ({ json: { data: anhMau() } }),
            'GET /api/v1/thanh-tich': () => ({ status: 500, json: { message: 'Lỗi' } }),
        });
        renderAppCoTaiKhoan('/thanh-tich');
        await nutHoc();
        expect(screen.getByRole('heading', { level: 1, name: /^Chào buổi/ })).toBeTruthy();
        await waitFor(() => expect(cuon).toHaveBeenCalled());
        expect(cuon.mock.contexts[0]).toBe(document.getElementById('tien-do'));
        expect(await within(document.getElementById('tien-do')!).findByRole('alert')).toBeTruthy();
        // @ts-expect-error dọn hàm giả
        delete Element.prototype.scrollIntoView;
    });
});
