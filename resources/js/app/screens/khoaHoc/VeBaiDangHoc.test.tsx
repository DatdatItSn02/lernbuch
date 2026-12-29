import 'fake-indexeddb/auto';
// Giao diện L, đợt 27e: màn mở từ một bước của trình học (?ve=) có nút quay lại đúng bước (và trang) đó. 29/12: trong trình học không còn link sang
// phần khác, nhưng địa chỉ có ?ve= đã lưu và trang /khoa-hoc/K05/S02 vẫn dùng đường về này.
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { datLaiChoTest } from '../../lib/hangCho';
import type { PhanChiTiet } from '../../lib/khoaHoc';
import type { Tuyen } from '../../../test/fakeApi';
import { chiTiet, giaNoiDung, phienMau, theHoc, tuyenChuDe } from '../../../test/noiDungGia';
import { renderApp } from '../../../test/render';

const BANG = '| Deutsch | English |\n|---|---|\n| das Brot | bread |\n| das Mehl | flour |';
const phan: PhanChiTiet = {
    data: {
        chapter: { code: 'K05', level: 1, title_de: 'Mein Tag', title_en: null },
        code: 'K05.S02',
        kind: 'lesson',
        lesson_code: 'K05B',
        title_de: 'Aufstehen',
        title_en: null,
        intro: null,
        blocks: [
            { code: 'K05.S02.B00', kind: 'vocab', title_de: 'Wortschatz', title_en: null, body: BANG, topic: { slug: 'banh-mi-tu-vung', name: 'Brot' } },
            {
                code: 'K05.S02.B01',
                kind: 'grammar',
                title_de: 'Grammatik',
                title_en: null,
                body: '**1. Sie.** Erste Seite.\n\n**2. du.** Zweite Seite.',
                lesson: { slug: 'lw-k05b-grammatik', title: 'Sie; du' },
            },
        ],
        prev: null,
        next: null,
    },
    meta: { done: [] },
} as unknown as PhanChiTiet;

const baiNguPhap = {
    slug: 'lw-k05b-grammatik',
    title: 'Sie; du',
    level: 'A1',
    chapter: null,
    blocks: [],
    sets: [{ slug: 'lw-k05b', title: 'Übungen', count: 12 }],
    prev: null,
    next: { slug: 'lw-k05c-grammatik', title: 'ihr' },
};

const moApp = (duong: string, them: Record<string, Tuyen> = {}) => {
    const goi = giaNoiDung({
        ...tuyenChuDe('banh-mi-tu-vung'),
        'GET /api/v1/khoa-hoc/K05/S02': () => ({ json: phan }),
        'GET /api/v1/khoa-hoc/K05/S02/the': () => ({ json: { data: { cards: [] } } }),
        'GET /api/v1/ngu-phap/lw-k05b-grammatik': () => ({ json: { data: baiNguPhap } }),
        'GET /api/v1/ngu-phap/lw-k05c-grammatik': () => ({ json: { data: { ...baiNguPhap, slug: 'lw-k05c-grammatik', title: 'ihr', next: null, prev: { slug: 'lw-k05b-grammatik', title: 'Sie; du' } } } }),
        'GET /api/v1/the/2': () => ({ json: { data: chiTiet(2) } }),
        'GET /api/v1/the/3': () => ({ json: { data: chiTiet(3) } }),
        ...them,
    });
    renderApp(duong);
    return goi;
};
const CHU_DE = `/chu-de/banh-mi-tu-vung?ve=${encodeURIComponent('/khoa-hoc/K05/S02/hoc?b=1')}`;
const noi = () => screen.getByTestId('duong-dan').textContent;
const bam = async (ten: string | RegExp) => fireEvent.click(await screen.findByRole('link', { name: ten }));

beforeEach(async () => await datLaiChoTest());
afterEach(async () => await datLaiChoTest());

describe('Về bài đang học', () => {
    it('trong trình học không có link nào ra ngoài bài, trừ nút thoát về trang chương', async () => {
        for (const b of [1, 2]) {
            moApp(`/khoa-hoc/K05/S02/hoc?b=${b}`);
            await screen.findByRole('heading', { level: 1 });
            const ra = screen.getAllByRole('link').map((a) => a.getAttribute('href')).filter((h) => !h?.startsWith('/khoa-hoc/K05/S02/hoc'));
            expect(ra).toEqual(['/khoa-hoc/K05']);
            cleanup();
        }
    });

    it('trang 2 của bước Ngữ pháp → bài ngữ pháp → về đúng trang 2', async () => {
        moApp(`/ngu-phap/lw-k05b-grammatik?ve=${encodeURIComponent('/khoa-hoc/K05/S02/hoc?b=2&t=2')}`);
        await screen.findByRole('link', { name: 'Làm bài tập' });
        await bam('Về bài đang học');
        expect(await screen.findByText('Trang 2 trên 2')).toBeTruthy();
        expect(noi()).toBe('/khoa-hoc/K05/S02/hoc?b=2&t=2');
    });

    it('sang bài ngữ pháp kế, làm bài tập: đường về vẫn là bài đang học', async () => {
        moApp(`/ngu-phap/lw-k05b-grammatik?ve=${encodeURIComponent('/khoa-hoc/K05/S02/hoc?b=2')}`);
        const lam = new URL((await screen.findByRole('link', { name: 'Làm bài tập' })).getAttribute('href') ?? '', 'http://x');
        // Làm xong thì về bài ngữ pháp, từ đó vẫn về được bài đang học
        expect(lam.searchParams.get('ve')).toBe('/ngu-phap/lw-k05b-grammatik?ve=%2Fkhoa-hoc%2FK05%2FS02%2Fhoc%3Fb%3D2');
        await bam('Bài sau');
        await waitFor(() => expect(noi()).toContain('/ngu-phap/lw-k05c-grammatik'));
        await bam('Về bài đang học');
        await waitFor(() => expect(noi()).toBe('/khoa-hoc/K05/S02/hoc?b=2'));
    });

    it('trang chủ đề: lọc, mở thẻ, sang thẻ sau rồi quay lại vẫn còn bộ lọc và đường về bài', async () => {
        moApp(CHU_DE);
        expect(await screen.findByRole('link', { name: 'Về bài đang học' })).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Tìm và lọc' }));
        fireEvent.click(await screen.findByRole('button', { name: /^A1/ }));
        await waitFor(() => expect(noi()).toContain('cap=1'));
        const chuDe = noi();
        expect(new URLSearchParams(chuDe?.split('?')[1]).get('ve')).toBe('/khoa-hoc/K05/S02/hoc?b=1');

        await bam('das Brot');
        // Nút quay lại của thẻ mang tên chủ đề và về đúng danh sách đang lọc, kể cả sau khi sang thẻ kế
        await bam(/^Từ sau/);
        await waitFor(() => expect(noi()).toBe('/tu/3'));
        await bam('Bánh mì · bánh ngọt');
        await waitFor(() => expect(noi()).toBe(chuDe));
        await bam('Về bài đang học');
        await waitFor(() => expect(noi()).toBe('/khoa-hoc/K05/S02/hoc?b=1'));
    });

    it('bỏ lọc ở trang chủ đề không làm mất đường về', async () => {
        const ve = encodeURIComponent('/khoa-hoc/K05/S02/hoc?b=1');
        moApp(`/chu-de/banh-mi-tu-vung?tim=xyz&ve=${ve}`);
        fireEvent.click(await screen.findByRole('button', { name: 'Bỏ lọc' }));
        await waitFor(() => expect(noi()).toBe('/chu-de/banh-mi-tu-vung?ve=%2Fkhoa-hoc%2FK05%2FS02%2Fhoc%3Fb%3D1'));
        expect((await screen.findByRole('link', { name: 'Về bài đang học' })).getAttribute('href')).toBe('/khoa-hoc/K05/S02/hoc?b=1');
    });

    it('phiên học mở từ chủ đề của bài: thoát thì về chủ đề còn đường về; học xong thì nút chính là Về bài đang học', async () => {
        const phien: Record<string, Tuyen> = {
            'POST /api/v1/hoc/phien': () => ({ status: 201, json: { data: phienMau([theHoc(2)], { topic: { slug: 'banh-mi-tu-vung', name: 'Bánh mì' } }) } }),
            'POST /api/v1/hoc/luot-cham': (b) => ({ json: { data: { received: (b as { reviews: unknown[] }).reviews.length, duplicates: 0, skipped: [], coins: 0, too_fast: 0, cards: [], today: { reviewed: 1, goal: 20, coins: 0, streak: 1 } } } }),
            'GET /api/v1/hoc/con-lai': () => ({ json: { data: { review: 0, new: 3 } } }),
        };
        moApp(CHU_DE, phien);
        await bam(/^Học \d+ từ mới/);
        await screen.findByRole('heading', { level: 1, name: 'das Brot' });
        expect(noi()).toBe('/hoc?chu-de=banh-mi-tu-vung');
        fireEvent.click(screen.getByRole('button', { name: /^Thoát/ }));
        await waitFor(() => expect(noi()).toBe('/chu-de/banh-mi-tu-vung?ve=%2Fkhoa-hoc%2FK05%2FS02%2Fhoc%3Fb%3D1'));

        await bam(/^Học \d+ từ mới/);
        await screen.findByRole('heading', { level: 1, name: 'das Brot' });
        fireEvent.keyDown(document.body, { key: ' ' });
        fireEvent.keyDown(document.body, { key: '3' });
        const ve = await screen.findByRole('link', { name: 'Về bài đang học' });
        expect(ve.getAttribute('href')).toBe('/khoa-hoc/K05/S02/hoc?b=1');
        const nut = within(ve.parentElement as HTMLElement).getAllByRole('link').map((a) => a.textContent);
        expect(nut[0]).toBe('Về bài đang học');
        // Học thêm một lượt nữa vẫn nhớ bài đang học
        fireEvent.click(await screen.findByRole('link', { name: /^Học thêm/ }));
        await screen.findByRole('heading', { level: 1, name: 'das Brot' });
        fireEvent.keyDown(document.body, { key: ' ' });
        fireEvent.keyDown(document.body, { key: '3' });
        await bam('Về bài đang học');
        await waitFor(() => expect(noi()).toBe('/khoa-hoc/K05/S02/hoc?b=1'));
    });
});
