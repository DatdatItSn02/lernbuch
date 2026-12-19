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

describe('Lộ trình (chặng, giai đoạn)', () => {
    it('khối đầu: thanh chặng, chặng đang xem có aria-current, chặng khoá có nhãn Premium, ba dòng tóm tắt', async () => {
        moLoTrinh(haiGiaiDoan());
        renderAppCoTaiKhoan('/khoa-hoc');
        const dau = await screen.findByRole('region', { name: 'Các chặng' });
        const a1 = within(dau).getByRole('button', { name: 'Chặng A1' });
        expect(a1.getAttribute('aria-current')).toBe('true');
        expect(within(dau).getByRole('button', { name: 'Chặng A2, cần gói Premium' }).getAttribute('aria-current')).toBeNull();
        expect(within(dau).getByText('Chặng 1 trên 2')).toBeTruthy();
        expect(within(dau).getByText('A1 · Người mới bắt đầu')).toBeTruthy();
        // 8 + 0 (giờ null) + 11
        expect(within(dau).getByText('2 giai đoạn · 3 chương · khoảng 19 giờ học')).toBeTruthy();
    });

    it('giai đoạn chứa Học tiếp mở sẵn, giai đoạn kia đóng; đường đi đánh số theo chặng; mốc cuối giai đoạn', async () => {
        moLoTrinh(haiGiaiDoan());
        renderAppCoTaiKhoan('/khoa-hoc');
        const gd1 = (await screen.findByRole('heading', { level: 2, name: 'Giai đoạn 1 · A1.1' })).closest('details') as HTMLDetailsElement;
        const gd2 = screen.getByRole('heading', { level: 2, name: 'Giai đoạn 2 · A1.2' }).closest('details') as HTMLDetailsElement;
        expect(gd1.open).toBe(true);
        expect(gd2.open).toBe(false);
        expect(within(gd2).getByText('Xem 1 chương K07 đến K07')).toBeTruthy();
        expect(within(gd1).getByText('0/2 chương')).toBeTruthy();
        expect(within(gd1).getByText('Mốc 1 · Xong giai đoạn A1.1')).toBeTruthy();
        const k02 = within(gd1).getByRole('link', { name: /Familie/ });
        expect(k02.getAttribute('href')).toBe('/khoa-hoc/K02');
        // K07 là chương thứ 3 của chặng (không đếm lại ở giai đoạn 2)
        expect(within(gd2).getByText('3')).toBeTruthy();
    });

    it('thẻ Bạn đang ở đây: aria-current, thanh các bài, Học tiếp và Xem chương đúng link', async () => {
        moLoTrinh(haiGiaiDoan());
        renderAppCoTaiKhoan('/khoa-hoc');
        const the = (await screen.findByText('Bạn đang ở đây · chương 1')).closest('li') as HTMLElement;
        expect(the.getAttribute('aria-current')).toBe('step');
        expect(within(the).getByRole('link', { name: 'Học tiếp' }).getAttribute('href')).toBe('/khoa-hoc/K01/S01/hoc');
        expect(within(the).getByRole('link', { name: 'Xem chương' }).getAttribute('href')).toBe('/khoa-hoc/K01');
        // chiTiet có 2 phần: Überblick (không khối, trước phần đang học: xong), K01A đang học
        expect(await within(the).findByRole('img', { name: 'Xong 1 trên 2 bài' })).toBeTruthy();
        expect(within(the).getByText('Bài 2 trên 2 ·', { exact: false })).toBeTruthy();
    });

    it('chi tiết chương Học tiếp lỗi: thẻ vẫn hiện, không có thanh các bài', async () => {
        moLoTrinh(haiGiaiDoan(), { 'GET /api/v1/khoa-hoc/K01': () => ({ status: 500, json: { message: '' } }) });
        renderAppCoTaiKhoan('/khoa-hoc');
        const the = (await screen.findByText('Bạn đang ở đây · chương 1')).closest('li') as HTMLElement;
        expect(within(the).getByRole('link', { name: 'Học tiếp' })).toBeTruthy();
        expect(within(the).queryByRole('img')).toBeNull();
    });

    it('bấm chặng A2 đổi chặng đang xem; ô về đích A1 có nút sang A2, chặng cuối không có', async () => {
        moLoTrinh(haiGiaiDoan());
        renderAppCoTaiKhoan('/khoa-hoc');
        const veDich = await screen.findByRole('region', { name: 'Về đích A1' });
        expect(within(veDich).getByText(/Bạn hiểu và dùng được/)).toBeTruthy();
        // A2 khoá hết: có lời nhắc gói
        expect(within(veDich).getByRole('link', { name: 'Xem quyền lợi của gói' })).toBeTruthy();
        fireEvent.click(within(veDich).getByRole('button', { name: 'Sang chặng A2' }));
        expect(await screen.findByText('A2 · Sơ cấp')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Chặng A2, cần gói Premium' }).getAttribute('aria-current')).toBe('true');
        expect(within(screen.getByRole('region', { name: 'Về đích A2' })).getByText('Đây là chặng cuối của lộ trình.')).toBeTruthy();
        expect(screen.getByRole('link', { name: /K13/ })).toBeTruthy();
    });

    it('?cap=tat-ca của đợt 1 rơi về chặng của người học; lọc chủ đề', async () => {
        moLoTrinh(haiGiaiDoan());
        renderAppCoTaiKhoan('/khoa-hoc?cap=tat-ca');
        expect(await screen.findByText('A1 · Người mới bắt đầu')).toBeTruthy();
        fireEvent.click(screen.getByText('Lọc theo chủ đề'));
        fireEvent.change(screen.getByRole('combobox', { name: 'Chủ đề' }), { target: { value: 'R02' } });
        expect(screen.queryByRole('heading', { level: 2, name: 'Giai đoạn 1 · A1.1' })).toBeTruthy();
        expect(screen.queryByText('Bạn đang ở đây · chương 1')).toBeNull();
        expect(screen.getByRole('link', { name: /Familie/ })).toBeTruthy();
    });

    it('chương xong và chương đang dở có chữ trạng thái; xong cả giai đoạn thì Đã xong', async () => {
        moLoTrinh(haiGiaiDoan({ done: { K01: 4, K02: 1 }, next: null }));
        renderAppCoTaiKhoan('/khoa-hoc');
        expect(within(await screen.findByRole('link', { name: /Hallo!/ })).getByText(/Đã xong/)).toBeTruthy();
        expect(within(screen.getByRole('link', { name: /Familie/ })).getByText(/Đang học · 1\/4/)).toBeTruthy();
        expect(screen.getByText('1/2 chương')).toBeTruthy();
    });

    it('chưa có chương', async () => {
        mo({ 'GET /api/v1/khoa-hoc': () => ({ json: { data: { chapters: [], routes: [] }, meta: { done: {}, next: null, level: null, levels: [] } } }) });
        renderAppCoTaiKhoan('/khoa-hoc');
        expect(await screen.findByText('Chưa có chương nào.')).toBeTruthy();
    });

    it('người mới: chỉ hỏi trình độ; chọn B1 gửi PUT, tải lại thì thấy chặng B1 và thẻ Học tiếp', async () => {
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
            'GET /api/v1/khoa-hoc/K25': () => ({ status: 500, json: { message: '' } }),
            'PUT /api/v1/khoa-hoc/trinh-do': () => {
                daChon = true;
                return { json: { data: { level: 3, next: { chapter: 'K25', section: 'S01', title_de: 'Arbeit', title_en: null } } } };
            },
        });
        renderAppCoTaiKhoan('/khoa-hoc');
        const nhom = await screen.findByRole('group', { name: 'Bạn đang ở trình độ nào?' });
        expect(screen.queryByRole('region', { name: 'Các chặng' })).toBeNull();
        expect(within(nhom).getAllByRole('radio')).toHaveLength(3);
        expect((within(nhom).getByRole('radio', { name: /A1/ }) as HTMLInputElement).checked).toBe(true);
        expect(within(within(nhom).getByRole('radio', { name: /A2/ }).closest('label') as HTMLElement).getByText('Cần gói Premium')).toBeTruthy();

        fireEvent.click(within(nhom).getByRole('radio', { name: /B1/ }));
        fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu học' }));
        expect(await screen.findByText('B1 · Trung cấp')).toBeTruthy();
        expect(goi.find((g) => g.method === 'PUT')?.body).toEqual({ level: 3 });
        const the = screen.getByText('Bạn đang ở đây · chương 1').closest('li') as HTMLElement;
        expect(within(the).getByRole('link', { name: 'Học tiếp' }).getAttribute('href')).toBe('/khoa-hoc/K25/S01/hoc');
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

    it('khách xem thử: không hỏi trình độ, thấy chặng A1, không có nút đổi trình độ', async () => {
        giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiMau({ guest: true }) } }),
            'GET /api/v1/khoa-hoc': () => ({ json: danhSach({ done: {} }) }),
        });
        renderAppCoTaiKhoan('/khoa-hoc');
        expect(await screen.findByText('A1 · Người mới bắt đầu')).toBeTruthy();
        expect(screen.queryByRole('group', { name: 'Bạn đang ở trình độ nào?' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Chọn trình độ' })).toBeNull();
        // Lộ trình học đợt 4: khách vẫn làm được bài kiểm tra xếp trình độ
        expect(screen.getByRole('link', { name: 'Kiểm tra trình độ' }).getAttribute('href')).toBe('/khoa-hoc/xep-trinh-do');
    });

    it('đã có tiến độ mà chưa chọn: không chặn, có nút Chọn trình độ; mở, huỷ thì focus về nút', async () => {
        mo({ 'GET /api/v1/khoa-hoc': () => ({ json: danhSach() }) });
        renderAppCoTaiKhoan('/khoa-hoc');
        const nut = await screen.findByRole('button', { name: 'Chọn trình độ' });
        expect(screen.getByRole('link', { name: /Titel K01/ })).toBeTruthy();
        fireEvent.click(nut);
        expect(screen.getByRole('group', { name: 'Bạn đang ở trình độ nào?' })).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Huỷ' }));
        await waitFor(() => expect(document.activeElement?.textContent).toBe('Chọn trình độ'));
    });

    it('đổi trình độ: Lưu gửi PUT rồi tải lại, mở chặng mới', async () => {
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
        expect(await screen.findByText('A2 · Sơ cấp')).toBeTruthy();
        expect(goi.filter((g) => g.method === 'GET' && g.url.includes('/khoa-hoc')).length).toBeGreaterThan(1);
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
                { code: 'K01.S07', kind: 'selftest', lesson_code: null, title_de: 'Selbsttest', title_en: 'Self-check', blocks: [{ code: 'K01.S07.B00', kind: 'exercises', title_de: 'T1', title_en: null }] },
            ],
        },
        meta: { ...chiTiet.meta, done: ['K01.S01.B00', 'K01.S01.B01', 'K01.S02.B00'] },
    };

    it('khối đầu: vị trí trong chặng, link về chặng, thanh các bài, ngữ pháp', async () => {
        mo({ 'GET /api/v1/khoa-hoc/K01': () => ({ json: bonGiaiDoan }) });
        renderAppCoTaiKhoan('/khoa-hoc/K01');
        expect(await screen.findByRole('heading', { level: 1, name: 'Hallo!' })).toBeTruthy();
        expect(screen.getByText('Chương 1 trên 12 · K01 · 8 giờ')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Chặng A1 · giai đoạn 1' }).getAttribute('href')).toBe('/khoa-hoc?cap=A1');
        expect(screen.getByRole('img', { name: 'Xong 2 trên 5 bài' })).toBeTruthy();
        expect(screen.getByText('sein')).toBeTruthy();
    });

    it('bốn dòng đầu giai đoạn theo thứ tự; thẻ bài đang học có các bước gộp và nút Học tiếp bước', async () => {
        mo({ 'GET /api/v1/khoa-hoc/K01': () => ({ json: bonGiaiDoan }) });
        renderAppCoTaiKhoan('/khoa-hoc/K01');
        await screen.findByRole('heading', { level: 1, name: 'Hallo!' });
        expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
            'Giai đoạn 1 · Khởi động',
            'Giai đoạn 2 · Học bài mới',
            'Giai đoạn 3 · Luyện thêm',
            'Giai đoạn 4 · Về đích',
        ]);
        expect(screen.getByText('2 bài, mỗi bài đi từ mục tiêu tới bài tập')).toBeTruthy();
        const the = screen.getByText('Bạn đang ở đây · bài B').closest('li') as HTMLElement;
        expect(the.getAttribute('aria-current')).toBe('step');
        expect(within(the).getByRole('img', { name: 'Bước 2 trên 3: Từ vựng' }).textContent).toBe('Mục tiêuTừ vựngBài tập');
        expect(within(the).getByRole('link', { name: 'Học tiếp: bước 2 · Từ vựng' }).getAttribute('href')).toBe('/khoa-hoc/K01/S02/hoc');
        expect(within(screen.getByRole('link', { name: /Guten Tag/ })).getByText('Đã xong')).toBeTruthy();
        expect(screen.getByRole('link', { name: /Selbsttest/ }).getAttribute('href')).toBe('/khoa-hoc/K01/S07/hoc');
    });

    it('ô Sau chương này; học hết thì câu báo và nút sang chương kế', async () => {
        mo({ 'GET /api/v1/khoa-hoc/K01': () => ({ json: chiTiet }) });
        renderAppCoTaiKhoan('/khoa-hoc/K01');
        const sau = await screen.findByRole('region', { name: 'Sau chương này' });
        expect(within(sau).getByText('Bạn đã học xong chương này.')).toBeTruthy();
        expect(within(sau).getByRole('link', { name: 'Chương sau · K02' }).getAttribute('href')).toBe('/khoa-hoc/K02');
        expect(within(sau).getByRole('link', { name: 'K02 · Familie' })).toBeTruthy();
        // Chỉ có hai giai đoạn có phần: không có dòng đầu cho nhóm trống
        expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(2);
    });

    it('chương cuối không có ô Sau chương này', async () => {
        mo({ 'GET /api/v1/khoa-hoc/K01': () => ({ json: { ...bonGiaiDoan, meta: { ...bonGiaiDoan.meta, after: null } } }) });
        renderAppCoTaiKhoan('/khoa-hoc/K01');
        await screen.findByRole('heading', { level: 1, name: 'Hallo!' });
        expect(screen.queryByRole('region', { name: 'Sau chương này' })).toBeNull();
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
                { code: 'K01.S07', kind: 'selftest', lesson_code: null, title_de: 'Selbsttest', title_en: 'Self-check', blocks: [{ code: 'K01.S07.B00', kind: 'exercises', title_de: 'T1', title_en: null }] },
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
        const u = new URL((await screen.findByRole('link', { name: 'Ôn 11 câu sai của chương' })).getAttribute('href') ?? '', 'http://x');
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
        const khoi = await screen.findByRole('region', { name: /Übungen/ });
        expect(within(khoi).queryByRole('button', { name: 'Đánh dấu xong' })).toBeNull();
        expect(within(khoi).getByText('Chưa đạt 20/73')).toBeTruthy();
        expect(within(screen.getByRole('region', { name: /Lernziele/ })).getByRole('button', { name: 'Đánh dấu xong' })).toBeTruthy();
    });
});
