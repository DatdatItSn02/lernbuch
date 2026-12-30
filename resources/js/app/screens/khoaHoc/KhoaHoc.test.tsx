// Đức–Anh đợt 3: màn Khoá học (danh sách, chương, phần) và dòng khoá học ở Hôm nay. Dữ liệu giả tự viết.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ThemHomNay } from '../../components/HomNayChung';
import type { HomNayData } from '../../lib/hoc';
import type { ChuongChiTiet, DanhSachKhoaHoc, PhanChiTiet } from '../../lib/khoaHoc';
import { giaApi, toiMau } from '../../../test/fakeApi';
import { renderAppCoTaiKhoan } from '../../../test/render';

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
    meta: { done: ['K01.S01.B00', 'K01.S01.B01'], position: { index: 1, total: 12, stage: 1, stages: 2 }, after: { code: 'K02', title_de: 'Familie' } },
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

// Lộ trình học đợt 1c: một chặng mỗi lần, giai đoạn theo nửa cấp, đường đi dọc, thẻ "Bạn đang ở đây", mốc, ô về đích
const haiGiaiDoan = (doi: Partial<DanhSachKhoaHoc['meta']> = {}): DanhSachKhoaHoc => ({
    data: {
        chapters: [
            chuong('K01', 1, { sublevel: 'A1.1', title_de: 'Hallo!', routes: ['R01'] }),
            chuong('K02', 1, { sublevel: 'A1.1', title_de: 'Familie', routes: ['R02'], hours: null }),
            chuong('K07', 1, { sublevel: 'A1.2', title_de: 'Wohnen', routes: ['R02'], hours: 11 }),
            chuong('K13', 2, { sublevel: 'A2.1', routes: ['R02'], locked: true }),
        ],
        routes: [
            { id: 'R01', theme: 'Erste Kontakte' },
            { id: 'R02', theme: 'Dinge' },
        ],
    },
    meta: { done: { K01: 2 }, next: { chapter: 'K01', section: 'S01', title_de: 'Guten Tag!', title_en: null }, level: 1, levels: [1, 2], ...doi },
});

function moLoTrinh(ds: DanhSachKhoaHoc, them: Parameters<typeof giaApi>[0] = {}) {
    return mo({ 'GET /api/v1/khoa-hoc': () => ({ json: ds }), 'GET /api/v1/khoa-hoc/K01': () => ({ json: { ...chiTiet, meta: { ...chiTiet.meta, done: ['K01.S01.B00'] } } }), ...them });
}

describe('Lộ trình (đợt 27: chặng đang học, giai đoạn, chương)', () => {
    const dong = async (ten: RegExp) => (await screen.findByRole('link', { name: ten })).closest('li') as HTMLElement;

    it('mở thẳng chặng đang học: tên chặng, thanh các chương; không còn dãy A1 … C2, không chữ tả số chương số giờ, không lọc chủ đề', async () => {
        moLoTrinh(haiGiaiDoan({ done: { K01: 4, K02: 1 }, next: { chapter: 'K02', section: 'S01', title_de: 'Familie', title_en: null } }));
        renderAppCoTaiKhoan('/khoa-hoc');
        expect(await screen.findByRole('heading', { level: 1, name: 'A1 Người mới bắt đầu' })).toBeTruthy();
        const thanh = screen.getByRole('img', { name: 'Xong 1/3 chương' });
        expect(thanh.querySelector<HTMLElement>('[data-day]')!.style.width).toBe('33.3%');
        expect(document.querySelector('[data-doan]')).toBeNull();
        expect(screen.queryByRole('button', { name: /^A[12]/ })).toBeNull();
        expect(screen.queryByText(/giờ|Chặng \d|giai đoạn · /)).toBeNull();
        expect(screen.queryByText('Lọc theo chủ đề')).toBeNull();
        expect(screen.queryByRole('combobox')).toBeNull();
    });

    it('giai đoạn có Học tiếp mở sẵn, gập lại được như giai đoạn khác; không có thanh riêng, không có vạch mốc', async () => {
        moLoTrinh(haiGiaiDoan());
        renderAppCoTaiKhoan('/khoa-hoc');
        const gd1 = (await screen.findByRole('heading', { level: 2, name: /^Giai đoạn 1/ })).closest('details') as HTMLDetailsElement;
        expect(gd1.open).toBe(true);
        expect(gd1.querySelector('summary svg')).toBeTruthy();
        expect(gd1.querySelector('[data-thanh-doan]')).toBeNull();
        expect(within(gd1).getAllByRole('listitem')).toHaveLength(2);
        const gd2 = screen.getByRole('heading', { level: 2, name: /^Giai đoạn 2/ }).closest('details') as HTMLDetailsElement;
        expect(gd2.open).toBe(false);
        expect(within(gd2).getByText('A1.2')).toBeTruthy();
        expect(gd2.querySelectorAll('summary img, summary [aria-hidden] > span')).not.toHaveLength(0);
        expect(screen.queryByText(/^Mốc/)).toBeNull();
    });

    it('mỗi chương một dòng: chỉ tên tiếng Đức, số chương theo mã; chương đang học có nút Học tiếp vào thẳng bài', async () => {
        moLoTrinh(haiGiaiDoan({ done: { K01: 2, K02: 1 } }));
        renderAppCoTaiKhoan('/khoa-hoc');
        const k1 = await dong(/^Chương 1: Hallo!, Đang học$/);
        expect(k1.getAttribute('aria-current')).toBe('step');
        expect(within(k1).getByRole('link', { name: 'Học tiếp' }).getAttribute('href')).toBe('/khoa-hoc/K01/S01/hoc');
        expect(within(k1).getByRole('link', { name: /Hallo!/ }).getAttribute('href')).toBe('/khoa-hoc/K01');
        expect(within(k1).getByText('Hallo!').getAttribute('lang')).toBe('de');
        expect(screen.queryByText(/Title K01/)).toBeNull();
        // Chương dở khác: có thanh nhỏ, không có nút
        const k2 = await dong(/^Chương 2: Familie, Đang học$/);
        expect(k2.getAttribute('aria-current')).toBeNull();
        expect(within(k2).getAllByRole('link')).toHaveLength(1);
        expect(await dong(/^Chương 7: Wohnen$/)).toBeTruthy();
    });

    it('chương xong và chương khoá: chữ trạng thái cho trình đọc màn hình', async () => {
        moLoTrinh(haiGiaiDoan({ done: { K01: 4 }, next: null }));
        renderAppCoTaiKhoan('/khoa-hoc?cap=A2');
        expect(await dong(/^Chương 13: Titel K13, Thuộc gói Premium$/)).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Bạn đang học A1' }));
        expect(await dong(/^Chương 1: Hallo!, Đã xong$/)).toBeTruthy();
    });

    it('nút Đổi mở phiếu chặng: chặng của mình ghi Đang học, chặng khoá ghi Premium; chọn thì xem chặng đó mà không lưu', async () => {
        const goi = moLoTrinh(haiGiaiDoan());
        renderAppCoTaiKhoan('/khoa-hoc');
        const nut = await screen.findByRole('button', { name: 'Đổi chặng đang xem' });
        fireEvent.click(nut);
        const phieu = screen.getByRole('dialog', { name: 'Xem chặng' });
        expect(within(phieu).getAllByRole('listitem').map((x) => x.textContent)).toEqual(['A1Đang học', 'A2Premium']);
        expect(within(phieu).getByRole('button', { name: /A1/ }).getAttribute('aria-pressed')).toBe('true');
        expect(within(phieu).getByRole('link', { name: 'Làm bài kiểm tra trình độ' }).getAttribute('href')).toBe('/khoa-hoc/xep-trinh-do');
        fireEvent.click(within(phieu).getByRole('button', { name: /A2/ }));
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(await screen.findByRole('heading', { level: 1, name: 'A2 Sơ cấp' })).toBeTruthy();
        expect(screen.getByTestId('duong-dan').textContent).toBe('/khoa-hoc?cap=A2');
        // Chặng khoá: có đường về, không có nút Học từ A2
        expect(screen.getByRole('button', { name: 'Bạn đang học A1' })).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Học từ A2' })).toBeNull();
        expect(goi.some((g) => g.method === 'PUT')).toBe(false);
    });

    it('đang xem chặng khác: Học từ chặng đó lưu trình độ rồi tải lại; lỗi thì báo, vẫn ở chặng đang xem', async () => {
        let cap = 1;
        let hong = true;
        const ds = () => {
            const d = haiGiaiDoan({ level: cap, next: cap === 1 ? haiGiaiDoan().meta.next : { chapter: 'K13', section: 'S01', title_de: 'Neu', title_en: null } });
            d.data.chapters[3].locked = undefined;
            return d;
        };
        const goi = mo({
            'GET /api/v1/khoa-hoc': () => ({ json: ds() }),
            'PUT /api/v1/khoa-hoc/trinh-do': (b) => {
                if (hong) return { status: 500, json: { message: '' } };
                cap = (b as { level: number }).level;
                return { json: { data: { level: cap, next: null } } };
            },
        });
        renderAppCoTaiKhoan('/khoa-hoc?cap=A2');
        fireEvent.click(await screen.findByRole('button', { name: 'Học từ A2' }));
        expect(await screen.findByRole('alert')).toBeTruthy();
        expect(screen.getByRole('heading', { level: 1, name: 'A2 Sơ cấp' })).toBeTruthy();
        hong = false;
        fireEvent.click(screen.getByRole('button', { name: 'Học từ A2' }));
        expect(await screen.findByRole('link', { name: 'Học tiếp' })).toBeTruthy();
        expect(goi.filter((g) => g.method === 'PUT').map((g) => g.body)).toEqual([{ level: 2 }, { level: 2 }]);
        // Danh sách tải lại và đường dẫn bỏ ?cap là hai lần vẽ: trên máy bận, "Học tiếp" có thể hiện trước khi đường dẫn đổi (CI 24/12)
        await waitFor(() => expect(screen.getByTestId('duong-dan').textContent).toBe('/khoa-hoc'));
        expect(screen.queryByRole('button', { name: 'Học từ A2' })).toBeNull();
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('Về đích: cả dòng là link sang chặng kế; chặng kế khoá thì tới màn Gói; chặng cuối không có link', async () => {
        const thang = haiGiaiDoan();
        thang.data.chapters[3].locked = undefined;
        moLoTrinh(thang);
        window.scrollTo = () => {};
        const { unmount } = renderAppCoTaiKhoan('/khoa-hoc');
        const ve = await screen.findByRole('link', { name: 'Về đích A1, Sang chặng A2' });
        expect(ve.getAttribute('href')).toBe('/khoa-hoc?cap=A2');
        fireEvent.click(ve);
        expect(await screen.findByRole('heading', { level: 1, name: 'A2 Sơ cấp' })).toBeTruthy();
        expect(screen.getByText('Về đích A2').closest('a')).toBeNull();
        unmount();

        moLoTrinh(haiGiaiDoan());
        renderAppCoTaiKhoan('/khoa-hoc');
        expect((await screen.findByRole('link', { name: 'Về đích A1, Chặng A2, cần gói Premium' })).getAttribute('href')).toBe('/goi');
    });

    it('?cap=tat-ca của đợt 1 và giá trị lạ rơi về chặng của người học; đang tải thì có khung xương', async () => {
        moLoTrinh(haiGiaiDoan());
        renderAppCoTaiKhoan('/khoa-hoc?cap=tat-ca');
        expect(document.querySelector('[data-khung-xuong]')).toBeTruthy();
        expect(await screen.findByRole('heading', { level: 1, name: 'A1 Người mới bắt đầu' })).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Bạn đang học A1' })).toBeNull();
    });

    it('chưa có chương', async () => {
        mo({ 'GET /api/v1/khoa-hoc': () => ({ json: { data: { chapters: [], routes: [] }, meta: { done: {}, next: null, level: null, levels: [] } } }) });
        renderAppCoTaiKhoan('/khoa-hoc');
        expect(await screen.findByText('Chưa có chương nào.')).toBeTruthy();
    });

    it('người mới: chỉ hỏi trình độ; chọn B1 gửi PUT, tải lại thì thấy chặng B1 và nút Học tiếp', async () => {
        let daChon = false;
        const goi = mo({
            'GET /api/v1/khoa-hoc': () => {
                const d = danhSach({
                    done: {},
                    level: daChon ? 3 : null,
                    levels: [1, 2, 3],
                    next: daChon ? { chapter: 'K25', section: 'S01', title_de: 'Arbeit', title_en: null } : null,
                });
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
        expect(screen.queryByRole('region', { name: 'Lộ trình học' })).toBeNull();
        expect(within(nhom).getAllByRole('radio')).toHaveLength(3);
        expect((within(nhom).getByRole('radio', { name: /A1/ }) as HTMLInputElement).checked).toBe(true);
        expect(within(within(nhom).getByRole('radio', { name: /A2/ }).closest('label') as HTMLElement).getByText('Cần gói Premium')).toBeTruthy();

        fireEvent.click(within(nhom).getByRole('radio', { name: /B1/ }));
        fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu học' }));
        expect(await screen.findByRole('heading', { level: 1, name: 'B1 Trung cấp' })).toBeTruthy();
        expect(goi.find((g) => g.method === 'PUT')?.body).toEqual({ level: 3 });
        expect(screen.getByRole('link', { name: 'Học tiếp' }).getAttribute('href')).toBe('/khoa-hoc/K25/S01/hoc');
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

    it('khách xem thử: không hỏi trình độ, thấy chặng A1; xem chặng khác được nhưng không có nút lưu; vẫn làm được bài xếp trình độ', async () => {
        const d = haiGiaiDoan({ done: {}, next: null, level: null });
        d.data.chapters[3].locked = undefined;
        giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau({ guest: true }) } }), 'GET /api/v1/khoa-hoc': () => ({ json: d }) });
        renderAppCoTaiKhoan('/khoa-hoc');
        expect(await screen.findByRole('heading', { level: 1, name: 'A1 Người mới bắt đầu' })).toBeTruthy();
        expect(screen.queryByRole('group', { name: 'Bạn đang ở trình độ nào?' })).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Đổi chặng đang xem' }));
        expect(screen.getByRole('link', { name: 'Làm bài kiểm tra trình độ' })).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: /^A2/ }));
        expect(await screen.findByRole('heading', { level: 1, name: 'A2 Sơ cấp' })).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Học từ A2' })).toBeNull();
    });

    it('đã có tiến độ mà chưa chọn trình độ: không chặn, mở chặng thấp nhất', async () => {
        mo({ 'GET /api/v1/khoa-hoc': () => ({ json: danhSach() }) });
        renderAppCoTaiKhoan('/khoa-hoc');
        expect(await screen.findByRole('link', { name: /Titel K01/ })).toBeTruthy();
        expect(screen.queryByRole('group', { name: 'Bạn đang ở trình độ nào?' })).toBeNull();
    });

    it('người Free chọn A2, mọi chương từ A2 khoá: báo cấp thuộc Premium, link gói và link chương đang mở', async () => {
        mo({ 'GET /api/v1/khoa-hoc': () => ({ json: danhSach({ level: 2, done: {} }) }) });
        renderAppCoTaiKhoan('/khoa-hoc');
        expect(await screen.findByText('Các chương từ A2 trở lên thuộc gói Premium.')).toBeTruthy();
        expect(screen.getAllByRole('link', { name: 'Xem quyền lợi của gói' })[0].getAttribute('href')).toBe('/goi');
        expect(screen.getByRole('link', { name: 'Xem các chương đang mở' }).getAttribute('href')).toBe('/khoa-hoc?cap=A1');
    });

    it('học hết các chương đang mở thì có câu báo', async () => {
        mo({ 'GET /api/v1/khoa-hoc': () => ({ json: danhSach({ done: { K01: 4 }, level: 1 }) }) });
        renderAppCoTaiKhoan('/khoa-hoc');
        expect(await screen.findByText('Bạn đã học hết các chương đang mở.')).toBeTruthy();
    });
});

describe('Một chương (bốn giai đoạn)', () => {
    const bonGiaiDoan: ChuongChiTiet = {
        ...chiTiet,
        data: {
            ...chiTiet.data,
            sections: [
                ...chiTiet.data.sections,
                {
                    code: 'K01.S02',
                    kind: 'lesson',
                    lesson_code: 'K01B',
                    title_de: 'Woher?',
                    title_en: 'Where from?',
                    blocks: [
                        { code: 'K01.S02.B00', kind: 'goals', title_de: 'Lernziele', title_en: null },
                        { code: 'K01.S02.B01', kind: 'vocab', title_de: 'Wortschatz', title_en: null },
                        { code: 'K01.S02.B02', kind: 'exercises', title_de: 'Ü1', title_en: null },
                        { code: 'K01.S02.B03', kind: 'exercises', title_de: 'Ü2', title_en: null },
                    ],
                },
                { code: 'K01.S05', kind: 'culture', lesson_code: null, title_de: 'Landeskunde', title_en: 'Culture', blocks: [{ code: 'K01.S05.B00', kind: 'text', title_de: 'Text', title_en: null }] },
                { code: 'K01.S07', kind: 'selftest', lesson_code: null, title_de: 'Selbsttest', title_en: 'Check yourself', blocks: [{ code: 'K01.S07.B00', kind: 'exercises', title_de: 'T1', title_en: null }] },
            ],
        },
        meta: { ...chiTiet.meta, done: ['K01.S01.B00', 'K01.S01.B01', 'K01.S02.B00'] },
    };

    it('đầu trang: tên chương, tên dịch, số bài; ngữ pháp mỗi điểm một dòng; không còn dòng chữ nhỏ số chương, số giờ', async () => {
        mo({ 'GET /api/v1/khoa-hoc/K01': () => ({ json: { ...bonGiaiDoan, data: { ...bonGiaiDoan.data, grammar: ['sein im Präsens', 'W-Fragen'] } } }) });
        renderAppCoTaiKhoan('/khoa-hoc/K01');
        expect((await screen.findByRole('heading', { level: 1, name: 'Hallo!' })).getAttribute('lang')).toBe('de');
        expect(screen.getByText('Hello!')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Chặng A1' }).getAttribute('href')).toBe('/khoa-hoc?cap=A1');
        // Überblick không có khối nào nên không tính là một bài
        expect(screen.getByRole('img', { name: 'Xong 1/4 bài' })).toBeTruthy();
        expect(screen.getByText('1/4 bài')).toBeTruthy();
        const np = screen.getByRole('heading', { name: 'Ngữ pháp' }).closest('details') as HTMLElement;
        expect(within(np).getAllByRole('listitem').map((x) => x.textContent)).toEqual(['sein im Präsens', 'W-Fragen']);
        expect(within(np).getByRole('list').getAttribute('lang')).toBe('de');
        expect(screen.queryByText(/Chương 1\/12|8 giờ|đang ở giai đoạn/)).toBeNull();
        expect(screen.getByRole('link', { name: 'Học tiếp bài 2' }).getAttribute('href')).toBe('/khoa-hoc/K01/S02/hoc');
    });

    it('chương không có ngữ pháp: không có ô Ngữ pháp; chưa học bài nào: nút Bắt đầu bài 1, phần Überblick chưa tính là xong', async () => {
        mo({ 'GET /api/v1/khoa-hoc/K01': () => ({ json: { ...bonGiaiDoan, data: { ...bonGiaiDoan.data, grammar: [] }, meta: { ...bonGiaiDoan.meta, done: [] } } }) });
        renderAppCoTaiKhoan('/khoa-hoc/K01');
        expect((await screen.findByRole('link', { name: 'Bắt đầu bài 1' })).getAttribute('href')).toBe('/khoa-hoc/K01/S01/hoc');
        expect(screen.queryByRole('heading', { name: 'Ngữ pháp' })).toBeNull();
        expect(screen.getByRole('link', { name: 'Überblick' })).toBeTruthy();
    });

    it('bốn chặng nhỏ theo thứ tự; bài đang học có dãy bước gộp; bài xong đọc được là đã xong', async () => {
        mo({ 'GET /api/v1/khoa-hoc/K01': () => ({ json: bonGiaiDoan }) });
        renderAppCoTaiKhoan('/khoa-hoc/K01');
        await screen.findByRole('heading', { level: 1, name: 'Hallo!' });
        expect(within(document.querySelector('[data-chuong]') as HTMLElement).getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
            'Ngữ pháp',
            'Khởi động, Đã xong',
            'Học',
            'Luyện',
            'Kiểm tra',
        ]);
        // Người dùng 31/12: mọi phần gập sẵn, người học tự bấm ra xem
        expect([...document.querySelectorAll('details')].map((d) => [d.dataset.nhom ?? 'np', d.open])).toEqual([
            ['np', false],
            ['1', false],
            ['2', false],
            ['3', false],
            ['4', false],
        ]);
        const bai = screen.getByRole('link', { name: /^Woher\?/ });
        expect(bai.closest('li')?.getAttribute('aria-current')).toBe('step');
        expect(bai.getAttribute('href')).toBe('/khoa-hoc/K01/S02/hoc');
        expect(within(bai).getByText('Bước 2/3: Từ vựng')).toBeTruthy();
        expect([...bai.querySelectorAll('[data-buoc]')].map((e) => [e.textContent, e.getAttribute('data-buoc')])).toEqual([
            ['Mục tiêu', 'xong'],
            ['Từ vựng', 'dang'],
            ['Bài tập', 'chua'],
        ]);
        expect(screen.getByRole('link', { name: 'Guten Tag!, Đã xong' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Selbsttest' }).getAttribute('href')).toBe('/khoa-hoc/K01/S07/hoc');
        expect(screen.queryByText(/Greeting|mỗi bài đi từ mục tiêu/)).toBeNull();
    });

    it('học hết chương: nút chính sang chương kế, nút phụ ôn lại; chỉ vẽ chặng nhỏ có bài; chương cuối chỉ còn ôn lại', async () => {
        mo({ 'GET /api/v1/khoa-hoc/K01': () => ({ json: chiTiet }) });
        const { unmount } = renderAppCoTaiKhoan('/khoa-hoc/K01');
        expect((await screen.findByRole('link', { name: 'Sang chương 2' })).getAttribute('href')).toBe('/khoa-hoc/K02');
        expect(screen.getByRole('link', { name: 'Ôn lại chương' }).getAttribute('href')).toBe('/khoa-hoc/K01/S01/hoc');
        expect(document.querySelectorAll('[data-nhom]')).toHaveLength(2);
        const nav = screen.getByRole('navigation', { name: 'Khoá học' });
        expect(within(nav).getAllByRole('link').map((a) => [a.textContent, a.getAttribute('href')])).toEqual([['Chương 2', '/khoa-hoc/K02']]);
        unmount();

        mo({ 'GET /api/v1/khoa-hoc/K01': () => ({ json: { ...chiTiet, data: { ...chiTiet.data, next: null }, meta: { ...chiTiet.meta, after: null } } }) });
        renderAppCoTaiKhoan('/khoa-hoc/K01');
        expect(await screen.findByRole('link', { name: 'Ôn lại chương' })).toBeTruthy();
        expect(screen.queryByRole('link', { name: /^Sang chương/ })).toBeNull();
        expect(screen.queryByRole('navigation', { name: 'Khoá học' })).toBeNull();
    });

    it('403 thì mời nâng cấp', async () => {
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
        expect(screen.getByRole('link', { name: 'Mở bài ngữ pháp' }).getAttribute('href')).toBe('/ngu-phap/lw-k01a-grammatik?ve=%2Fkhoa-hoc%2FK01%2FS01');
        expect(screen.getByRole('link', { name: 'Về chương K01' }).getAttribute('href')).toBe('/khoa-hoc/K01');
        expect(screen.getByRole('link', { name: 'Phần sau' }).getAttribute('href')).toBe('/khoa-hoc/K01/S02');
    });

    it('đợt 27e: mở từ một bước của trình học: nút quay lại và nút Học từng bước về đúng bước đó', async () => {
        mo({ 'GET /api/v1/khoa-hoc/K01/S01': () => ({ json: phan() }) });
        const buoc = '/khoa-hoc/K01/S01/hoc?b=4&t=2';
        renderAppCoTaiKhoan(`/khoa-hoc/K01/S01?ve=${encodeURIComponent(buoc)}`);
        expect((await screen.findByRole('link', { name: 'Về bài đang học' })).getAttribute('href')).toBe(buoc);
        expect(screen.getByRole('link', { name: 'Học từng bước' }).getAttribute('href')).toBe(buoc);
    });

    it('bấm Xong gửi PUT đúng thân và đổi trạng thái; lỗi thì giữ nguyên', async () => {
        let loi = false;
        const goi = mo({
            'GET /api/v1/khoa-hoc/K01/S01': () => ({ json: phan() }),
            'PUT /api/v1/khoa-hoc/K01/S01/xong': () => (loi ? { status: 500, json: { message: '' } } : { json: { data: { done: ['K01.S01.B00'] } } }),
        });
        renderAppCoTaiKhoan('/khoa-hoc/K01/S01');
        const khoi = await screen.findByRole('region', { name: 'Mục tiêu' });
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
        expect(screen.getByRole('link', { name: 'Luyện chép chính tả bài này' }).getAttribute('href')).toBe('/nghe/31?ve=%2Fkhoa-hoc%2FK01%2FS01');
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
        expect(screen.getByRole('link', { name: 'Luyện chép chính tả bài này' }).getAttribute('href')).toBe('/nghe/31?ve=%2Fkhoa-hoc%2FK01%2FS01');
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
        expect(screen.getByRole('link', { name: 'Khoá học: học tiếp K03 · Im Klassenzimmer' }).getAttribute('href')).toBe('/khoa-hoc/K03/S01/hoc');
    });
});

// Lộ trình học đợt 3: nhãn điểm đạt của bài tự kiểm, ôn câu sai của chương, trang cả bài không đánh dấu tay bài tự kiểm chưa đạt
describe('Điểm đạt và câu sai (lộ trình học đợt 3)', () => {
    const kq = (slug: string, doi: Record<string, unknown> = {}) => ({ slug, items: 5, scored: 5, answered: 0, correct: 0, wrong: 0, ...doi });
    const coTuKiem = (tk: Record<string, unknown>, them: Record<string, unknown> = {}): ChuongChiTiet => ({
        ...chiTiet,
        data: {
            ...chiTiet.data,
            sections: [
                ...chiTiet.data.sections,
                { code: 'K01.S07', kind: 'selftest', lesson_code: null, title_de: 'Selbsttest', title_en: 'Check yourself', blocks: [{ code: 'K01.S07.B00', kind: 'exercises', title_de: 'T1', title_en: null }] },
            ],
        },
        meta: { ...chiTiet.meta, sets: { 'K01.S07.B00': kq('lw-st', { scored: 19, items: 19, need: 14, passed: false, ...tk }), ...them } as ChuongChiTiet['meta']['sets'] },
    });

    it('ba trạng thái nhãn tự kiểm ở trang chương', async () => {
        const ca: [Record<string, unknown>, RegExp][] = [
            [{}, /Cần đúng 14\/19/],
            [{ answered: 19, correct: 10 }, /Chưa đạt 10\/19/],
            [{ answered: 19, correct: 15, passed: true }, /Đạt 15\/19/],
        ];
        for (const [tk, chu] of ca) {
            mo({ 'GET /api/v1/khoa-hoc/K01': () => ({ json: coTuKiem(tk) }) });
            const { unmount } = renderAppCoTaiKhoan('/khoa-hoc/K01');
            await screen.findByRole('heading', { level: 1, name: 'Hallo!' });
            expect(screen.getByText(chu)).toBeTruthy();
            unmount();
        }
    });

    it('nút ôn câu sai của chương gom các bộ có câu sai; không có câu sai thì không có nút', async () => {
        mo({
            'GET /api/v1/khoa-hoc/K01': () => ({
                json: coTuKiem({ answered: 19, correct: 10, wrong: 9 }, { 'K01.S01.B01': kq('lw-b01', { answered: 5, correct: 3, wrong: 2 }) }),
            }),
        });
        const { unmount } = renderAppCoTaiKhoan('/khoa-hoc/K01');
        const u = new URL((await screen.findByRole('link', { name: 'Ôn lại 11 câu sai của chương' })).getAttribute('href') ?? '', 'http://x');
        expect(u.searchParams.get('bo')).toBe('lw-st,lw-b01');
        expect(u.searchParams.get('on')).toBe('1');
        expect(u.searchParams.get('ve')).toBe('/khoa-hoc/K01');
        unmount();

        mo({ 'GET /api/v1/khoa-hoc/K01': () => ({ json: coTuKiem({}) }) });
        renderAppCoTaiKhoan('/khoa-hoc/K01');
        await screen.findByRole('heading', { level: 1, name: 'Hallo!' });
        expect(screen.queryByRole('link', { name: /câu sai của chương/ })).toBeNull();
    });

    it('trang cả bài: khối tự kiểm chưa đạt không có nút đánh dấu; khối thường vẫn có', async () => {
        const p = phan();
        mo({
            'GET /api/v1/khoa-hoc/K01/S01': () => ({
                json: { ...p, meta: { done: [], sets: { 'K01.S01.B02': kq('lw-k01-s01-b02', { items: 73, scored: 73, answered: 73, correct: 20, need: 52, passed: false }) } } },
            }),
        });
        renderAppCoTaiKhoan('/khoa-hoc/K01/S01');
        const khoi = await screen.findByRole('region', { name: 'Bài tập' });
        expect(within(khoi).queryByRole('button', { name: 'Đánh dấu xong' })).toBeNull();
        expect(within(khoi).getByText('Chưa đạt 20/73')).toBeTruthy();
        expect(within(screen.getByRole('region', { name: 'Mục tiêu' })).getByRole('button', { name: 'Đánh dấu xong' })).toBeTruthy();
    });
});
