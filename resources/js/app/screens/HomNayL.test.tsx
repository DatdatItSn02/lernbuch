import 'fake-indexeddb/auto';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { anhMau } from '../../test/anhNgayGia';
import { giaApi, type Tuyen } from '../../test/fakeApi';
import { homNayMau } from '../../test/noiDungGia';
import { renderAppCoTaiKhoan } from '../../test/render';
import { toiBeta, toiFree } from '../../test/goiGia';
import { ghiCheDo } from '../lib/cheDoGanNhat';
import { datLaiChoTest } from '../lib/hangCho';
import type { BaiHocTiep, HomNayData } from '../lib/hoc';
import type { Toi } from '../state/taiKhoan';

// Giao diện L, đợt 4: Hôm nay mới (docs/viec-giao-dien-l-dot-4.md 1.4). Đợt 27: ảnh phủ ngang, hai khối việc khác hẳn nhau
// (docs/viec-giao-dien-l-dot-27.md mục 2.2, 2.3).
const BAI: BaiHocTiep = { chapter: 'K03', section: 'S02', title_de: 'Im Café', title_en: 'At the café', level: 1, no: 2, lessons: [true, false, false, false] };
const khoa = (next: BaiHocTiep | null, level: number | null = 1): Partial<HomNayData> => ({ course: { next, level } });

const mo = (o: { doi?: Partial<HomNayData>; anh?: Tuyen; toi?: Toi } = {}) => {
    const goi = giaApi({
        'GET /api/v1/toi': () => ({ json: { data: o.toi ?? toiBeta() } }),
        'GET /api/v1/hom-nay': () => ({ json: { data: homNayMau(o.doi) } }),
        'GET /api/v1/anh-hom-nay': o.anh ?? (() => ({ json: { data: anhMau() } })),
    });
    renderAppCoTaiKhoan('/hom-nay');
    return goi;
};
const khoiOn = () => screen.findByRole('region', { name: 'Ôn thẻ từ' });
const nutOn = async () => within(await khoiOn()).getByRole('link', { name: 'Ôn 21 thẻ' });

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

describe('Hôm nay L: khối Ôn thẻ từ', () => {
    it('số thẻ bằng ôn cộng mới, có số từng loại và mục tiêu ngày; không còn dòng tên chủ đề, link Xem tiến độ, dòng ngày', async () => {
        const goi = mo();
        const k = await khoiOn();
        expect(within(k).getByRole('heading', { level: 2, name: 'Ôn thẻ từ' })).toBeTruthy();
        expect(within(k).getByText('21 thẻ hôm nay')).toBeTruthy();
        expect(within(k).getByText('9 từ mới · 12 thẻ ôn lại')).toBeTruthy();
        const thanh = within(k).getByRole('progressbar', { name: 'Mục tiêu ngày' });
        expect(thanh.getAttribute('aria-valuenow')).toBe('8');
        expect(within(k).getByText('8/20 mục tiêu ngày')).toBeTruthy();
        expect(within(k).queryByRole('link', { name: 'Bánh mì · bánh ngọt' })).toBeNull();
        expect(screen.queryByRole('link', { name: 'Xem tiến độ' })).toBeNull();
        expect(screen.queryByText('Thứ Sáu, 27/11')).toBeNull();
        // Xu và huy hiệu đang ẩn: khối Tiến độ không gọi thanh-tich nữa
        expect(goi.some((g) => g.url.includes('thanh-tich'))).toBe(false);
    });

    it('đủ mục tiêu: ghi đã đạt; chỉ có từ mới: nút ghi Học, không ghi 0 thẻ ôn', async () => {
        mo({ doi: { due: 0, reviewed_today: 23 } });
        const k = await khoiOn();
        expect(within(k).getByText('Đã đạt mục tiêu hôm nay')).toBeTruthy();
        expect(within(k).getByText('9 từ mới')).toBeTruthy();
        expect(within(k).getByRole('link', { name: 'Học 9 từ mới' }).getAttribute('href')).toBe('/hoc');
    });

    it('nút Ôn mở chế độ gần nhất; chế độ ngoài gói thì Flashcard', async () => {
        ghiCheDo('quiz');
        mo();
        expect((await nutOn()).getAttribute('href')).toBe('/hoc?che-do=quiz');
        expect(screen.getByRole('button', { name: 'Chế độ học: Quiz. Bấm để đổi' })).toBeTruthy();
        cleanup();
        ghiCheDo('listening');
        mo({ toi: toiFree() });
        await waitFor(() => expect(screen.getByRole('button', { name: 'Chế độ học: Flashcard. Bấm để đổi' })).toBeTruthy());
        expect((await nutOn()).getAttribute('href')).toBe('/hoc');
    });

    it('ô vuông mở phiếu 7 chế độ, chế độ đang dùng được đánh dấu; Esc đóng và trả tiêu điểm về nút', async () => {
        ghiCheDo('typing');
        mo();
        await nutOn();
        const nut = screen.getByRole('button', { name: 'Chế độ học: Typing. Bấm để đổi' });
        fireEvent.click(nut);
        const phieu = screen.getByRole('dialog', { name: 'Chế độ học' });
        const ds = within(phieu).getAllByRole('link');
        expect(ds).toHaveLength(7);
        expect(ds.filter((a) => a.getAttribute('aria-current') === 'true').map((a) => a.getAttribute('href'))).toEqual(['/hoc?che-do=typing']);
        expect(ds[0].getAttribute('href')).toBe('/hoc');
        fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(document.activeElement).toBe(nut);
    });

    it('không còn gì học: nói xong, có nút chọn chủ đề khác, không có nút Ôn và nút chế độ', async () => {
        mo({ doi: { due: 0, new_available: 0, new_topic: null } });
        const k = await khoiOn();
        expect(within(k).getByText('Xong thẻ của hôm nay')).toBeTruthy();
        expect(within(k).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['/chu-de']);
        expect(within(k).queryByRole('button')).toBeNull();
    });
});

describe('Hôm nay L: khối Học bài mới', () => {
    it('có bài học tiếp: đứng trước khối ôn, ghi chương và bài, thanh đoạn, Vào bài học tới trình học; nút Ôn không phải nút chính', async () => {
        mo({ doi: khoa(BAI) });
        const k = await screen.findByRole('region', { name: 'Học bài mới' });
        expect(within(k).getByText('Im Café').getAttribute('lang')).toBe('de');
        expect(within(k).getByText('Chương 3 · bài 2 trên 4')).toBeTruthy();
        const doan = within(k).getByRole('img', { name: 'Đã xong 1 trên 4 bài của chương' });
        expect([...doan.querySelectorAll('[data-doan]')].map((e) => e.getAttribute('data-doan'))).toEqual(['xong', 'dang', 'cho', 'cho']);
        const nut = within(k).getByRole('link', { name: 'Vào bài học' });
        expect(nut.getAttribute('href')).toBe('/khoa-hoc/K03/S02/hoc');
        expect(nut.className).toContain('bg-nhan');
        expect(within(k).getByRole('link', { name: 'Xem lộ trình' }).getAttribute('href')).toBe('/khoa-hoc');
        expect(k.compareDocumentPosition(await khoiOn()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect((await nutOn()).className).not.toContain('bg-nhan');
        // Tên việc ở hai khối và chữ trên hai nút khác hẳn nhau
        expect(screen.queryByRole('link', { name: 'Học tiếp' })).toBeNull();
        expect(screen.queryByRole('link', { name: 'Bắt đầu học' })).toBeNull();
    });

    it('chương chưa có ảnh bìa thì hiện số chương; dữ liệu cũ thiếu vị trí bài thì chỉ ghi số chương', async () => {
        mo({ doi: khoa({ chapter: 'K99', section: 'S01', title_de: 'Digitalisierung', title_en: null }) });
        const k = await screen.findByRole('region', { name: 'Học bài mới' });
        expect(k.querySelector('img')).toBeNull();
        expect(within(k).getByText('99')).toBeTruthy();
        expect(within(k).getByText('Chương 99')).toBeTruthy();
        expect(within(k).queryByRole('img')).toBeNull();
    });

    it('chưa chọn trình độ: lời mời chọn, tới Lộ trình', async () => {
        mo({ doi: khoa(null, null) });
        const k = await screen.findByRole('region', { name: 'Học bài mới' });
        expect(within(k).getByText('Bạn bắt đầu từ trình độ nào?')).toBeTruthy();
        expect(within(k).getAllByRole('link').map((a) => [a.textContent, a.getAttribute('href')])).toEqual([['Chọn trình độ', '/khoa-hoc']]);
    });

    it('học hết hay cấp đang khoá, và chưa có khoá học: không có khối bài mới, nút Ôn thành nút chính', async () => {
        for (const doi of [khoa(null, 6), {}]) {
            mo({ doi });
            expect((await nutOn()).className).toContain('bg-nhan');
            expect(screen.queryByRole('region', { name: 'Học bài mới' })).toBeNull();
            cleanup();
        }
    });
});

describe('Hôm nay L: ảnh, lời chào, tiến độ', () => {
    it('ảnh ba cỡ phủ hết bề ngang, dưới ảnh không có tên ảnh; link tới các từ nằm cạnh lời chào; chào bằng tiếng Đức kèm tên', async () => {
        mo();
        const anh = await screen.findByRole('img', { name: 'Quầy bánh mì trong một tiệm bánh' });
        expect(anh.getAttribute('srcset')).toBe('/anh-ngay/p1-480.jpg 480w, /anh-ngay/p1-960.jpg 960w, /anh-ngay/p1-1920.jpg 1920w');
        expect(anh.getAttribute('sizes')).toBe('100vw');
        const vung = screen.getByRole('region', { name: 'Ảnh hôm nay' });
        expect(within(vung).queryByText('Tiệm bánh buổi sáng')).toBeNull();
        const h1 = screen.getByRole('heading', { level: 1 });
        expect(within(h1.parentElement!).getByRole('link', { name: '3 từ trong ảnh' }).getAttribute('href')).toBe('/anh-hom-nay');
        expect(h1.textContent).toMatch(/^Guten (Morgen|Tag|Abend), Lan!$/);
        expect(h1.getAttribute('lang')).toBe('de');
    });

    it('tên quá dài và khách xem thử (chỉ xem hay đủ tính năng): chào không kèm tên', async () => {
        for (const toi of [toiBeta({ name: 'Nguyễn Hoàng Phương Uyên' }), toiBeta({ guest: true }), toiBeta({ shared: true, name: 'Khách xem thử' })]) {
            mo({ toi });
            await khoiOn();
            await waitFor(() => expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/^Guten (Morgen|Tag|Abend)!$/));
            cleanup();
        }
    });

    it('chưa có ảnh hoặc ảnh lỗi: hai khối việc vẫn có, không có vùng ảnh, không báo lỗi', async () => {
        for (const anh of [() => ({ json: { data: null } }), () => ({ status: 500, json: { code: 'loi', message: '' } })]) {
            mo({ anh });
            await nutOn();
            await waitFor(() => expect(document.querySelector('[data-hom-nay-l] .animate-pulse')).toBeNull());
            expect(screen.queryByRole('region', { name: 'Ảnh hôm nay' })).toBeNull();
            expect(screen.queryByRole('alert')).toBeNull();
            cleanup();
        }
    });

    it('đang tải thì có khung xương; lỗi thì báo và Thử lại tải được', async () => {
        let hong = true;
        giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiBeta() } }),
            'GET /api/v1/hom-nay': () => (hong ? { status: 500, json: { code: 'loi', message: '' } } : { json: { data: homNayMau() } }),
            'GET /api/v1/anh-hom-nay': () => ({ json: { data: null } }),
        });
        renderAppCoTaiKhoan('/hom-nay');
        expect(document.querySelector('[data-khung-xuong]')?.getAttribute('role')).toBe('status');
        const lai = await screen.findByRole('button', { name: 'Thử lại' });
        hong = false;
        fireEvent.click(lai);
        await nutOn();
    });

    it('kéo xuống là Tiến độ (h2, 14 ngày, đường lên đỉnh, đến hạn); chuỗi ngày không còn ở đây; không lặp lối vào khoá học', async () => {
        mo({ doi: khoa(BAI) });
        await nutOn();
        const tien = screen.getByRole('region', { name: 'Tiến độ' });
        expect(tien.id).toBe('tien-do');
        expect(within(tien).getByRole('tablist', { name: 'Chọn ngày' })).toBeTruthy();
        expect(within(tien).getByRole('heading', { level: 2, name: 'Đường lên đỉnh' })).toBeTruthy();
        expect(within(tien).getByRole('heading', { level: 2, name: 'Đến hạn theo chủ đề' })).toBeTruthy();
        expect(within(tien).queryByText(/Dấu tích đỏ/)).toBeNull();
        expect(within(tien).queryByText(/Hiện tại|Đóng băng/)).toBeNull();
        expect(within(tien).queryByRole('region', { name: 'Huy hiệu' })).toBeNull();
        expect(within(tien).queryByRole('link', { name: /khoá học/i })).toBeNull();
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    });

    it('đợt 16: /thanh-tich chuyển về Hôm nay và cuộn tới khối Tiến độ', async () => {
        const cuon = vi.fn();
        Element.prototype.scrollIntoView = cuon;
        giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiBeta() } }),
            'GET /api/v1/hom-nay': () => ({ json: { data: homNayMau() } }),
            'GET /api/v1/anh-hom-nay': () => ({ json: { data: anhMau() } }),
        });
        renderAppCoTaiKhoan('/thanh-tich');
        await nutOn();
        expect(screen.getByTestId('duong-dan').textContent).toBe('/hom-nay');
        await waitFor(() => expect(cuon).toHaveBeenCalled());
        expect(cuon.mock.contexts[0]).toBe(document.getElementById('tien-do'));
        // @ts-expect-error dọn hàm giả
        delete Element.prototype.scrollIntoView;
    });
});
