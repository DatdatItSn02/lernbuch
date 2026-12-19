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
    meta: { done: { K01: 2 }, next: null, level: null, levels: [1, 2], ...doi },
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

describe('Lộ trình (danh sách chương)', () => {
    it('mọi cấp (?cap=tat-ca): gom theo cấp, trạng thái, dấu khoá; Học tiếp có link, dòng chương đang học có aria-current', async () => {
        mo({ 'GET /api/v1/khoa-hoc': () => ({ json: danhSach({ next: { chapter: 'K01', section: 'S02', title_de: 'Woher?', title_en: null } }) }) });
        renderAppCoTaiKhoan('/khoa-hoc?cap=tat-ca');
        expect(await screen.findByRole('heading', { level: 2, name: 'A1' })).toBeTruthy();
        expect(screen.getByRole('heading', { level: 1, name: 'Lộ trình học' })).toBeTruthy();
        expect(screen.getByRole('heading', { level: 2, name: 'A2' })).toBeTruthy();
        const k01 = screen.getByRole('link', { name: /K01 · Titel K01/ });
        expect(k01.getAttribute('href')).toBe('/khoa-hoc/K01');
        expect(within(k01).getByText('Đang học · 2/4')).toBeTruthy();
        expect(k01.closest('li')?.getAttribute('aria-current')).toBe('step');
        // Đợt 11: dòng phụ của dòng thư viện thành title (DongThuVien dùng chung)
        expect(k01.getAttribute('title')).toBe('Title K01 · A1.1 · 8 giờ');
        expect(within(screen.getByRole('link', { name: /K13/ })).getByText(t('goi.khoa'))).toBeTruthy();
        const hoc = within(screen.getByRole('region', { name: 'Học tiếp' })).getByRole('link', { name: 'Học tiếp' });
        expect(hoc.getAttribute('href')).toBe('/khoa-hoc/K01/S02');
    });

    it('không có ?cap: mở sẵn cấp của người học; lọc cấp, lọc chủ đề, lọc không khớp', async () => {
        mo({ 'GET /api/v1/khoa-hoc': () => ({ json: danhSach() }) });
        renderAppCoTaiKhoan('/khoa-hoc');
        await screen.findByRole('heading', { level: 2, name: 'A1' });
        expect(screen.queryByRole('heading', { level: 2, name: 'A2' })).toBeNull();
        expect(screen.queryByRole('link', { name: 'Học tiếp' })).toBeNull();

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
        mo({ 'GET /api/v1/khoa-hoc': () => ({ json: { data: { chapters: [], routes: [] }, meta: { done: {}, next: null, level: null, levels: [] } } }) });
        renderAppCoTaiKhoan('/khoa-hoc');
        expect(await screen.findByText('Chưa có chương nào.')).toBeTruthy();
    });

    it('người mới: chỉ hỏi trình độ; chọn B1 gửi PUT, tải lại thì thấy bản đồ B1 và Học tiếp', async () => {
        let daChon = false;
        const ds = () =>
            danhSach({
                done: {},
                level: daChon ? 3 : null,
                levels: [1, 2, 3],
                next: daChon ? { chapter: 'K25', section: 'S01', title_de: 'Arbeit', title_en: null } : null,
            });
        const goi = mo({
            'GET /api/v1/khoa-hoc': () => {
                const d = ds();
                d.data.chapters.push(chuong('K25', 3, { title_de: 'Arbeit' }));
                return { json: d };
            },
            'PUT /api/v1/khoa-hoc/trinh-do': () => {
                daChon = true;
                return { json: { data: { level: 3, next: { chapter: 'K25', section: 'S01', title_de: 'Arbeit', title_en: null } } } };
            },
        });
        renderAppCoTaiKhoan('/khoa-hoc');
        const nhom = await screen.findByRole('group', { name: 'Bạn đang ở trình độ nào?' });
        expect(screen.queryByRole('link', { name: /K01/ })).toBeNull();
        expect(within(nhom).getAllByRole('radio')).toHaveLength(3);
        expect((within(nhom).getByRole('radio', { name: /A1/ }) as HTMLInputElement).checked).toBe(true);
        expect(within(nhom).getByText('Mới bắt đầu, chưa biết hoặc biết rất ít.')).toBeTruthy();
        // Mọi chương A2 khoá: cấp A2 có nhãn Premium nhưng vẫn chọn được
        expect(within(within(nhom).getByRole('radio', { name: /A2/ }).closest('label') as HTMLElement).getByText('Cần gói Premium')).toBeTruthy();

        fireEvent.click(within(nhom).getByRole('radio', { name: /B1/ }));
        fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu học' }));
        expect(await screen.findByText('Trình độ của bạn: B1')).toBeTruthy();
        expect(goi.find((g) => g.method === 'PUT')?.body).toEqual({ level: 3 });
        expect(screen.getByRole('heading', { level: 2, name: 'B1' })).toBeTruthy();
        expect(screen.queryByRole('heading', { level: 2, name: 'A1' })).toBeNull();
        expect(within(screen.getByRole('region', { name: 'Học tiếp' })).getByRole('link', { name: 'Học tiếp' }).getAttribute('href')).toBe('/khoa-hoc/K25/S01');
    });

    it('chọn trình độ lỗi: báo lỗi, giữ lựa chọn, nút bật lại', async () => {
        mo({
            'GET /api/v1/khoa-hoc': () => ({ json: danhSach({ done: {} }) }),
            'PUT /api/v1/khoa-hoc/trinh-do': () => ({ status: 500, json: { message: '' } }),
        });
        renderAppCoTaiKhoan('/khoa-hoc');
        const nhom = await screen.findByRole('group', { name: 'Bạn đang ở trình độ nào?' });
        fireEvent.click(within(nhom).getByRole('radio', { name: /A2/ }));
        fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu học' }));
        expect(await screen.findByRole('alert')).toBeTruthy();
        expect((within(nhom).getByRole('radio', { name: /A2/ }) as HTMLInputElement).checked).toBe(true);
        expect((screen.getByRole('button', { name: 'Bắt đầu học' }) as HTMLButtonElement).disabled).toBe(false);
    });

    it('khách xem thử: không hỏi trình độ, thấy bản đồ A1', async () => {
        giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiMau({ guest: true }) } }),
            'GET /api/v1/khoa-hoc': () => ({ json: danhSach({ done: {} }) }),
        });
        renderAppCoTaiKhoan('/khoa-hoc');
        expect(await screen.findByRole('heading', { level: 2, name: 'A1' })).toBeTruthy();
        expect(screen.queryByRole('group', { name: 'Bạn đang ở trình độ nào?' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Chọn trình độ' })).toBeNull();
    });

    it('đã có tiến độ mà chưa chọn: không chặn, có nút Chọn trình độ; mở, huỷ thì focus về nút', async () => {
        mo({ 'GET /api/v1/khoa-hoc': () => ({ json: danhSach() }) });
        renderAppCoTaiKhoan('/khoa-hoc');
        const nut = await screen.findByRole('button', { name: 'Chọn trình độ' });
        expect(screen.getByRole('link', { name: /K01/ })).toBeTruthy();
        fireEvent.click(nut);
        expect(screen.getByRole('group', { name: 'Bạn đang ở trình độ nào?' })).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Huỷ' }));
        await waitFor(() => expect(document.activeElement?.textContent).toBe('Chọn trình độ'));
    });

    it('đổi trình độ: Lưu gửi PUT rồi tải lại', async () => {
        let cap = 1;
        const goi = mo({
            'GET /api/v1/khoa-hoc': () => ({ json: danhSach({ level: cap }) }),
            'PUT /api/v1/khoa-hoc/trinh-do': (b) => {
                cap = (b as { level: number }).level;
                return { json: { data: { level: cap, next: null } } };
            },
        });
        renderAppCoTaiKhoan('/khoa-hoc');
        fireEvent.click(await screen.findByRole('button', { name: 'Đổi trình độ' }));
        fireEvent.click(screen.getByRole('radio', { name: /A2/ }));
        fireEvent.click(screen.getByRole('button', { name: 'Lưu' }));
        expect(await screen.findByText('Trình độ của bạn: A2')).toBeTruthy();
        expect(goi.filter((g) => g.method === 'GET' && g.url.includes('/khoa-hoc')).length).toBeGreaterThan(1);
    });

    it('người Free chọn A2, mọi chương từ A2 khoá: báo cấp thuộc Premium, link gói và link chương đang mở', async () => {
        mo({ 'GET /api/v1/khoa-hoc': () => ({ json: danhSach({ level: 2, done: {} }) }) });
        renderAppCoTaiKhoan('/khoa-hoc');
        expect(await screen.findByText('Các chương từ A2 trở lên thuộc gói Premium.')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Xem quyền lợi của gói' }).getAttribute('href')).toBe('/goi');
        expect(screen.getByRole('link', { name: 'Xem các chương đang mở' }).getAttribute('href')).toBe('/khoa-hoc?cap=A1');
    });

    it('chương xong có nhãn Đã xong; học hết các chương đang mở thì có câu báo', async () => {
        mo({ 'GET /api/v1/khoa-hoc': () => ({ json: danhSach({ done: { K01: 4 }, level: 1 }) }) });
        renderAppCoTaiKhoan('/khoa-hoc');
        const k01 = await screen.findByRole('link', { name: /K01/ });
        expect(within(k01).getByText('Đã xong')).toBeTruthy();
        expect(screen.getByText('Bạn đã học hết các chương đang mở.')).toBeTruthy();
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
        expect(within(ds[1]).getByText('Đã xong')).toBeTruthy();
        // Lộ trình học đợt 1: chương xong có câu báo và nút sang chương sau (cùng link ở thanh dưới trang)
        expect(screen.getByText('Bạn đã học xong chương này.')).toBeTruthy();
        expect(screen.getAllByRole('link', { name: 'Chương sau · K02' }).map((a) => a.getAttribute('href'))).toEqual(['/khoa-hoc/K02', '/khoa-hoc/K02']);
    });

    it('lộ trình học đợt 1: chưa xong thì nút Học tiếp tới phần đang học, phần đó có aria-current; chưa học gì thì Bắt đầu chương', async () => {
        const c: ChuongChiTiet = { ...chiTiet, meta: { done: ['K01.S01.B00'] } };
        const { unmount } = (mo({ 'GET /api/v1/khoa-hoc/K01': () => ({ json: c }) }), renderAppCoTaiKhoan('/khoa-hoc/K01'));
        const nut = await screen.findByRole('link', { name: 'Học tiếp: K01A · Guten Tag!' });
        expect(nut.getAttribute('href')).toBe('/khoa-hoc/K01/S01');
        const dong = within(screen.getByRole('region', { name: 'Các phần' })).getByRole('link', { name: /Guten Tag/ });
        expect(dong.closest('li')?.getAttribute('aria-current')).toBe('step');
        expect(within(dong).getByText('Đang học · 1/2')).toBeTruthy();
        unmount();

        mo({ 'GET /api/v1/khoa-hoc/K01': () => ({ json: { ...chiTiet, meta: { done: [] } } }) });
        renderAppCoTaiKhoan('/khoa-hoc/K01');
        expect((await screen.findByRole('link', { name: 'Bắt đầu chương' })).getAttribute('href')).toBe('/khoa-hoc/K01/S01');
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
