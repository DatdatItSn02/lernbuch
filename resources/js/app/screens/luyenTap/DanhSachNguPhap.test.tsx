import 'fake-indexeddb/auto';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { giaApi, type Tuyen } from '../../../test/fakeApi';
import { DS_BAI_TAP, DS_NGU_PHAP } from '../../../test/luyenTapGia';
import { renderApp } from '../../../test/render';
import type { Chuong, DanhSachNguPhap } from '../../lib/baiTap';
import { datLaiChoTest } from '../../lib/hangCho';

// Danh sách bài ngữ pháp (đợt 27i): mỗi lúc một chương, mở sẵn chương đang học; nhóm con của chương; mục tra cứu và chuyên đề; tìm trong
// mọi cấp; ba chỗ tra lại.

const B26: Chuong = {
    code: 'B2-6',
    level: 'B2',
    no: 6,
    name: 'Từ nối và mệnh đề',
    subgroups: [
        { code: 'B2-6A', name: 'Nghĩa của từ nối' },
        { code: 'B2-6B', name: 'Mục đích và điều kiện' },
    ],
};

const DS: DanhSachNguPhap = {
    chapters: [...DS_NGU_PHAP.chapters, B26],
    lessons: [
        ...DS_NGU_PHAP.lessons,
        {
            slug: 'tra-nhanh',
            title: 'Tra nhanh',
            role: 'reference',
            title_de: null,
            title_local: 'Tra nhanh: mạo từ, đại từ',
            level: 'A1',
            chapter: null,
            exercises: 0,
        },
        {
            slug: 'g-B2-63',
            title: 'Textkohärenz  ·  Liên kết văn bản',
            title_de: 'Textkohärenz',
            title_local: 'Liên kết văn bản',
            level: 'B2',
            chapter: 'B2-6',
            subgroup: null,
            exercises: 0,
        },
        {
            slug: 'g-B2-61',
            title: 'Konnektoren  ·  Từ nối',
            title_de: 'Konnektoren',
            title_local: 'Từ nối',
            level: 'B2',
            chapter: 'B2-6',
            subgroup: 'B2-6A',
            exercises: 40,
        },
        {
            slug: 'g-B2-62',
            title: 'Finalsätze  ·  Câu chỉ mục đích',
            title_de: 'Finalsätze',
            title_local: 'Câu chỉ mục đích',
            level: 'B2',
            chapter: 'B2-6',
            subgroup: 'B2-6B',
            exercises: 0,
        },
    ],
};

const K49 = {
    chapters: [{ code: 'C1-K49', level: 'C1', no: 0, name: 'K49 · Wissenschaft · Science' }],
    lessons: [
        { slug: 'lw-k49a-grammatik', title: 'K49A · Nominalstil · Partizipien', level: 'C1', chapter: 'C1-K49', exercises: 9 },
        { slug: 'lw-k49b-grammatik', title: 'K49B · Passiv', level: 'C1', chapter: 'C1-K49', exercises: 9 },
    ],
};

const tra = (data: unknown, meta: object = {}): Record<string, Tuyen> => ({ 'GET /api/v1/ngu-phap': () => ({ json: { data, meta: { read: [], current: null, ...meta } } }) });
const where = () => screen.getByTestId('duong-dan').textContent;
const muc = (ten: string) => screen.findByRole('heading', { level: 2, name: ten });
/** Địa chỉ của các dòng bài đang hiện, theo thứ tự (không tính nút học). */
const cacBai = () => [...document.querySelectorAll<HTMLAnchorElement>('[data-bai] a:not([aria-label])')].map((a) => a.getAttribute('href'));
async function chonCap(cu: string, moi: string) {
    fireEvent.click(screen.getByRole('button', { name: `${cu}, đổi trình độ` }));
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Trình độ' })).getByRole('button', { name: new RegExp(`^${moi}`) }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}

beforeEach(async () => {
    await datLaiChoTest();
});

afterEach(async () => {
    vi.restoreAllMocks();
    await datLaiChoTest();
});

describe('Ngữ pháp: danh sách', () => {
    it('chương đầu của cấp thấp nhất khi chưa học lộ trình; tên Đức là tên dòng, tên theo tiếng không hiện; bài đầu chưa đọc có nút học', async () => {
        giaApi(tra(DS_NGU_PHAP, { read: ['g-A1-22'] }));
        renderApp('/ngu-phap');
        expect(await muc('Danh từ & mạo từ')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Về Kỹ năng' }).getAttribute('href')).toBe('/bai-tap');
        const a = screen.getByRole('link', { name: 'Genus: der, die, das, đã đọc' });
        expect(a.getAttribute('href')).toBe('/ngu-phap/g-A1-22');
        expect(within(a).getByText('Genus: der, die, das').getAttribute('lang')).toBe('de');
        // Người dùng 31/12: chỉ hiện tên, dòng xám ở dưới bỏ (còn trong title)
        expect(a.closest('li')!.textContent).not.toContain('Giống: der, die, das');
        expect(a.getAttribute('title')).toBe('Giống: der, die, das');
        expect(screen.getByRole('link', { name: 'Học: Plural' }).getAttribute('href')).toBe('/ngu-phap/g-A1-23');
        expect(screen.getByText('Đã đọc 1/2')).toBeTruthy();
    });

    it('mở sẵn chương đang học; bài khoá học: chữ của bài vào ô, điểm đầu là tên; đọc hết thì không còn nút học', async () => {
        const ds = { chapters: [...DS_NGU_PHAP.chapters, ...K49.chapters], lessons: [...DS_NGU_PHAP.lessons, ...K49.lessons] };
        giaApi(tra(ds, { current: { level: 5, chapter: 'K49' }, read: ['lw-k49a-grammatik', 'lw-k49b-grammatik'] }));
        renderApp('/ngu-phap');
        const h2 = await muc('Wissenschaft');
        expect([h2.getAttribute('lang'), h2.getAttribute('title')]).toEqual(['de', 'Science']);
        expect(screen.getByRole('button', { name: 'C1, đổi trình độ' })).toBeTruthy();
        const dong = screen.getByRole('link', { name: 'Nominalstil, đã đọc' }).closest('li')!;
        expect(dong.textContent).toBe('ANominalstil, đã đọc');
        expect(screen.queryByRole('link', { name: /^Học:/ })).toBeNull();
    });

    it('chương có nhóm con: chia nhóm theo thứ tự, bài không nhóm sau cùng; bài khoá có ổ khoá', async () => {
        giaApi(tra({ ...DS, lessons: DS.lessons.map((b) => (b.slug === 'g-B2-61' ? { ...b, locked: true } : b)) }));
        renderApp('/ngu-phap?chuong=B2-6');
        await muc('Từ nối và mệnh đề');
        expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Nghĩa của từ nối', 'Mục đích và điều kiện']);
        expect(cacBai()).toEqual(['/ngu-phap/g-B2-61', '/ngu-phap/g-B2-62', '/ngu-phap/g-B2-63']);
        expect(screen.getByRole('link', { name: 'Konnektoren, Thuộc gói Premium' })).toBeTruthy();
        // Nút học ở bài mở được đầu tiên
        expect(screen.getByRole('link', { name: 'Học: Finalsätze' })).toBeTruthy();
    });

    it('bài tra cứu là mục cuối của cấp, chuyên đề (bài không có cấp) có ở mọi cấp; mục đó không có nút tải về máy', async () => {
        vi.stubGlobal('caches', { open: vi.fn() });
        giaApi(tra(DS));
        renderApp('/ngu-phap');
        await muc('Danh từ & mạo từ');
        expect(screen.getByRole('button', { name: 'Tải chương về máy' })).toBeTruthy();
        const ds = within(screen.getByRole('complementary', { name: 'Tất cả chương' }));
        expect(ds.getAllByRole('button').map((b) => b.textContent)).toEqual([
            '1Danh từ & mạo từ, Đã đọc 0/2',
            '+Bổ trợ: phát âm, số, giờ, Đã đọc 0/1',
            '+Tra cứu và ôn tổng hợp, Đã đọc 0/2',
            '+Chuyên đề, Đã đọc 0/1',
        ]);
        fireEvent.click(ds.getByRole('button', { name: /^Tra cứu/ }));
        expect(cacBai()).toEqual(['/ngu-phap/a1-1', '/ngu-phap/tra-nhanh']);
        expect(screen.queryByRole('button', { name: 'Tải chương về máy' })).toBeNull();
        // Bài không có tên Đức thì tên theo tiếng giao diện, không gắn lang
        expect(screen.getByRole('link', { name: 'Tra nhanh: mạo từ, đại từ' }).querySelector('[lang="de"]')).toBeNull();
        await waitFor(() => expect(where()).toBe('/ngu-phap?chuong=A1-tra-cuu'));
        vi.unstubAllGlobals();
    });

    it('đổi trình độ: chỉ có chương của cấp đó; Mọi cấp thì chương của mọi cấp', async () => {
        giaApi(tra(DS_NGU_PHAP));
        renderApp('/ngu-phap');
        await muc('Danh từ & mạo từ');
        await chonCap('A1', 'A2');
        expect(where()).toBe('/ngu-phap?cap=A2');
        expect(await muc('Động từ')).toBeTruthy();
        await chonCap('A2', 'Mọi trình độ');
        const ds = within(screen.getByRole('complementary', { name: 'Tất cả chương' }));
        expect(ds.getByRole('button', { name: /Danh từ & mạo từ/ })).toBeTruthy();
        expect(ds.getByRole('button', { name: /Động từ/ })).toBeTruthy();
    });

    it('tìm trong mọi cấp, không cần dấu, cả tên Đức; điểm ngữ pháp khớp lên làm tên; không khớp thì báo; xoá chữ thì về chương', async () => {
        giaApi(tra({ chapters: [...DS.chapters, ...K49.chapters], lessons: [...DS.lessons, ...K49.lessons] }));
        renderApp('/ngu-phap');
        await muc('Danh từ & mạo từ');
        const o = screen.getByRole('searchbox', { name: 'Tìm bài ngữ pháp' });
        fireEvent.change(o, { target: { value: 'finalsaetze' } });
        expect(await screen.findByText('Tìm thấy 1 bài')).toBeTruthy();
        expect(cacBai()).toEqual(['/ngu-phap/g-B2-62']);
        expect(screen.getByRole('heading', { level: 2, name: 'B2' })).toBeTruthy();

        fireEvent.change(o, { target: { value: 'partizip' } });
        const dong = (await screen.findByRole('link', { name: 'Partizipien' })).closest('li')!;
        expect(dong.textContent).toBe('49APartizipien');

        fireEvent.change(o, { target: { value: 'so nhieu' } });
        expect(await screen.findByRole('link', { name: 'Plural' })).toBeTruthy();
        fireEvent.change(o, { target: { value: 'khong co bai nay' } });
        expect(await screen.findByText('Không có bài nào khớp.')).toBeTruthy();
        fireEvent.change(o, { target: { value: '' } });
        expect(await muc('Danh từ & mạo từ')).toBeTruthy();
    });

    it('điện thoại: kính lúp mở ô tìm và đưa tiêu điểm vào; Esc xoá chữ, Esc lần nữa thì đóng và trả tiêu điểm về nút', async () => {
        giaApi(tra(DS_NGU_PHAP));
        renderApp('/ngu-phap');
        fireEvent.click(await screen.findByRole('button', { name: 'Tìm bài ngữ pháp' }));
        const o = document.activeElement as HTMLInputElement;
        expect(o.type).toBe('search');
        fireEvent.change(o, { target: { value: 'plural' } });
        expect(await screen.findByText('Tìm thấy 1 bài')).toBeTruthy();
        fireEvent.keyDown(o, { key: 'Escape' });
        expect(o.value).toBe('');
        fireEvent.keyDown(o, { key: 'Escape' });
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Tìm bài ngữ pháp' }));
    });

    it('chỗ tra lại: Bảng động từ luôn có; Số nhiều, Bài tập chỉ khi có bộ bài', async () => {
        giaApi({ ...tra(DS_NGU_PHAP), 'GET /api/v1/bai-tap': () => ({ json: { data: DS_BAI_TAP } }) });
        const { unmount } = renderApp('/ngu-phap');
        const o = () => [...document.querySelectorAll('[data-o-nhanh] a')].map((a) => a.getAttribute('href'));
        await waitFor(() => expect(o()).toEqual(['/dong-tu', '/so-nhieu', '/bai-tap/bo']));
        unmount();

        giaApi({ ...tra(DS_NGU_PHAP), 'GET /api/v1/bai-tap': () => ({ json: { data: { ...DS_BAI_TAP, sets: [] } } }) });
        renderApp('/ngu-phap');
        await muc('Danh từ & mạo từ');
        expect(o()).toEqual(['/dong-tu']);
    });

    it('chưa có bài nào thì báo; không tải được thì thử lại được', async () => {
        giaApi(tra({ chapters: [], lessons: [] }));
        const { unmount } = renderApp('/ngu-phap');
        expect(await screen.findByText(/^Chưa có bài ngữ pháp nào/)).toBeTruthy();
        unmount();

        let lan = 0;
        giaApi({ 'GET /api/v1/ngu-phap': () => (++lan === 1 ? { status: 500, json: { message: 'x' } } : { json: { data: DS_NGU_PHAP } }) });
        renderApp('/ngu-phap');
        fireEvent.click(await screen.findByRole('button', { name: 'Thử lại' }));
        expect(await muc('Danh từ & mạo từ')).toBeTruthy();
    });
});
