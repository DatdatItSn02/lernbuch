import 'fake-indexeddb/auto';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { giaApi } from '../../../test/fakeApi';
import { BAI_GIONG, CHUONG, DS_BAI_TAP } from '../../../test/luyenTapGia';
import { giaNoiDung, trangChuDe } from '../../../test/noiDungGia';
import { renderApp } from '../../../test/render';
import type { BaiNguPhap, BoBai, Chuong, DanhSachBaiTap } from '../../lib/baiTap';
import { datLaiChoTest } from '../../lib/hangCho';

// G3 tuần 1: tên Đức và tên theo tiếng; liên kết bài và chủ đề; bộ dài có phiên ngắn, chương chưa có bài luyện.
// Danh sách bài (nhóm con của chương, tra cứu) ở DanhSachNguPhap.test.tsx.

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

beforeEach(async () => {
    await datLaiChoTest();
});

afterEach(async () => {
    vi.restoreAllMocks();
    await datLaiChoTest();
});

describe('Ngữ pháp G3', () => {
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
        expect(screen.getByText('Bài này chưa có bài luyện, đang được soạn.')).toBeTruthy();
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
        expect(screen.queryByText('Bài này chưa có bài luyện, đang được soạn.')).toBeNull();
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
        expect(screen.queryByText('Bài này chưa có bài luyện, đang được soạn.')).toBeNull();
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
        renderApp('/bai-tap/bo?cap=tat-ca');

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
        renderApp('/bai-tap/bo?cap=A2');

        const a2 = await screen.findByRole('region', { name: 'A2' });
        const dong = within(a2).getByText('1. Động từ khuyết thiếu').parentElement as HTMLElement;
        expect(within(dong).getByText('Đang soạn bài luyện')).toBeTruthy();
        expect(dong.closest('a, button, summary')).toBeNull();
        // Chương 1 (đang soạn) đứng trước chương 3 (có bộ)
        const tieuDe = [...a2.querySelectorAll('summary .flex-1, div > span.flex-1')].map((e) => e.textContent);
        expect(tieuDe).toEqual(['1. Động từ khuyết thiếu', `3. ${CHUONG[2].name}`]);

        // Cấp khác thì không hiện
        fireEvent.click(screen.getByRole('button', { name: 'A2, đổi trình độ' }));
        fireEvent.click(within(screen.getByRole('dialog', { name: 'Trình độ' })).getByRole('button', { name: /^A1/ }));
        expect(await screen.findByRole('region', { name: 'A1' })).toBeTruthy();
        expect(screen.queryByText('Đang soạn bài luyện')).toBeNull();
    });
});
