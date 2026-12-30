import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { giaApi, type LanGoi, type Tuyen } from '../../test/fakeApi';
import { toiBeta } from '../../test/goiGia';
import { homNayMau } from '../../test/noiDungGia';
import { renderAppCoTaiKhoan } from '../../test/render';
import { datLaiChoTest, guiDi, themLuot, type LuotCham } from '../lib/hangCho';
import type { HomNayData } from '../lib/hoc';
import type { Toi } from '../state/taiKhoan';

// Đợt 27 (docs/viec-giao-dien-l-dot-27.md mục 2.1): lửa chuỗi ở thanh trên, mọi màn, thay cho mục Chuỗi ở Hôm nay.
const NHAN = /^Chuỗi \d+ ngày/;
let toi: Toi;
const mo = async (o: { toi?: Partial<Toi>; homNay?: Partial<HomNayData>; duong?: string; tuyen?: Record<string, Tuyen> } = {}): Promise<LanGoi[]> => {
    toi = toiBeta({ streak: 12, streak_today: true, ...o.toi });
    const goi = giaApi({
        'GET /api/v1/toi': () => ({ json: { data: toi } }),
        'GET /api/v1/hom-nay': () => ({ json: { data: homNayMau({ streak: 12, streak_longest: 21, ...o.homNay }) } }),
        ...o.tuyen,
    });
    renderAppCoTaiKhoan(o.duong ?? '/cai-dat');
    await screen.findByRole('button', { name: 'Tài khoản' });
    return goi;
};
const lua = () => screen.findByRole('button', { name: NHAN });
const oNgay = () => [...document.querySelectorAll('[data-ngay]')].map((e) => e.getAttribute('data-ngay'));

beforeEach(async () => {
    document.documentElement.dataset.skin = 'l';
    await datLaiChoTest();
});
afterEach(async () => {
    delete document.documentElement.dataset.skin;
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    await datLaiChoTest();
});

describe('Lửa chuỗi: nút ở thanh trên', () => {
    it('đã học hôm nay: lửa sáng; chưa học: lửa chỉ có nét; tên đọc nói rõ, không chỉ bằng màu', async () => {
        await mo();
        const nut = await lua();
        expect(nut.textContent).toBe('12');
        expect(nut.getAttribute('data-lua')).toBe('sang');
        expect(nut.getAttribute('aria-label')).toBe('Chuỗi 12 ngày, hôm nay đã học');
        cleanup();
        await mo({ toi: { streak_today: false } });
        const tat = await lua();
        expect(tat.getAttribute('data-lua')).toBe('tat');
        expect(tat.getAttribute('aria-label')).toBe('Chuỗi 12 ngày, hôm nay chưa học');
    });

    it('trên 999 thì ghi 999+; khách xem thử và hồ sơ cũ không có số chuỗi thì không hiện nút', async () => {
        await mo({ toi: { streak: 1203 } });
        expect((await lua()).textContent).toBe('999+');
        for (const t of [{ guest: true as const, streak: undefined }, { streak: undefined }]) {
            cleanup();
            await mo({ toi: t });
            expect(screen.queryByRole('button', { name: NHAN })).toBeNull();
        }
    });

    it('gửi xong lượt chấm: số và lửa đổi ngay, không gọi lại /toi', async () => {
        const goi = await mo({
            toi: { streak: 4, streak_today: false },
            tuyen: {
                'POST /api/v1/hoc/luot-cham': () => ({
                    json: { data: { received: 1, duplicates: 0, skipped: [], coins: 0, too_fast: 0, cards: [], today: { reviewed: 1, goal: 20, coins: 0, streak: 5 } } },
                }),
            },
        });
        expect((await lua()).textContent).toBe('4');
        const luot: LuotCham = { uid: '01JDTEST0000000000000000L1', card_id: 1, session_id: null, mode: 'flashcard', rating: 2, reviewed_at_ms: 1, duration_ms: 900 };
        await act(async () => {
            await themLuot(luot);
            await guiDi();
        });
        await waitFor(() => expect(screen.getByRole('button', { name: NHAN }).getAttribute('aria-label')).toBe('Chuỗi 5 ngày, hôm nay đã học'));
        expect(goi.filter((g) => g.method === 'GET' && g.url.endsWith('/toi'))).toHaveLength(1);
    });

    it('app mở qua đêm: quay lại vào ngày mới thì tải lại hồ sơ; cùng ngày thì không', async () => {
        vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-22T15:00:00Z') });
        const goi = await mo();
        const soLan = () => goi.filter((g) => g.method === 'GET' && g.url.endsWith('/toi')).length;
        await lua();
        fireEvent(document, new Event('visibilitychange'));
        expect(soLan()).toBe(1);
        toi = toiBeta({ streak: 12, streak_today: false });
        vi.setSystemTime(new Date('2026-12-22T23:30:00Z')); // 06:30 sáng 23/12 ở Việt Nam
        fireEvent(document, new Event('visibilitychange'));
        await waitFor(() => expect(screen.getByRole('button', { name: NHAN }).getAttribute('data-lua')).toBe('tat'));
        expect(soLan()).toBe(2);
    });
});

describe('Lửa chuỗi: phiếu tuần này', () => {
    it('số ngày, bảy ô từ thứ Hai, chuỗi dài nhất; không có lượt đóng băng thì không nói tới; đóng thì tiêu điểm về nút', async () => {
        await mo();
        const nut = await lua();
        fireEvent.click(nut);
        const phieu = await screen.findByRole('dialog', { name: '12 ngày liên tiếp' });
        const tuan = await within(phieu).findByRole('list', { name: 'Tuần này' });
        // homNayMau: hôm nay thứ Sáu 27/11/2026, đã ôn 8 thẻ; cả tuần đều học
        expect(oNgay()).toEqual(['hoc', 'hoc', 'hoc', 'hoc', 'hoc', 'toi', 'toi']);
        expect(within(tuan).getByText('Thứ Hai: có học')).toBeTruthy();
        expect(within(phieu).getByText('21 ngày')).toBeTruthy();
        expect(within(phieu).queryByText('Đóng băng chuỗi')).toBeNull();
        expect(within(phieu).queryByRole('link')).toBeNull();
        fireEvent.click(within(phieu).getByRole('button', { name: 'Đóng' }));
        expect(document.activeElement).toBe(nut);
    });

    it('chưa học hôm nay: ô hôm nay viền đứt, nhắc giữ chuỗi và nút Ôn ngay; có lượt đóng băng thì ghi số lượt', async () => {
        const days = homNayMau().days.map((d) => (d.kind === 'today' ? { ...d, count: 0 } : d));
        await mo({ toi: { streak_today: false }, homNay: { days, reviewed_today: 0, freezes: 2 } });
        fireEvent.click(await lua());
        const phieu = await screen.findByRole('dialog');
        await within(phieu).findByRole('list');
        expect(oNgay()[4]).toBe('nay');
        expect(within(phieu).getByText('Hôm nay bạn chưa học. Chỉ cần ôn một thẻ là giữ được chuỗi.')).toBeTruthy();
        expect(within(phieu).getByRole('link', { name: 'Ôn ngay' }).getAttribute('href')).toBe('/hoc');
        expect(within(phieu).getByText('còn 2 lượt')).toBeTruthy();
    });

    it('chưa có chuỗi: tiêu đề và lời nhắc khác; ngày nghỉ theo lịch: nói không mất chuỗi, không giục ôn', async () => {
        await mo({ toi: { streak: 0, streak_today: false }, homNay: { streak: 0, streak_longest: 0 } });
        fireEvent.click(await lua());
        const phieu = await screen.findByRole('dialog', { name: 'Chưa có chuỗi ngày' });
        expect(within(phieu).getByText('Ôn một thẻ hôm nay để có ngày đầu tiên.')).toBeTruthy();
        cleanup();
        await mo({ toi: { streak_today: false }, homNay: { rest_day: true } });
        fireEvent.click(await lua());
        expect(await screen.findByText('Hôm nay là ngày nghỉ theo lịch, không học cũng không mất chuỗi.')).toBeTruthy();
        expect(within(screen.getByRole('dialog')).queryByRole('link', { name: 'Ôn ngay' })).toBeNull();
    });

    it('không tải được tuần này: vẫn có số ngày, có nút Thử lại', async () => {
        await mo({ tuyen: { 'GET /api/v1/hom-nay': () => ({ status: 500, json: { code: 'loi', message: '' } }) } });
        fireEvent.click(await lua());
        const phieu = await screen.findByRole('dialog', { name: '12 ngày liên tiếp' });
        expect(await within(phieu).findByRole('button', { name: 'Thử lại' })).toBeTruthy();
    });
});
