import 'fake-indexeddb/auto';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { giaApi } from '../../../test/fakeApi';
import { BAI_GIONG, CHUONG, DS_BAI_TAP, DS_NGU_PHAP } from '../../../test/luyenTapGia';
import { giaNoiDung, trangChuDe } from '../../../test/noiDungGia';
import { renderApp } from '../../../test/render';
import type { BaiNguPhap, BoBai, Chuong, DanhSachBaiTap, DanhSachNguPhap } from '../../lib/baiTap';
import { datLaiChoTest } from '../../lib/hangCho';

// G3 tuần 1: tên Đức và tên theo tiếng, nhóm con của chương, phần Tra cứu; liên kết bài và chủ đề;
// bộ dài có phiên ngắn, chương chưa có bài luyện.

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

beforeEach(async () => {
    await datLaiChoTest();
});

afterEach(async () => {
    vi.restoreAllMocks();
    await datLaiChoTest();
});

describe('Ngữ pháp G3', () => {
    it('tên Đức là dòng chính (lang="de"), tên theo tiếng là dòng phụ; nhóm con theo thứ tự, bài không nhóm sau cùng', async () => {
        giaApi({ 'GET /api/v1/ngu-phap': () => ({ json: { data: DS } }) });
        renderApp('/ngu-phap');

        const chuong = (await screen.findByText('6. Từ nối và mệnh đề')).closest('details') as HTMLElement;
        const link = within(chuong).getByRole('link', { name: /Konnektoren/ });
        expect(within(link).getByText('Konnektoren').getAttribute('lang')).toBe('de');
        expect(link.textContent).toContain('· Từ nối');
        expect(
            within(chuong)
                .getAllByRole('heading', { level: 3 })
                .map((h) => h.textContent),
        ).toEqual(['Nghĩa của từ nối', 'Mục đích và điều kiện']);
        // Thứ tự hiện: nhóm A, nhóm B, rồi bài không nhóm (dù bài đó xếp trước trong dữ liệu)
        expect(
            within(chuong)
                .getAllByRole('link')
                .map((a) => a.getAttribute('href')),
        ).toEqual(['/ngu-phap/g-B2-61', '/ngu-phap/g-B2-62', '/ngu-phap/g-B2-63']);
        // Bài không tên Đức: dòng chính là title_local, không gắn lang
        const tra = screen.getByRole('link', {
            name: /Tra nhanh: mạo từ, đại từ/,
        });
        expect(tra.querySelector('[lang="de"]')).toBeNull();
    });

    it('phần Tra cứu ở cuối, chia theo cấp, có liên kết nhảy kèm số bài; số bài của cấp chỉ tính bài theo chương', async () => {
        giaApi({ 'GET /api/v1/ngu-phap': () => ({ json: { data: DS } }) });
        const cuon = vi.fn();
        Element.prototype.scrollIntoView = cuon;
        renderApp('/ngu-phap');

        const phan = await screen.findByRole('region', {
            name: 'Tra cứu và ôn tổng hợp',
        });
        expect(within(phan).getByText('Bài tổng hợp và bảng tra nhanh, không nằm trong lộ trình chương.')).toBeTruthy();
        expect([...phan.querySelectorAll('summary')].map((s) => s.firstElementChild?.textContent)).toEqual(['A1']);
        expect(
            within(phan)
                .getAllByRole('link')
                .map((a) => a.getAttribute('href')),
        ).toEqual(['/ngu-phap/a1-1', '/ngu-phap/tra-nhanh']);
        // Tra cứu là phần cuối trang (sau Chuyên đề)
        const h2 = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
        expect(h2.at(-1)).toBe('Tra cứu và ôn tổng hợp');
        expect(screen.getByRole('heading', { level: 2, name: /A1/ }).textContent).toBe('A13 điểm ngữ pháp');

        fireEvent.click(screen.getByRole('link', { name: 'Tra cứu (2)' }));
        expect(cuon).toHaveBeenCalled();
    });

    it('lọc cấp và ô tìm áp dụng cho cả phần Tra cứu; tìm khớp cả tên Đức', async () => {
        giaApi({ 'GET /api/v1/ngu-phap': () => ({ json: { data: DS } }) });
        renderApp('/ngu-phap');
        await screen.findByRole('region', { name: 'Tra cứu và ôn tổng hợp' });

        fireEvent.click(screen.getByRole('button', { name: 'B2' }));
        expect(screen.queryByRole('region', { name: 'Tra cứu và ôn tổng hợp' })).toBeNull();
        expect(screen.queryByRole('link', { name: /Tra cứu \(/ })).toBeNull();
        expect(screen.getByText('6. Từ nối và mệnh đề')).toBeTruthy();

        fireEvent.click(screen.getByRole('button', { name: 'Tất cả cấp' }));
        const tim = screen.getByRole('searchbox', { name: 'Tìm bài ngữ pháp' });
        fireEvent.change(tim, { target: { value: 'finalsaetze' } });
        await waitFor(() => expect(screen.queryByRole('link', { name: /Konnektoren/ })).toBeNull());
        expect(screen.getByRole('link', { name: /Finalsätze/ })).toBeTruthy();

        fireEvent.change(tim, { target: { value: 'tra nhanh' } });
        await waitFor(() => expect(screen.queryByRole('link', { name: /Finalsätze/ })).toBeNull());
        expect(within(screen.getByRole('region', { name: 'Tra cứu và ôn tổng hợp' })).getAllByRole('link')).toHaveLength(1);
        expect(screen.getByRole('link', { name: 'Tra cứu (1)' })).toBeTruthy();
    });

    const bai: BaiNguPhap = {
        ...BAI_GIONG,
        slug: 'g-B2-62',
        title: 'Finalsätze  ·  Câu chỉ mục đích',
        level: 'B2',
        chapter: B26,
        role: 'core',
        title_de: 'Finalsätze',
        title_local: 'Câu chỉ mục đích',
        sets: [],
        topics: [{ slug: 'banh-mi-tu-vung', name: 'Bánh mì · bánh ngọt' }],
    };

    it('trang bài: tên Đức trong h1, từ vựng liên quan; bài chính chưa có bộ thì báo đang soạn', async () => {
        giaApi({
            'GET /api/v1/ngu-phap/g-B2-62': () => ({ json: { data: bai } }),
        });
        renderApp('/ngu-phap/g-B2-62');

        const h1 = await screen.findByRole('heading', { level: 1 });
        expect(h1.textContent).toBe('Finalsätze');
        expect(h1.getAttribute('lang')).toBe('de');
        expect(screen.getByText('Câu chỉ mục đích')).toBeTruthy();
        expect(screen.getByText('B2').tagName).toBe('LI');
        expect(screen.getByText('6. Từ nối và mệnh đề').tagName).toBe('LI');
        expect(screen.getByText('Bài này chưa có bài luyện. Đang soạn.')).toBeTruthy();
        const tuVung = screen.getByRole('region', {
            name: 'Từ vựng liên quan',
        });
        expect(within(tuVung).getByRole('link', { name: 'Bánh mì · bánh ngọt' }).getAttribute('href')).toBe('/chu-de/banh-mi-tu-vung');
    });

    it('bài tra cứu và bài cũ (chưa có vai trò) không có bộ: không hiện câu đang soạn', async () => {
        giaApi({
            'GET /api/v1/ngu-phap/tra-nhanh': () => ({
                json: {
                    data: {
                        ...bai,
                        slug: 'tra-nhanh',
                        title: 'Tra nhanh',
                        role: 'reference',
                        title_de: null,
                        title_local: 'Tra nhanh: mạo từ',
                        chapter: null,
                        level: 'A1',
                        topics: [],
                    },
                },
            }),
        });
        renderApp('/ngu-phap/tra-nhanh');
        expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe('Tra nhanh: mạo từ');
        expect(screen.queryByText('Bài này chưa có bài luyện. Đang soạn.')).toBeNull();
        expect(screen.queryByRole('region', { name: 'Từ vựng liên quan' })).toBeNull();
    });

    it('bài cũ chưa có vai trò, không có bộ: không hiện câu đang soạn', async () => {
        giaApi({
            'GET /api/v1/ngu-phap/g-A1-22': () => ({
                json: { data: { ...BAI_GIONG, sets: [] } },
            }),
        });
        renderApp('/ngu-phap/g-A1-22');
        await screen.findByRole('heading', { level: 1 });
        expect(screen.queryByText('Bài này chưa có bài luyện. Đang soạn.')).toBeNull();
    });

    it('trang chủ đề có ngữ pháp liên quan, tên Đức gắn lang', async () => {
        giaNoiDung({
            'GET /api/v1/chu-de/banh-mi-tu-vung': (_b, u) => {
                const kq = trangChuDe('banh-mi-tu-vung', u);
                return {
                    json: kq && {
                        ...kq,
                        data: {
                            ...kq.data,
                            grammar: [
                                {
                                    slug: 'g-B2-61',
                                    title: 'Konnektoren  ·  Từ nối',
                                    title_de: 'Konnektoren',
                                    title_local: 'Từ nối',
                                },
                            ],
                        },
                    },
                };
            },
        });
        renderApp('/chu-de/banh-mi-tu-vung');
        const lienQuan = await screen.findByRole('region', {
            name: 'Ngữ pháp liên quan',
        });
        const a = within(lienQuan).getByRole('link', { name: /Konnektoren/ });
        expect(a.getAttribute('href')).toBe('/ngu-phap/g-B2-61');
        expect(within(a).getByText('Konnektoren').getAttribute('lang')).toBe('de');
    });
});

describe('Bài tập G3', () => {
    const boDai: BoBai = {
        slug: 'bt-dai',
        title: 'Từ nối: bộ dài',
        section: 'level',
        level: 'B2',
        lesson: 'g-B2-61',
        group: null,
        note: null,
        count: 40,
        done: 0,
        weak: 0,
        session: 10,
    };
    const ds: DanhSachBaiTap = {
        ...DS_BAI_TAP,
        sets: [
            ...DS_BAI_TAP.sets,
            boDai,
            {
                ...boDai,
                slug: 'bt-ngan',
                title: 'Bộ ngắn',
                count: 8,
                session: 10,
            },
        ],
        lessons: [
            ...DS_BAI_TAP.lessons,
            {
                slug: 'g-B2-61',
                title: 'Konnektoren  ·  Từ nối',
                level: 'B2',
                chapter: 'B2-6',
            },
        ],
        chapters: [...DS_BAI_TAP.chapters, B26],
        empty_chapters: [
            {
                code: 'A2-1',
                level: 'A2',
                no: 1,
                name: 'Động từ khuyết thiếu',
                lessons: 1,
            },
        ],
    };

    it('bộ dài hơn cỡ phiên: nút chính "Luyện 10 câu", nút phụ "Cả bộ (40)"; bộ ngắn như cũ', async () => {
        giaApi({ 'GET /api/v1/bai-tap': () => ({ json: { data: ds } }) });
        renderApp('/bai-tap/bo');

        const phien = await screen.findByRole('link', {
            name: 'Luyện 10 câu: Từ nối: bộ dài',
        });
        expect(phien.getAttribute('href')).toBe('/bai-tap/lam?bo=bt-dai&n=10&ve=%2Fbai-tap%2Fbo');
        expect(within(phien).getByText('Luyện 10 câu')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Cả bộ (40): Từ nối: bộ dài' }).getAttribute('href')).toBe('/bai-tap/lam?bo=bt-dai&n=20&ve=%2Fbai-tap%2Fbo');
        // Bộ 8 câu, cỡ phiên 10: một liên kết cả hàng như trước
        expect(screen.getByRole('link', { name: /^Bộ ngắn/ }).getAttribute('href')).toBe('/bai-tap/lam?bo=bt-ngan&n=20&ve=%2Fbai-tap%2Fbo');
        expect(screen.getAllByText(/^Luyện \d+ câu$/)).toHaveLength(1);
    });

    it('chương chưa có bài luyện hiện đúng chỗ theo thứ tự chương, không bấm được', async () => {
        giaApi({ 'GET /api/v1/bai-tap': () => ({ json: { data: ds } }) });
        renderApp('/bai-tap/bo');

        const a2 = await screen.findByRole('region', { name: 'A2' });
        const dong = within(a2).getByText('1. Động từ khuyết thiếu').parentElement as HTMLElement;
        expect(within(dong).getByText('Đang soạn bài luyện')).toBeTruthy();
        expect(dong.closest('a, button, summary')).toBeNull();
        // Chương 1 (đang soạn) đứng trước chương 3 (có bộ)
        const tieuDe = [...a2.querySelectorAll('summary .flex-1, div > span.flex-1')].map((e) => e.textContent);
        expect(tieuDe).toEqual(['1. Động từ khuyết thiếu', `3. ${CHUONG[2].name}`]);

        // Lọc cấp khác thì không hiện
        fireEvent.click(screen.getByRole('button', { name: 'A1' }));
        expect(screen.queryByText('Đang soạn bài luyện')).toBeNull();
    });
});
