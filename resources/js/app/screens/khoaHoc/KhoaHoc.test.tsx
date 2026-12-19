// Đức–Anh đợt 3: màn Khoá học (danh sách, chương, phần) và dòng khoá học ở Hôm nay. Dữ liệu giả tự viết.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ThemHomNay } from '../../components/HomNayChung';
import type { HomNayData } from '../../lib/hoc';
import type { ChuongChiTiet, DanhSachKhoaHoc, PhanChiTiet } from '../../lib/khoaHoc';
import { giaApi, toiMau } from '../../../test/fakeApi';
import { renderAppCoTaiKhoan } from '../../../test/render';
import { t } from '../../i18n';

const chuong = (code: string, level: number, doi: Partial<DanhSachKhoaHoc['data']['chapters'][number]> = {}) => ({
    code,
    level,
    sublevel: null,
    title_de: `Titel ${code}`,
    title_en: `Title ${code}`,
    title_vi: null,
    hours: 8,
    theme: null,
    routes: ['R01'],
    blocks: 4,
    ...doi,
});

const danhSach = (doi: Partial<DanhSachKhoaHoc['meta']> = {}): DanhSachKhoaHoc => ({
    data: {
        chapters: [chuong('K01', 1, { sublevel: 'A1.1', routes: ['R01', 'R02'] }), chuong('K13', 2, { routes: ['R02'], locked: true })],
        routes: [
            { id: 'R01', theme: 'Erste Kontakte' },
            { id: 'R02', theme: 'Dinge' },
        ],
    },
    meta: { done: { K01: 2 }, next: null, ...doi },
});

const chiTiet: ChuongChiTiet = {
    data: {
        code: 'K01',
        level: 1,
        sublevel: 'A1.1',
        title_de: 'Hallo!',
        title_en: 'Hello!',
        title_vi: null,
        hours: 8,
        theme: 'Erste Kontakte',
        grammar: ['sein'],
        prev: null,
        next: 'K02',
        sections: [
            { code: 'K01.S00', kind: 'overview', lesson_code: null, title_de: 'Überblick', title_en: 'Overview', blocks: [] },
            {
                code: 'K01.S01',
                kind: 'lesson',
                lesson_code: 'K01A',
                title_de: 'Guten Tag!',
                title_en: 'Greeting',
                blocks: [
                    { code: 'K01.S01.B00', kind: 'goals', title_de: 'Lernziele', title_en: 'Goals' },
                    { code: 'K01.S01.B01', kind: 'exercises', title_de: 'Übungen', title_en: 'Exercises' },
                ],
            },
        ],
    },
    meta: { done: ['K01.S01.B00', 'K01.S01.B01'] },
};

const phan = (doi: Partial<PhanChiTiet['data']> = {}): PhanChiTiet => ({
    data: {
        chapter: { code: 'K01', level: 1, title_de: 'Hallo!', title_en: 'Hello!' },
        code: 'K01.S01',
        kind: 'lesson',
        lesson_code: 'K01A',
        title_de: 'Guten Tag!',
        title_en: 'Greeting',
        intro: null,
        blocks: [
            { code: 'K01.S01.B00', kind: 'goals', title_de: 'Lernziele', title_en: 'Goals', body: 'Sie lernen **grüßen**.' },
            { code: 'K01.S01.B01', kind: 'grammar', title_de: 'Grammatik', title_en: null, body: null, lesson: { slug: 'lw-k01a-grammatik', title: 'K01A' } },
            { code: 'K01.S01.B02', kind: 'exercises', title_de: 'Übungen', title_en: null, body: null, set: { slug: 'lw-k01-s01-b02', items: 73 } },
            { code: 'K01.S01.B03', kind: 'script', title_de: 'Hörtext', title_en: null, body: 'A: Hallo!', hidden: true },
        ],
        prev: { section: 'S00', title_de: 'Überblick' },
        next: { section: 'S02', title_de: 'Woher?' },
        ...doi,
    },
    meta: { done: [] },
});

function mo(tuyen: Parameters<typeof giaApi>[0]) {
    return giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau() } }), ...tuyen });
}

describe('Danh sách khoá học', () => {
    it('gom theo cấp, tiến độ, dấu khoá; Học tiếp có link', async () => {
        mo({ 'GET /api/v1/khoa-hoc': () => ({ json: danhSach({ next: { chapter: 'K01', section: 'S02', title_de: 'Woher?', title_en: null } }) }) });
        renderAppCoTaiKhoan('/khoa-hoc');
        expect(await screen.findByRole('heading', { level: 2, name: 'A1' })).toBeTruthy();
        expect(screen.getByRole('heading', { level: 2, name: 'A2' })).toBeTruthy();
        const k01 = screen.getByRole('link', { name: /K01 · Titel K01/ });
        expect(k01.getAttribute('href')).toBe('/khoa-hoc/K01');
        expect(within(k01).getByText('2/4')).toBeTruthy();
        // Đợt 11: dòng phụ của dòng thư viện thành title (DongThuVien dùng chung)
        expect(k01.getAttribute('title')).toBe('Title K01 · A1.1 · 8 giờ');
        expect(within(screen.getByRole('link', { name: /K13/ })).getByText(t('goi.khoa'))).toBeTruthy();
        const hoc = within(screen.getByRole('region', { name: 'Học tiếp' })).getByRole('link', { name: 'Học tiếp' });
        expect(hoc.getAttribute('href')).toBe('/khoa-hoc/K01/S02');
    });

    it('lọc cấp, lọc chủ đề, lọc không khớp', async () => {
        mo({ 'GET /api/v1/khoa-hoc': () => ({ json: danhSach() }) });
        renderAppCoTaiKhoan('/khoa-hoc');
        await screen.findByRole('heading', { level: 2, name: 'A1' });
        expect(screen.queryByRole('region', { name: 'Học tiếp' })).toBeNull();

        fireEvent.click(within(screen.getByRole('group', { name: 'Lọc theo cấp' })).getByRole('button', { name: 'A2' }));
        expect(screen.queryByRole('heading', { level: 2, name: 'A1' })).toBeNull();
        expect(screen.getByRole('link', { name: /K13/ })).toBeTruthy();

        fireEvent.change(screen.getByRole('combobox', { name: 'Chủ đề' }), { target: { value: 'R01' } });
        expect(screen.getByText('Không có chương nào khớp bộ lọc.')).toBeTruthy();

        fireEvent.click(screen.getByRole('button', { name: 'Tất cả' }));
        expect(screen.getByRole('link', { name: /K01/ })).toBeTruthy();
        expect(screen.queryByRole('link', { name: /K13/ })).toBeNull();
    });

    it('chưa có chương', async () => {
        mo({ 'GET /api/v1/khoa-hoc': () => ({ json: { data: { chapters: [], routes: [] }, meta: { done: {}, next: null } } }) });
        renderAppCoTaiKhoan('/khoa-hoc');
        expect(await screen.findByText('Chưa có chương nào.')).toBeTruthy();
    });
});

describe('Một chương', () => {
    it('các phần, số khối đã xong, chương sau, ngữ pháp', async () => {
        mo({ 'GET /api/v1/khoa-hoc/K01': () => ({ json: chiTiet }) });
        renderAppCoTaiKhoan('/khoa-hoc/K01');
        expect(await screen.findByRole('heading', { level: 1, name: 'K01 · Hallo!' })).toBeTruthy();
        expect(screen.getByRole('progressbar', { name: 'Đã xong 100% chương này' })).toBeTruthy();
        expect(screen.getByText('sein')).toBeTruthy();
        const ds = within(screen.getByRole('region', { name: 'Các phần' })).getAllByRole('link');
        expect(ds.map((a) => a.getAttribute('href'))).toEqual(['/khoa-hoc/K01/S00', '/khoa-hoc/K01/S01']);
        expect(within(ds[1]).getByText('2/2')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Chương sau · K02' }).getAttribute('href')).toBe('/khoa-hoc/K02');
    });

    it('403 thì mời nâng cấp; mã sai mẫu thì không thấy', async () => {
        mo({ 'GET /api/v1/khoa-hoc/K13': () => ({ status: 403, json: { code: 'can_goi', kind: 'chapter', need: 'premium', message: '' } }) });
        renderAppCoTaiKhoan('/khoa-hoc/K13');
        expect(await screen.findByText('Chương này thuộc gói Premium.')).toBeTruthy();
    });
});

describe('Một phần', () => {
    it('markdown, lời thoại trong details, link làm bài (73 câu: hai link), bài ngữ pháp', async () => {
        mo({ 'GET /api/v1/khoa-hoc/K01/S01': () => ({ json: phan() }) });
        renderAppCoTaiKhoan('/khoa-hoc/K01/S01');
        expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy();
        expect(screen.getByText('grüßen').tagName).toBe('STRONG');
        expect(screen.getByText('A: Hallo!').closest('details')?.open).toBe(false);
        const lam = screen.getByRole('link', { name: 'Làm bài (60 câu)' }).getAttribute('href') ?? '';
        const u = new URL(lam, 'http://x');
        expect(u.pathname).toBe('/bai-tap/lam');
        expect(Object.fromEntries(u.searchParams)).toEqual({ bo: 'lw-k01-s01-b02', 'thu-tu': '1', n: '60', ve: '/khoa-hoc/K01/S01' });
        expect(new URL(screen.getByRole('link', { name: 'Câu 61–73' }).getAttribute('href') ?? '', 'http://x').searchParams.get('tu')).toBe('60');
        expect(screen.getByRole('link', { name: 'Mở bài ngữ pháp' }).getAttribute('href')).toBe('/ngu-phap/lw-k01a-grammatik');
        expect(screen.getByRole('link', { name: 'Phần sau' }).getAttribute('href')).toBe('/khoa-hoc/K01/S02');
    });

    it('bấm Xong gửi PUT đúng thân và đổi trạng thái; lỗi thì giữ nguyên', async () => {
        let loi = false;
        const goi = mo({
            'GET /api/v1/khoa-hoc/K01/S01': () => ({ json: phan() }),
            'PUT /api/v1/khoa-hoc/K01/S01/xong': () => (loi ? { status: 500, json: { message: '' } } : { json: { data: { done: ['K01.S01.B00'] } } }),
        });
        renderAppCoTaiKhoan('/khoa-hoc/K01/S01');
        const khoi = await screen.findByRole('region', { name: /Lernziele/ });
        fireEvent.click(within(khoi).getByRole('button', { name: 'Đánh dấu xong' }));
        await waitFor(() => expect(within(khoi).getByRole('button', { name: 'Đã xong' }).getAttribute('aria-pressed')).toBe('true'));
        expect(goi.find((g) => g.method === 'PUT')?.body).toEqual({ done: true, block: 'B00' });

        loi = true;
        fireEvent.click(within(khoi).getByRole('button', { name: 'Đã xong' }));
        expect(await screen.findByRole('alert')).toBeTruthy();
        expect(within(khoi).getByRole('button', { name: 'Đã xong' })).toBeTruthy();
    });

    it('Xong phần này: PUT không có block rồi sang phần kế', async () => {
        const goi = mo({
            'GET /api/v1/khoa-hoc/K01/S01': () => ({ json: phan() }),
            'GET /api/v1/khoa-hoc/K01/S02': () => ({ json: phan({ code: 'K01.S02', title_de: 'Woher?', blocks: [], prev: null, next: null }) }),
            'PUT /api/v1/khoa-hoc/K01/S01/xong': () => ({ json: { data: { done: ['K01.S01.B00'] } } }),
        });
        renderAppCoTaiKhoan('/khoa-hoc/K01/S01');
        fireEvent.click(await screen.findByRole('button', { name: 'Xong phần này' }));
        expect(await screen.findByRole('heading', { level: 1, name: /Woher/ })).toBeTruthy();
        expect(goi.find((g) => g.method === 'PUT')?.body).toEqual({ done: true });
    });

    it('đợt 7a: khối có bài nghe: trình phát và link chép chính tả; khối không có thì không', async () => {
        const p = phan();
        p.data.blocks = [
            { code: 'K01.S01.B04', kind: 'dialog', title_de: 'Dialog', title_en: 'Dialogue', body: '| Wer | Deutsch |', clip: { id: 31, audio_url: '/audio/nghe/lernweb/K01.S01.B04.wav' } },
            { code: 'K01.S01.B03', kind: 'script', title_de: 'Hörtext', title_en: null, body: 'A: Hallo!', hidden: true },
        ];
        mo({ 'GET /api/v1/khoa-hoc/K01/S01': () => ({ json: p }) });
        renderAppCoTaiKhoan('/khoa-hoc/K01/S01');
        expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy();
        expect(screen.getByLabelText('Nghe đoạn này').getAttribute('src')).toBe('/audio/nghe/lernweb/K01.S01.B04.wav');
        expect(screen.getAllByLabelText('Nghe đoạn này')).toHaveLength(1);
        expect(screen.getByRole('link', { name: 'Luyện chép chính tả bài này' }).getAttribute('href')).toBe('/nghe/31');
    });

    it('đợt 7b: khối có bài nghe giọng máy: nút nghe lời thoại, không có audio, vẫn có link chép chính tả', async () => {
        const p = phan();
        p.data.blocks = [
            { code: 'K01.S01.B04', kind: 'dialog', title_de: 'Dialog', title_en: 'Dialogue', body: '| Wer | Deutsch |', clip: { id: 31, audio_url: null, tts: true, lines: [{ speaker: 'Ana', text: 'Hallo!' }] } },
        ];
        mo({ 'GET /api/v1/khoa-hoc/K01/S01': () => ({ json: p }) });
        renderAppCoTaiKhoan('/khoa-hoc/K01/S01');
        expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Nghe lời thoại' })).toBeTruthy();
        expect(screen.queryByLabelText('Nghe đoạn này')).toBeNull();
        expect(screen.getByRole('link', { name: 'Luyện chép chính tả bài này' }).getAttribute('href')).toBe('/nghe/31');
    });
});

describe('Dòng khoá học ở Hôm nay', () => {
    const ve = (course: HomNayData['course']) =>
        render(
            <MemoryRouter>
                <ThemHomNay d={{ days: [], due: 0, course } as unknown as HomNayData} />
            </MemoryRouter>,
        );

    it('chưa học: link tới danh sách; có Học tiếp: link tới phần', () => {
        const { unmount } = ve({ next: null });
        expect(screen.getByRole('link', { name: 'Khoá học theo chương A1–C2' }).getAttribute('href')).toBe('/khoa-hoc');
        unmount();
        ve({ next: { chapter: 'K03', section: 'S01', title_de: 'Im Klassenzimmer', title_en: null } });
        expect(screen.getByRole('link', { name: 'Khoá học: học tiếp K03 · Im Klassenzimmer' }).getAttribute('href')).toBe('/khoa-hoc/K03/S01');
    });
});
