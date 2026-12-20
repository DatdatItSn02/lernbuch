import 'fake-indexeddb/auto';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { giaApi, type Tuyen } from '../../test/fakeApi';
import { giaCaches } from '../../test/fakeCaches';
import { giaNoiDung } from '../../test/noiDungGia';
import { renderApp } from '../../test/render';

const where = () => screen.getByTestId('duong-dan').textContent;

// Giao diện L, đợt 10 (docs/viec-giao-dien-l-dot-10.md mục 2): một nhóm mỗi lần, ô Học tiếp, mục gập mở, vòng tiến độ.
type CdGia = { slug: string; name?: string; n?: number; hoc?: number; locked?: true };
type MucGia = { slug: string; name: string; topics: CdGia[] };
type NhomGia = { slug: string; name: string; parents: MucGia[] };

function cayGia(groups: NhomGia[], bo = 'vocab') {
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
    return { collection: { code: bo, name: 'Từ vựng' }, topic_count: 0, card_count: 0, levels: [], pos: [], groups: ra };
}

function moCay(groups: NhomGia[], boThe: { code: string; card_count: number }[] = [{ code: 'vocab', card_count: 30 }], doi: Record<string, Tuyen> = {}) {
    giaCaches();
    return giaApi({
        'GET /api/v1/chu-de?bo=vocab': () => ({ json: { data: cayGia(groups) } }),
        'GET /api/v1/bo-the': () => ({ json: { data: boThe.map((b) => ({ ...b, name: b.code })) } }),
        ...doi,
    });
}

const muc = (slug: string, topics: CdGia[], name = `Mục ${slug}`): MucGia => ({ slug, name, topics });
const nhomChip = () => screen.queryByRole('group', { name: 'Nhóm' });
const oHocTiep = () => screen.queryByTestId('o-hoc-tiep');
/** Ô ảnh của một chủ đề vừa (tên cho trình đọc: "{tên}, đã học x/n từ"). */
const oMuc = (ten: string) => screen.getByRole('link', { name: new RegExp(`^${ten}, đã học`) });
const queryOMuc = (ten: string) => screen.queryByRole('link', { name: new RegExp(`^${ten}, đã học`) });

describe('Chủ đề L: một nhóm mỗi lần', () => {
    it('một nhóm thì không có hàng tab nhóm; tiêu đề chỉ cho trình đọc màn hình; mỗi chủ đề vừa một ô', async () => {
        moCay([{ slug: 'a1', name: 'A1', parents: [muc('p', [{ slug: 'x' }])] }]);
        renderApp('/chu-de');
        expect((await screen.findByRole('link', { name: /^Mục p, đã học/ })).getAttribute('href')).toBe('/chu-de?nhom=a1&muc=p');
        expect(nhomChip()).toBeNull();
        expect(screen.getByRole('heading', { level: 1, name: 'Chủ đề' }).className).toContain('sr-only');
        expect(screen.queryByRole('navigation', { name: 'Xem nội dung theo' })).toBeNull();
        expect(screen.queryByText(/chủ đề ·/)).toBeNull();
        expect(document.title).toBe('Chủ đề · Lernbuch');
    });

    it('nhiều nhóm: tab gạch chân, chỉ hiện nhóm đang chọn; bấm tab khác thì đổi ?nhom (thay đường dẫn)', async () => {
        moCay([
            { slug: 'a1', name: 'A1', parents: [muc('p1', [{ slug: 'x1' }])] },
            { slug: 'a2', name: 'A2', parents: [muc('p2', [{ slug: 'x2' }])] },
        ]);
        renderApp('/chu-de');
        const chip = await screen.findByRole('group', { name: 'Nhóm' });
        expect(within(chip).getAllByRole('button').map((b) => [b.textContent, b.getAttribute('aria-pressed')])).toEqual([
            ['A1', 'true'],
            ['A2', 'false'],
        ]);
        expect(within(chip).getByRole('button', { name: 'A1' }).className).toContain('border-tim');
        expect(within(chip).getByRole('button', { name: 'A1' }).className).not.toContain('rounded');
        expect(oMuc('Mục p1')).toBeTruthy();
        expect(queryOMuc('Mục p2')).toBeNull();
        fireEvent.click(within(chip).getByRole('button', { name: 'A2' }));
        expect(oMuc('Mục p2')).toBeTruthy();
        expect(queryOMuc('Mục p1')).toBeNull();
        expect(where()).toBe('/chu-de?nhom=a2');
    });

    it('đợt 12: tab chỉ ghi phần trước " · ", tên đủ ở title; tab đang chọn cuộn vào tầm nhìn; hàng tab ẩn thanh cuộn; 6 ô đầu tải ưu tiên', async () => {
        const cuon = vi.fn();
        Element.prototype.scrollIntoView = cuon;
        moCay([
            { slug: 'a1', name: 'A1', parents: [muc('p1', [{ slug: 'x1' }])] },
            { slug: 'wn', name: 'Wortschatz nach Themen · Từ vựng theo chủ đề', parents: Array.from({ length: 8 }, (_, i) => muc(`lw-k0${(i % 9) + 1}-m${i}`, [{ slug: `y${i}` }])) },
        ]);
        renderApp('/chu-de?nhom=wn');
        const chip = await screen.findByRole('group', { name: 'Nhóm' });
        const tab = within(chip).getByRole('button', { name: 'Wortschatz nach Themen' });
        expect(tab.getAttribute('title')).toBe('Wortschatz nach Themen · Từ vựng theo chủ đề');
        expect(within(chip).getByRole('button', { name: 'A1' }).getAttribute('title')).toBeNull();
        expect(chip.className).toContain('[scrollbar-width:none]');
        expect(cuon).toHaveBeenCalledWith({ inline: 'nearest', block: 'nearest' });
        expect(cuon.mock.contexts[0]).toBe(tab);
        const anh = [...document.querySelectorAll('[data-o-anh="anh"] img')];
        expect(anh.map((i) => i.getAttribute('loading'))).toEqual([...Array(6).fill('eager'), 'lazy', 'lazy']);
        expect(anh[0].getAttribute('fetchpriority')).toBe('high');
        // @ts-expect-error dọn lại hàm giả
        delete Element.prototype.scrollIntoView;
    });

    it('nhóm mặc định: nhóm đầu có chủ đề đang học dở', async () => {
        moCay([
            { slug: 'a1', name: 'A1', parents: [muc('p1', [{ slug: 'h1', hoc: 10 }])] },
            { slug: 'a2', name: 'A2', parents: [muc('p2', [{ slug: 'h2', hoc: 0 }])] },
            { slug: 'b1', name: 'B1', parents: [muc('p3', [{ slug: 'h3', hoc: 4 }])] },
        ]);
        renderApp('/chu-de');
        const chip = await screen.findByRole('group', { name: 'Nhóm' });
        expect(within(chip).getByRole('button', { name: 'B1' }).getAttribute('aria-pressed')).toBe('true');
    });

    it('nhóm mặc định: không có chủ đề học dở thì nhóm đầu còn chủ đề chưa học xong', async () => {
        moCay([
            { slug: 'a1', name: 'A1', parents: [muc('p1', [{ slug: 'k1', hoc: 10 }])] },
            { slug: 'a2', name: 'A2', parents: [muc('p2', [{ slug: 'k2', hoc: 0 }])] },
        ]);
        renderApp('/chu-de');
        const chip = await screen.findByRole('group', { name: 'Nhóm' });
        expect(within(chip).getByRole('button', { name: 'A2' }).getAttribute('aria-pressed')).toBe('true');
    });

    it('nhóm mặc định: học hết cả thì nhóm đầu; nhom lạ trên đường dẫn cũng theo luật mặc định', async () => {
        moCay([
            { slug: 'a1', name: 'A1', parents: [muc('p1', [{ slug: 'm1', hoc: 10 }])] },
            { slug: 'a2', name: 'A2', parents: [muc('p2', [{ slug: 'm2', hoc: 10 }])] },
        ]);
        renderApp('/chu-de?nhom=khong-co');
        const chip = await screen.findByRole('group', { name: 'Nhóm' });
        expect(within(chip).getByRole('button', { name: 'A1' }).getAttribute('aria-pressed')).toBe('true');
        expect(oHocTiep()).toBeNull();
    });

    it('?nhom trên đường dẫn được giữ', async () => {
        moCay([
            { slug: 'a1', name: 'A1', parents: [muc('p1', [{ slug: 'n1', hoc: 3 }])] },
            { slug: 'a2', name: 'A2', parents: [muc('p2', [{ slug: 'n2' }])] },
        ]);
        renderApp('/chu-de?nhom=a2');
        expect(await screen.findByRole('link', { name: /^Mục p2, đã học/ })).toBeTruthy();
        expect(within(screen.getByRole('group', { name: 'Nhóm' })).getByRole('button', { name: 'A2' }).getAttribute('aria-pressed')).toBe('true');
    });
});

describe('Chủ đề L: ô Học tiếp', () => {
    it('chủ đề đầu đang học dở; tên tiếng Đức, tên cho trình đọc, link tới phiên học; ảnh bìa của chương', async () => {
        moCay([
            {
                slug: 'a1',
                name: 'A1',
                parents: [
                    muc('lw-k02-familie', [{ slug: 'o1', hoc: 10, n: 10 }, { slug: 'o2' }]),
                    muc('lw-k01-hallo', [{ slug: 'o3', name: 'Guten Tag! — Greeting', hoc: 3, n: 12 }]),
                ],
            },
        ]);
        renderApp('/chu-de');
        const o = await screen.findByTestId('o-hoc-tiep');
        expect(o.getAttribute('aria-label')).toBeNull();
        expect(o.textContent).toBe('Học tiếpGuten Tag!, đã học 3/12 từ');
        expect(o.getAttribute('href')).toBe('/hoc?chu-de=o3');
        expect(within(o).getByText('Guten Tag!').getAttribute('lang')).toBe('de');
        // Đợt 11: nền hộp tối ở cả hai bản (bản tối tim và nhan cùng một màu nên thanh chìm vào nền)
        expect(o.className).toContain('bg-box');
        expect(o.className).not.toContain('bg-tim');
        expect(o.querySelector('img')?.getAttribute('src')).toBe('/anh/bia/k01-600.jpg');
    });

    it('không có chủ đề học dở thì chủ đề đầu chưa học từ nào; chương không có bìa thì không có ảnh', async () => {
        moCay([{ slug: 'a1', name: 'A1', parents: [muc('p1', [{ slug: 'q1', hoc: 10 }, { slug: 'q2' }, { slug: 'q3' }])] }]);
        renderApp('/chu-de');
        const o = await screen.findByTestId('o-hoc-tiep');
        expect(o.textContent).toBe('Học tiếpChủ đề q2, đã học 0/10 từ');
        expect(o.querySelector('img')).toBeNull();
    });

    it('chủ đề khoá thì ô Học tiếp tới trang chủ đề; ở màn mục, dòng có dấu khoá thay thanh', async () => {
        moCay([{ slug: 'a1', name: 'A1', parents: [muc('p1', [{ slug: 'r1', locked: true }])] }]);
        const { unmount } = renderApp('/chu-de');
        expect((await screen.findByTestId('o-hoc-tiep')).getAttribute('href')).toBe('/chu-de/r1');
        unmount();
        renderApp('/chu-de?muc=p1');
        const dong = await screen.findByRole('link', { name: /^Chủ đề r1/ });
        expect(within(dong).getByText('Thuộc gói Premium', { exact: false })).toBeTruthy();
        expect(within(dong).queryByRole('img')).toBeNull();
    });
});

describe('Chủ đề L: lưới ô ảnh và màn một mục', () => {
    it('lưới theo thứ tự; ô có bìa có ảnh, ô không bìa là ô chữ; tiến độ và dấu xong; tên trước " · ", phần sau thành title', async () => {
        moCay([
            {
                slug: 'a1',
                name: 'A1',
                parents: [
                    muc('lw-k01-hallo', [{ slug: 'w1', hoc: 4, n: 10 }], 'Hallo! · Hello!'),
                    muc('lw-k02-familie', [{ slug: 'w2', hoc: 10, n: 10 }], 'Ich und meine Familie · Me and my family'),
                    muc('lw-x-a1', [{ slug: 'w3' }], 'Extra vocabulary A1'),
                ],
            },
        ]);
        renderApp('/chu-de');
        const hallo = await screen.findByRole('link', { name: 'Hallo!, đã học 4/10 từ' });
        const o = hallo.closest('ul')!.querySelectorAll('li > a');
        expect([...o].map((a) => a.getAttribute('aria-label'))).toEqual(['Hallo!, đã học 4/10 từ', 'Ich und meine Familie, đã học 10/10 từ', 'Extra vocabulary A1, đã học 0/10 từ']);
        expect(hallo.textContent).toBe('Hallo!');
        expect(hallo.getAttribute('title')).toBe('Hello!');
        expect(within(hallo).getByText('Hallo!').getAttribute('lang')).toBe('de');
        expect(hallo.querySelector('img')?.getAttribute('srcset')).toContain('/anh/bia/k01-600.jpg');
        expect((hallo.querySelector('[data-tien-do]') as HTMLElement).style.width).toBe('40%');
        const xong = oMuc('Ich und meine Familie');
        expect(xong.querySelector('[data-xong]')).toBeTruthy();
        const extra = oMuc('Extra vocabulary A1');
        expect(extra.querySelector('img')).toBeNull();
        expect(extra.dataset.oAnh).toBe('chu');
        // Không còn vòng tròn nào
        expect(document.querySelector('[data-vong]')).toBeNull();
    });

    it('bấm ô thì ?muc= mở màn mục: banner có h1 và nút về nhóm, danh sách chủ đề nhỏ, không còn lưới; nút về bỏ muc', async () => {
        moCay([
            { slug: 'a1', name: 'A1', parents: [muc('lw-k01-hallo', [{ slug: 's1', name: 'Guten Tag! — Greeting and introducing yourself', hoc: 2 }, { slug: 's2' }], 'Hallo! · Hello!'), muc('p2', [{ slug: 's3' }])] },
            { slug: 'a2', name: 'A2', parents: [muc('p9', [{ slug: 's9' }])] },
        ]);
        renderApp('/chu-de');
        fireEvent.click(await screen.findByRole('link', { name: /^Hallo!, đã học/ }));
        expect(where()).toBe('/chu-de?nhom=a1&muc=lw-k01-hallo');
        expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual(['Hallo!']);
        expect(screen.getByRole('heading', { level: 1 }).getAttribute('title')).toBe('Hello!');
        expect(nhomChip()).toBeNull();
        expect(oHocTiep()).toBeNull();
        expect(queryOMuc('Mục p2')).toBeNull();
        const dong = screen.getByRole('link', { name: /^Guten Tag!/ });
        expect(dong.getAttribute('href')).toBe('/chu-de/s1');
        expect(dong.textContent).toBe('Guten Tag!');
        expect(dong.getAttribute('title')).toBe('Greeting and introducing yourself');
        expect(within(dong).getByText('Guten Tag!').className).toContain('font-bold');
        expect(screen.getByRole('link', { name: /^Chủ đề s2/ })).toBeTruthy();
        const ve = screen.getByRole('link', { name: 'Về A1' });
        expect(ve.getAttribute('href')).toBe('/chu-de?nhom=a1');
        fireEvent.click(ve);
        expect(where()).toBe('/chu-de?nhom=a1');
        expect(oMuc('Mục p2')).toBeTruthy();
    });

    it('muc lạ thì bỏ qua (hiện lưới)', async () => {
        moCay([{ slug: 'a1', name: 'A1', parents: [muc('p1', [{ slug: 'z1' }])] }]);
        renderApp('/chu-de?muc=khong-co');
        expect(await screen.findByRole('link', { name: /^Mục p1, đã học/ })).toBeTruthy();
        expect(screen.getByRole('heading', { level: 1, name: 'Chủ đề' })).toBeTruthy();
    });

    it('thanh tiến độ nhỏ ở màn mục: rỗng, đang học, học hết (dấu tích), kèm tên cho trình đọc', async () => {
        moCay([{ slug: 'a1', name: 'A1', parents: [muc('p1', [{ slug: 'w1', hoc: 0, n: 8 }, { slug: 'w2', hoc: 3, n: 8 }, { slug: 'w3', hoc: 8, n: 8 }])] }]);
        renderApp('/chu-de?muc=p1');
        const thanh = (slug: string) => within(screen.getByRole('link', { name: new RegExp(`^Chủ đề ${slug}`) })).getByRole('img');
        await screen.findByRole('link', { name: /^Chủ đề w1/ });
        expect([thanh('w1'), thanh('w2'), thanh('w3')].map((v) => [v.getAttribute('aria-label'), v.dataset.thanhNho])).toEqual([
            ['0/8 từ', 'rong'],
            ['3/8 từ', 'dang'],
            ['đã học hết', 'het'],
        ]);
        expect(within(screen.getByRole('link', { name: /^Chủ đề w1/ })).getByText('Chủ đề w1').className).not.toContain('font-bold');
    });
});

describe('Chủ đề L: công tắc Từ vựng | Giao tiếp, lỗi', () => {
    it('cả Từ vựng và Giao tiếp có thẻ thì có công tắc; Giao tiếp đọc cây của comm', async () => {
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
        expect(await screen.findByRole('link', { name: /^Bánh và tiệm bánh, đã học 0\/1 từ/ })).toBeTruthy();
        expect(screen.getByRole('heading', { level: 1, name: 'Giao tiếp' })).toBeTruthy();
    });

    it('Giao tiếp không có thẻ thì không có công tắc', async () => {
        moCay([{ slug: 'a1', name: 'A1', parents: [muc('p', [{ slug: 'y1' }])] }], [
            { code: 'vocab', card_count: 10 },
            { code: 'comm', card_count: 0 },
        ]);
        renderApp('/chu-de');
        await screen.findByRole('link', { name: /^Mục p, đã học/ });
        expect(screen.queryByRole('navigation', { name: 'Loại thẻ' })).toBeNull();
    });

    it('máy chủ lỗi: báo không tải được, Thử lại tải lại', async () => {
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

// G3 tuần 9, mục tự kiểm 11: tải cả mục về máy (đợt 11: nút nhỏ "Tải về máy" ở cuối màn của mục, ?muc=).
describe('Tải cả mục về máy', () => {
    const goi = (slug: string) => ({
        json: { data: { topic: { slug, name: slug, collection: 'vocab' }, timezone: 'Asia/Ho_Chi_Minh', new_per_session: 10, saved_at: 1795744800, cards: [] } },
    });
    function mayChu(slugs: string[], doi: Record<string, Tuyen> = {}) {
        return moCay([{ slug: 'g', name: 'Nhóm', parents: [muc('p', slugs.map((slug) => ({ slug, n: 1 })))] }], undefined, {
            ...Object.fromEntries(slugs.map((s) => [`GET /api/v1/hoc/tai/${s}`, () => goi(s)])),
            ...doi,
        });
    }
    const daTai = (lan: { url: string }[]) => lan.filter((g) => g.url.startsWith('/api/v1/hoc/tai/')).map((g) => g.url.slice('/api/v1/hoc/tai/'.length));

    it('nút đứng sau danh sách chủ đề của mục; tải lần lượt, xong thì báo số chủ đề đã có trên máy', async () => {
        const lan = mayChu(['m1-a', 'm1-b', 'm1-c']);
        renderApp('/chu-de?muc=p');
        const tai = await screen.findByRole('button', { name: 'Tải về máy' });
        expect(tai.compareDocumentPosition(screen.getByRole('link', { name: /^Chủ đề m1-c/ })) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
        fireEvent.click(tai);
        expect(await screen.findByText('Đã có 3/3 chủ đề trên máy.')).toBeTruthy();
        expect(daTai(lan)).toEqual(['m1-a', 'm1-b', 'm1-c']);
        expect(screen.getByRole('button', { name: 'Tải lại bản mới' })).toBeTruthy();
    });

    it('lỗi giữa chừng: giữ cái đã xong, báo lỗi; bấm lại chỉ tải cái còn thiếu', async () => {
        let hong = true;
        const lan = mayChu(['m2-a', 'm2-b', 'm2-c'], { 'GET /api/v1/hoc/tai/m2-b': () => (hong ? { status: 500, json: {} } : goi('m2-b')) });
        renderApp('/chu-de?muc=p');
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
        renderApp('/chu-de?muc=p');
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
