import 'fake-indexeddb/auto';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { giaApi, type Tuyen } from '../../test/fakeApi';
import { giaCaches } from '../../test/fakeCaches';
import { giaNoiDung } from '../../test/noiDungGia';
import { renderApp } from '../../test/render';

const where = () => screen.getByTestId('duong-dan').textContent;

// Giao diện L, đợt 27g (docs/viec-giao-dien-l-dot-27.md mục 7.1): mỗi lúc một chương, mở sẵn chương đang học theo lộ trình.
type CdGia = { slug: string; name?: string; n?: number; hoc?: number; locked?: true };
type MucGia = { slug: string; name: string; topics: CdGia[] };
type NhomGia = { slug: string; name: string; parents: MucGia[] };
type Nay = { group: string; parent: string };

function cayGia(groups: NhomGia[], nay: Nay | null = null, bo = 'vocab') {
    const ra = groups.map((g) => {
        const parents = g.parents.map((p) => ({
            slug: p.slug,
            name: p.name,
            topics: p.topics.map((cd) => ({
                slug: cd.slug,
                name: cd.name ?? `Chủ đề ${cd.slug}`,
                icon: null,
                card_count: cd.n ?? 10,
                learned_count: cd.hoc ?? 0,
                ...(cd.locked ? { locked: true as const } : {}),
            })),
        }));
        const cds = parents.flatMap((p) => p.topics);
        return {
            slug: g.slug,
            name: g.name,
            topic_count: cds.length,
            card_count: cds.reduce((a, c) => a + c.card_count, 0),
            learned_count: cds.reduce((a, c) => a + c.learned_count, 0),
            parents,
        };
    });
    return { collection: { code: bo, name: 'Từ vựng' }, topic_count: 0, card_count: 0, levels: [], pos: [], groups: ra, current: nay };
}

function moCay(
    groups: NhomGia[],
    { nay = null, boThe = [{ code: 'vocab', card_count: 30 }], doi = {} }: { nay?: Nay | null; boThe?: { code: string; card_count: number }[]; doi?: Record<string, Tuyen> } = {},
) {
    giaCaches();
    return giaApi({
        'GET /api/v1/chu-de?bo=vocab': () => ({ json: { data: cayGia(groups, nay) } }),
        'GET /api/v1/bo-the': () => ({ json: { data: boThe.map((b) => ({ ...b, name: b.code })) } }),
        ...doi,
    });
}

const muc = (slug: string, topics: CdGia[], name = `Mục ${slug}`): MucGia => ({ slug, name, topics });
/** Ba chương của A1, chương 2 đang học. */
const A1: NhomGia = {
    slug: 'lw-a1',
    name: 'A1',
    parents: [
        muc('lw-k01-hallo', [{ slug: 'k1a', hoc: 10 }], 'Hallo! · Hello!'),
        muc('lw-k02-familie', [{ slug: 'k2a', name: 'Meine Familie — My family', hoc: 4 }, { slug: 'k2b' }], 'Familie · Family'),
        muc('lw-k03-im-buero', [{ slug: 'k3a' }], 'Im Büro · In the office'),
    ],
};
const A2: NhomGia = { slug: 'lw-a2', name: 'A2', parents: [muc('lw-k13-reisen', [{ slug: 'k13a' }], 'Reisen · Travel')] };

const nutNhom = () => screen.queryByRole('button', { name: /, đổi trình độ hay nhóm chủ đề$/ });
const tenMuc = () => screen.getByRole('heading', { level: 2 }).textContent;
const dai = () => screen.getByRole('group', { name: 'Các mục, vuốt ngang để đổi' });
const danhSach = (ten = 'Tất cả chương') => screen.getByRole('complementary', { name: ten });
/** Các dòng chủ đề nhỏ: loại dòng và tên đọc của link. */
const cacDong = () => [...document.querySelectorAll<HTMLElement>('[data-chu-de]')].map((li) => [li.dataset.chuDe, within(li).getAllByRole('link')[0].textContent]);
const moTrang = async (duong = '/chu-de') => {
    const kq = renderApp(duong);
    await screen.findByRole('heading', { level: 2 });
    return kq;
};

afterEach(() => vi.restoreAllMocks());

describe('Chủ đề: mở sẵn đúng chỗ', () => {
    it('mở chương đang học theo lộ trình (máy chủ trả current), không đổi địa chỉ; tiêu đề trang chỉ cho trình đọc màn hình', async () => {
        moCay([A1, A2], { nay: { group: 'lw-a1', parent: 'lw-k03-im-buero' } });
        await moTrang();
        expect(tenMuc()).toBe('Im Büro');
        expect(nutNhom()?.textContent).toBe('A1');
        expect(where()).toBe('/chu-de');
        expect(screen.getByRole('heading', { level: 1, name: 'Chủ đề' }).className).toContain('sr-only');
        expect(document.title).toBe('Chủ đề · Lernbuch');
        // Không còn hàng tab trình độ, không còn lưới ô ảnh
        expect(screen.queryByRole('group', { name: 'Nhóm' })).toBeNull();
        expect(cacDong()).toEqual([['tiep', 'Chủ đề k3a, đã học 0/10 từ']]);
    });

    it('chưa học lộ trình: nhóm đầu có chủ đề đang học dở, đúng chương đang dở', async () => {
        moCay([A2, A1]);
        await moTrang();
        expect(nutNhom()?.textContent).toBe('A1');
        expect(tenMuc()).toBe('Familie');
    });

    it('chưa học gì dở: chương đầu chưa học hết; học hết cả thì chương đầu', async () => {
        moCay([{ slug: 'a', name: 'A1', parents: [muc('p1', [{ slug: 'x1', hoc: 10 }]), muc('p2', [{ slug: 'x2' }])] }]);
        const { unmount } = await moTrang();
        expect(tenMuc()).toBe('Mục p2');
        unmount();
        moCay([{ slug: 'a', name: 'A1', parents: [muc('p1', [{ slug: 'x1', hoc: 10 }]), muc('p2', [{ slug: 'x2', hoc: 10 }])] }]);
        await moTrang('/chu-de?bo=x');
        expect(tenMuc()).toBe('Mục p1');
    });

    it('chương đang học của lộ trình không có trong cây (chưa có từ): vẫn đúng trình độ, chương theo luật thường', async () => {
        moCay([A1, A2], { nay: { group: 'lw-a2', parent: 'lw-k99-khong-co' } });
        await moTrang();
        expect(nutNhom()?.textContent).toBe('A2');
        expect(tenMuc()).toBe('Reisen');
    });

    it('link cũ ?nhom=&muc= mở đúng chương; chỉ có ?muc= cũng được; muc lạ hay nhom lạ thì theo lộ trình', async () => {
        const nay = { group: 'lw-a1', parent: 'lw-k02-familie' };
        for (const [duong, ten] of [
            ['/chu-de?nhom=lw-a1&muc=lw-k03-im-buero', 'Im Büro'],
            ['/chu-de?muc=lw-k13-reisen', 'Reisen'],
            ['/chu-de?nhom=lw-a2', 'Reisen'],
            ['/chu-de?muc=khong-co', 'Familie'],
            ['/chu-de?nhom=khong-co', 'Familie'],
        ]) {
            moCay([A1, A2], { nay });
            const { unmount } = await moTrang(duong);
            expect([duong, tenMuc()]).toEqual([duong, ten]);
            unmount();
        }
    });
});

describe('Chủ đề: đổi chương', () => {
    const mo = async (duong?: string) => {
        moCay([A1], { nay: { group: 'lw-a1', parent: 'lw-k02-familie' } });
        return moTrang(duong);
    };

    it('Chương sau, Chương trước: đổi tên, danh sách và thanh vị trí; hết đầu thì nút tắt; ngừng đổi thì địa chỉ mới ghi, không thêm bước lịch sử', async () => {
        await mo();
        expect(screen.getByRole('img', { name: 'Chương 2 trên 3' })).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Chương sau' }));
        expect(tenMuc()).toBe('Im Büro');
        expect(screen.getByRole('img', { name: 'Chương 3 trên 3' }).querySelectorAll('[data-doan]')).toHaveLength(3);
        expect((screen.getByRole('button', { name: 'Chương sau' }) as HTMLButtonElement).disabled).toBe(true);
        expect(where()).toBe('/chu-de');
        await waitFor(() => expect(where()).toBe('/chu-de?nhom=lw-a1&muc=lw-k03-im-buero'));
        fireEvent.click(screen.getByRole('button', { name: 'Chương trước' }));
        fireEvent.click(screen.getByRole('button', { name: 'Chương trước' }));
        expect(tenMuc()).toBe('Hallo!');
        expect((screen.getByRole('button', { name: 'Chương trước' }) as HTMLButtonElement).disabled).toBe(true);
        await waitFor(() => expect(where()).toBe('/chu-de?nhom=lw-a1&muc=lw-k01-hallo'));
    });

    it('dải bìa: mỗi chương một nút mang số và tên, nút đang chọn có aria-current; phím mũi tên, Home, End', async () => {
        await mo();
        const nut = () => within(dai()).getAllByRole('button').map((b) => [b.getAttribute('aria-label'), b.getAttribute('aria-current')]);
        expect(nut()).toEqual([
            ['1. Hallo!', null],
            ['2. Familie', 'true'],
            ['3. Im Büro', null],
        ]);
        fireEvent.keyDown(dai(), { key: 'ArrowRight' });
        expect(tenMuc()).toBe('Im Büro');
        fireEvent.keyDown(dai(), { key: 'ArrowRight' });
        expect(tenMuc()).toBe('Im Büro');
        fireEvent.keyDown(dai(), { key: 'Home' });
        expect(tenMuc()).toBe('Hallo!');
        fireEvent.keyDown(dai(), { key: 'End' });
        expect(tenMuc()).toBe('Im Büro');
        fireEvent.click(within(dai()).getByRole('button', { name: '2. Familie' }));
        expect(tenMuc()).toBe('Familie');
    });

    it('vuốt dải: bìa vào giữa thì chương đó được chọn và được đọc lên', async () => {
        await mo();
        const el = dai();
        // jsdom không dàn trang: ba bìa rộng 200, dải rộng 300, đệm hai đầu 50
        Object.defineProperty(el, 'clientWidth', { value: 300 });
        [...el.children].forEach((e, i) => Object.defineProperties(e, { offsetLeft: { value: 50 + i * 200 }, offsetWidth: { value: 200 } }));
        // Dải tự nhảy (trình duyệt dàn trang lại) mà không ai chạm: giữ chương, đưa bìa về giữa
        const keo = vi.fn((o: ScrollToOptions) => (el.scrollLeft = o.left ?? 0));
        el.scrollTo = keo as unknown as typeof el.scrollTo;
        el.scrollLeft = 0;
        fireEvent.scroll(el);
        await waitFor(() => expect(keo).toHaveBeenCalledWith({ left: 200, behavior: 'instant' }));
        expect(tenMuc()).toBe('Familie');

        fireEvent.pointerDown(el);
        el.scrollLeft = 400;
        fireEvent.scroll(el);
        await waitFor(() => expect(tenMuc()).toBe('Im Büro'));
        expect(document.querySelector('[aria-live="polite"].sr-only')?.textContent).toBe('Im Büro');
        // Trôi chưa tới nửa đường thì vẫn là chương cũ
        el.scrollLeft = 320;
        fireEvent.scroll(el);
        await act(() => new Promise((r) => requestAnimationFrame(r)));
        expect(tenMuc()).toBe('Im Büro');
    });

    it('máy tính: danh sách chương ở cột trái, mỗi dòng có số từ đã học cho trình đọc; bấm là đổi', async () => {
        await mo();
        const dong = () => within(danhSach()).getAllByRole('button').map((b) => [b.textContent, b.getAttribute('aria-current')]);
        expect(dong()).toEqual([
            ['1Hallo!, đã học 10/10 từ', null],
            ['2Familie, đã học 4/20 từ', 'true'],
            ['3Im Büro, đã học 0/10 từ', null],
        ]);
        fireEvent.click(within(danhSach()).getByRole('button', { name: /^Im Büro/ }));
        expect(tenMuc()).toBe('Im Büro');
        expect(dong()[2][1]).toBe('true');
    });

    it('điện thoại: phiếu Tất cả chương; chọn một chương thì phiếu đóng và chương đổi', async () => {
        await mo();
        fireEvent.click(screen.getByRole('button', { name: 'Tất cả chương' }));
        const phieu = screen.getByRole('dialog', { name: 'Tất cả chương' });
        fireEvent.click(within(phieu).getByRole('button', { name: /^Hallo!/ }));
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(tenMuc()).toBe('Hallo!');
    });

    it('bấm lại mục Chủ đề ở menu thì về chương đang học', async () => {
        await mo('/chu-de?nhom=lw-a1&muc=lw-k03-im-buero');
        expect(tenMuc()).toBe('Im Büro');
        fireEvent.click(within(screen.getAllByRole('navigation', { name: 'Điều hướng chính' })[0]).getByRole('link', { name: 'Chủ đề' }));
        await waitFor(() => expect(tenMuc()).toBe('Familie'));
        expect(where()).toBe('/chu-de');
    });

    it('lỗi: nhóm chỉ có một chương thì không có dải, danh sách, thanh vị trí hay nút sang chương', async () => {
        moCay([A2]);
        await moTrang();
        expect(tenMuc()).toBe('Reisen');
        expect(screen.queryByRole('group', { name: 'Các mục, vuốt ngang để đổi' })).toBeNull();
        expect(screen.queryByRole('complementary')).toBeNull();
        expect(screen.queryByRole('button', { name: /^Chương|^Tất cả chương/ })).toBeNull();
        expect(screen.queryByRole('img', { name: /^Chương 1/ })).toBeNull();
    });
});

describe('Chủ đề: phiếu trình độ', () => {
    const THEMEN: NhomGia = {
        slug: 'lw-themen',
        name: 'Wortschatz nach Themen · Từ vựng theo chủ đề',
        parents: [muc('lw-t01-person', [{ slug: 't1' }], 'Person'), muc('lw-t04-wetter', [{ slug: 't4' }], 'Wetter')],
    };

    it('một nhóm thì không có nút đổi trình độ', async () => {
        moCay([A1]);
        await moTrang();
        expect(nutNhom()).toBeNull();
    });

    it('các trình độ là ô, kèm trình độ đang học theo lộ trình, số từ, gói cần có; chọn thì phiếu đóng, trang đổi nhóm', async () => {
        const B1: NhomGia = { slug: 'lw-b1', name: 'B1', parents: [muc('lw-k25-x', [{ slug: 'k25a', locked: true }])] };
        moCay([A1, A2, B1], { nay: { group: 'lw-a1', parent: 'lw-k02-familie' } });
        await moTrang();
        fireEvent.click(nutNhom()!);
        const phieu = screen.getByRole('dialog', { name: 'Trình độ' });
        const o = within(phieu).getAllByRole('button').filter((b) => b.hasAttribute('aria-pressed'));
        expect(o.map((b) => [b.textContent, b.getAttribute('aria-pressed')])).toEqual([
            ['A1Đang học', 'true'],
            ['A210 từ', 'false'],
            ['B1Premium', 'false'],
        ]);
        expect(within(phieu).queryByRole('heading', { name: 'Theo chủ đề' })).toBeNull();
        fireEvent.click(o[1]);
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(tenMuc()).toBe('Reisen');
        expect(where()).toBe('/chu-de?nhom=lw-a2');
        // Về lại trình độ của lộ trình: bỏ tham số, lần sau vào vẫn theo lộ trình
        fireEvent.click(nutNhom()!);
        fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^A1/ }));
        await waitFor(() => expect(where()).toBe('/chu-de'));
        expect(tenMuc()).toBe('Familie');
    });

    it('nhóm gom theo chủ đề nằm dưới, tên trước " · "; ở nhóm đó các chữ gọi là chủ đề, không gọi là chương', async () => {
        moCay([A1, THEMEN], { nay: { group: 'lw-a1', parent: 'lw-k02-familie' } });
        await moTrang();
        fireEvent.click(nutNhom()!);
        const phieu = screen.getByRole('dialog', { name: 'Trình độ' });
        expect(within(phieu).getByRole('heading', { name: 'Theo chủ đề' })).toBeTruthy();
        const nut = within(phieu).getByRole('button', { name: /^Wortschatz nach Themen/ });
        expect(nut.textContent).toBe('Wortschatz nach Themen20 từ');
        expect(within(nut).getByText('Wortschatz nach Themen').getAttribute('title')).toBe('Từ vựng theo chủ đề');
        fireEvent.click(nut);
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(tenMuc()).toBe('Person');
        expect(nutNhom()?.textContent).toBe('Wortschatz nach Themen');
        expect(danhSach('Tất cả chủ đề')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Chủ đề sau' })).toBeTruthy();
        expect(screen.getByRole('img', { name: 'Chủ đề 1 trên 2' })).toBeTruthy();
    });
});

describe('Chủ đề: các chủ đề nhỏ của chương', () => {
    it('chủ đề nên học lúc này có nút học; còn lại là số từ, dấu xong; tên trước " — ", phần sau thành title', async () => {
        moCay([
            {
                slug: 'a',
                name: 'A1',
                parents: [muc('lw-k01-hallo', [{ slug: 'o1', hoc: 12, n: 12 }, { slug: 'o2' }, { slug: 'o3', name: 'Guten Tag! — Greeting', hoc: 3, n: 12 }], 'Hallo! · Hello!')],
            },
        ]);
        await moTrang();
        expect(cacDong()).toEqual([
            ['xong', 'Chủ đề o1, đã học 12/12 từ'],
            ['thuong', 'Chủ đề o2, đã học 0/10 từ'],
            ['tiep', 'Guten Tag!, đã học 3/12 từ'],
        ]);
        const tiep = document.querySelector<HTMLElement>('[data-chu-de="tiep"]')!;
        const [ten, nut] = within(tiep).getAllByRole('link');
        expect(ten.getAttribute('href')).toBe('/chu-de/o3');
        expect(ten.getAttribute('title')).toBe('Greeting');
        expect(within(ten).getByText('Guten Tag!').getAttribute('lang')).toBe('de');
        expect([nut.textContent, nut.getAttribute('aria-label'), nut.getAttribute('href')]).toEqual(['Học từ', 'Học từ: Guten Tag!', '/hoc?chu-de=o3']);
        // Số của cả chương đứng cạnh tên chương
        expect(screen.getByRole('heading', { level: 2 }).parentElement?.textContent).toBe('Hallo!15/34 từđã học 15/34 từ');
        // Cả trang chỉ một nút học
        expect(screen.getAllByRole('link', { name: /^Học/ })).toHaveLength(1);
    });

    it('nút ghi Học từ, không ghi Học tiếp (tên đó của lộ trình); chương học hết thì không có nút học', async () => {
        moCay([{ slug: 'a', name: 'A1', parents: [muc('p1', [{ slug: 'q1', hoc: 10 }]), muc('p2', [{ slug: 'q2' }, { slug: 'q3' }])] }]);
        await moTrang();
        expect(screen.getByRole('link', { name: 'Học từ: Chủ đề q2' }).textContent).toBe('Học từ');
        fireEvent.click(screen.getByRole('button', { name: 'Chương trước' }));
        expect(cacDong()).toEqual([['xong', 'Chủ đề q1, đã học 10/10 từ']]);
        expect(screen.queryByRole('link', { name: /^Học/ })).toBeNull();
    });

    it('lỗi: chủ đề khoá có tên đọc báo gói, bấm tới màn Gói, không bao giờ được chọn làm chủ đề học tiếp', async () => {
        moCay([{ slug: 'a', name: 'A1', parents: [muc('p1', [{ slug: 'r1', locked: true }, { slug: 'r2' }])] }]);
        await moTrang();
        expect(cacDong().map((d) => d[0])).toEqual(['khoa', 'tiep']);
        const khoa = screen.getByRole('link', { name: /^Chủ đề r1/ });
        expect(khoa.textContent).toContain('Thuộc gói Premium');
        expect(khoa.getAttribute('href')).toBe('/goi?vi=topic');
    });

    it('mở một chủ đề rồi quay lại thì về đúng chương vừa xem, kể cả khi địa chỉ chưa kịp ghi', async () => {
        moCay([A1], {
            nay: { group: 'lw-a1', parent: 'lw-k02-familie' },
            doi: {
                'GET /api/v1/chu-de/k3a': () => ({
                    json: {
                        data: {
                            topic: { slug: 'k3a', name: 'Am Arbeitsplatz', name_en: null, icon: null, collection: { code: 'vocab', name: 'Từ vựng' }, card_count: 0 },
                            parent: { slug: 'lw-k03-im-buero', name: 'Im Büro · In the office' },
                            group: { slug: 'lw-a1', name: 'A1' },
                            levels: [],
                            pos: [],
                            progress: { due: 0, new: 0, levels: [0, 0, 0, 0, 0, 0] },
                            cards: [],
                        },
                        meta: { page: 1, per_page: 20, total: 0, pages: 1 },
                    },
                }),
            },
        });
        await moTrang();
        fireEvent.click(screen.getByRole('button', { name: 'Chương sau' }));
        fireEvent.click(screen.getByRole('link', { name: /^Chủ đề k3a/ }));
        await screen.findByRole('heading', { level: 1, name: 'Am Arbeitsplatz' });
        fireEvent.click(screen.getByRole('link', { name: 'Im Büro' }));
        await waitFor(() => expect(tenMuc()).toBe('Im Büro'));
        expect(where()).toBe('/chu-de?nhom=lw-a1&muc=lw-k03-im-buero');
    });
});

describe('Chủ đề: bìa', () => {
    it('chương có ảnh thì là ảnh kèm số chương của lộ trình; chưa có ảnh thì nền sọc với số; mục từ thêm là dấu +', async () => {
        moCay([
            {
                slug: 'a',
                name: 'A2',
                parents: [muc('lw-k12-x', [{ slug: 'a1' }], 'Zwölf'), muc('lw-k13-y', [{ slug: 'a2' }], 'Dreizehn'), muc('lw-x-a2', [{ slug: 'a3' }], 'Extra vocabulary A2')],
            },
        ]);
        await moTrang();
        const o = within(dai()).getAllByRole('button');
        expect(o.map((b) => b.getAttribute('aria-label'))).toEqual(['12. Zwölf', '13. Dreizehn', '+. Extra vocabulary A2']);
        expect(o.map((b) => b.querySelector<HTMLElement>('[data-bia]')?.dataset.bia)).toEqual(['anh', 'soc', 'soc']);
        expect(o[0].querySelector('img')?.getAttribute('srcset')).toContain('/anh/bia/k12-600.jpg');
        expect(o[1].textContent).toBe('13');
        // Ảnh chỉ để trang trí
        expect(o[0].querySelector('img')?.getAttribute('alt')).toBe('');
    });

    it('chỉ bìa đang xem và hai bìa kề bên tải ngay, còn lại tải khi tới gần', async () => {
        moCay([{ slug: 'a', name: 'A1', parents: Array.from({ length: 6 }, (_, i) => muc(`lw-k0${i + 1}-m`, [{ slug: `y${i}` }])) }]);
        await moTrang();
        expect([...dai().querySelectorAll('img')].map((i) => i.getAttribute('loading'))).toEqual(['eager', 'eager', 'lazy', 'lazy', 'lazy', 'lazy']);
    });
});

describe('Chủ đề: công tắc Từ vựng | Giao tiếp, lỗi', () => {
    it('cả Từ vựng và Giao tiếp có thẻ thì có công tắc; Giao tiếp đọc cây của comm và đếm theo câu', async () => {
        const goi = giaNoiDung();
        renderApp('/chu-de');
        const tac = await screen.findByRole('navigation', { name: 'Loại thẻ' });
        expect(within(tac).getAllByRole('link').map((a) => [a.textContent, a.getAttribute('aria-current')])).toEqual([
            ['Từ vựng', 'page'],
            ['Giao tiếp', null],
        ]);
        expect(goi[0].url).toBe('/api/v1/chu-de?bo=vocab');
        fireEvent.click(within(tac).getByRole('link', { name: 'Giao tiếp' }));
        await waitFor(() => expect(goi.some((g) => g.url === '/api/v1/chu-de?bo=comm')).toBe(true));
        await waitFor(() => expect(cacDong()).toEqual([['tiep', 'Ở tiệm bánh, đã học 0/1 câu']]));
        expect(screen.getByRole('heading', { level: 1, name: 'Giao tiếp' })).toBeTruthy();
    });

    it('Giao tiếp không có thẻ thì không có công tắc', async () => {
        moCay([A1], {
            boThe: [
                { code: 'vocab', card_count: 10 },
                { code: 'comm', card_count: 0 },
            ],
        });
        await moTrang();
        expect(screen.queryByRole('navigation', { name: 'Loại thẻ' })).toBeNull();
    });

    it('máy chủ lỗi: báo không tải được, Thử lại tải lại; chưa có chủ đề nào thì nói rõ', async () => {
        let lan = 0;
        giaApi({ 'GET /api/v1/chu-de?bo=vocab': () => (++lan === 1 ? { status: 500, json: null } : { json: { data: cayGia([]) } }) });
        renderApp('/chu-de');
        expect(await screen.findByText('Không tải được nội dung.')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
        expect(await screen.findByText('Chưa có chủ đề nào. Nội dung có sau khi nhập dữ liệu Lernbuch.')).toBeTruthy();
    });

    it('/cap-do chuyển về /chu-de', async () => {
        giaNoiDung();
        renderApp('/cap-do?cap=2');
        await waitFor(() => expect(where()).toBe('/chu-de'));
    });
});

// G3 tuần 9, mục tự kiểm 11: tải cả chương về máy (đợt 27g: nút hình ở hàng nút dưới danh sách chủ đề)
describe('Tải cả chương về máy', () => {
    const goi = (slug: string) => ({
        json: { data: { topic: { slug, name: slug, collection: 'vocab' }, timezone: 'Asia/Ho_Chi_Minh', new_per_session: 10, saved_at: 1795744800, cards: [] } },
    });
    function mayChu(slugs: string[], doi: Record<string, Tuyen> = {}) {
        return moCay([{ slug: 'g', name: 'Nhóm', parents: [muc('p', slugs.map((slug) => ({ slug, n: 1 })))] }], {
            doi: { ...Object.fromEntries(slugs.map((s) => [`GET /api/v1/hoc/tai/${s}`, () => goi(s)])), ...doi },
        });
    }
    const daTai = (lan: { url: string }[]) => lan.filter((g) => g.url.startsWith('/api/v1/hoc/tai/')).map((g) => g.url.slice('/api/v1/hoc/tai/'.length));

    it('nút đứng sau danh sách chủ đề; tải lần lượt, xong thì báo số chủ đề đã có trên máy và nút thành Tải lại bản mới', async () => {
        const lan = mayChu(['m1-a', 'm1-b', 'm1-c']);
        renderApp('/chu-de');
        const tai = await screen.findByRole('button', { name: 'Tải về máy' });
        expect(tai.textContent).toBe('');
        expect(tai.compareDocumentPosition(screen.getByRole('link', { name: /^Chủ đề m1-c/ })) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
        fireEvent.click(tai);
        expect(await screen.findByText('Đã có 3/3 chủ đề trên máy.')).toBeTruthy();
        expect(daTai(lan)).toEqual(['m1-a', 'm1-b', 'm1-c']);
        expect(screen.getByRole('button', { name: 'Tải lại bản mới' })).toBeTruthy();
    });

    it('lỗi giữa chừng: giữ cái đã xong, báo lỗi; bấm lại chỉ tải cái còn thiếu', async () => {
        let hong = true;
        const lan = mayChu(['m2-a', 'm2-b', 'm2-c'], { 'GET /api/v1/hoc/tai/m2-b': () => (hong ? { status: 500, json: {} } : goi('m2-b')) });
        renderApp('/chu-de');
        fireEvent.click(await screen.findByRole('button', { name: 'Tải về máy' }));
        expect(await screen.findByText('Không tải được. Kiểm tra mạng rồi thử lại.')).toBeTruthy();
        expect(screen.getByText(/Đã có 1\/3 chủ đề trên máy\./)).toBeTruthy();
        expect(daTai(lan)).toEqual(['m2-a', 'm2-b']);

        hong = false;
        lan.length = 0;
        fireEvent.click(screen.getByRole('button', { name: 'Tải về máy' }));
        expect(await screen.findByText('Đã có 3/3 chủ đề trên máy.')).toBeTruthy();
        expect(daTai(lan)).toEqual(['m2-b', 'm2-c']);
    });

    it('Dừng: dừng sau chủ đề đang tải, giữ cái đã xong', async () => {
        const lan = mayChu(['m3-a', 'm3-b', 'm3-c', 'm3-d']);
        renderApp('/chu-de');
        fireEvent.click(await screen.findByRole('button', { name: 'Tải về máy' }));
        expect(await screen.findByText(/Đang tải chủ đề \d\/4…/)).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Dừng' }));
        const xong = await screen.findByText(/Đã có \d\/4 chủ đề trên máy\./);
        const co = Number(/(\d)\/4/.exec(xong.textContent ?? '')?.[1]);
        expect(co).toBeGreaterThanOrEqual(1);
        expect(co).toBeLessThan(4);
        expect(daTai(lan)).toHaveLength(co);
        expect(screen.getByRole('button', { name: 'Tải về máy' })).toBeTruthy();
    });
});
