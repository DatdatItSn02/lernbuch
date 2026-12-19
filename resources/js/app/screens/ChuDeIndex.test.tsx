import 'fake-indexeddb/auto';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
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
const nutMuc = () => screen.getAllByRole('heading', { level: 2 }).map((h) => within(h).getByRole('button'));

describe('Chủ đề L: một nhóm mỗi lần', () => {
    it('một nhóm thì không có dãy ô nhóm; tiêu đề chỉ cho trình đọc màn hình; không còn ba tab và dòng đếm', async () => {
        moCay([{ slug: 'a1', name: 'A1', parents: [muc('p', [{ slug: 'x' }])] }]);
        renderApp('/chu-de');
        await screen.findByRole('link', { name: /^Chủ đề x/ });
        expect(nhomChip()).toBeNull();
        expect(screen.getByRole('heading', { level: 1, name: 'Chủ đề' }).className).toContain('sr-only');
        expect(screen.queryByRole('navigation', { name: 'Xem nội dung theo' })).toBeNull();
        expect(screen.queryByText(/chủ đề ·/)).toBeNull();
        expect(document.title).toBe('Chủ đề · Lernbuch');
    });

    it('nhiều nhóm: chỉ hiện nhóm đang chọn; bấm ô khác thì đổi ?nhom (thay đường dẫn) và danh sách', async () => {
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
        expect(screen.getByRole('link', { name: /^Chủ đề x1/ })).toBeTruthy();
        expect(screen.queryByRole('link', { name: /^Chủ đề x2/ })).toBeNull();
        fireEvent.click(within(chip).getByRole('button', { name: 'A2' }));
        expect(await screen.findByRole('link', { name: /^Chủ đề x2/ })).toBeTruthy();
        expect(screen.queryByRole('link', { name: /^Chủ đề x1/ })).toBeNull();
        expect(where()).toBe('/chu-de?nhom=a2');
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
        expect(await screen.findByRole('link', { name: /^Chủ đề n2/ })).toBeTruthy();
        expect(within(screen.getByRole('group', { name: 'Nhóm' })).getByRole('button', { name: 'A2' }).getAttribute('aria-pressed')).toBe('true');
    });
});

describe('Chủ đề L: ô Học tiếp', () => {
    it('chủ đề đầu đang học dở; tên tiếng Đức, tên cho trình đọc, link tới phiên học', async () => {
        moCay([
            {
                slug: 'a1',
                name: 'A1',
                parents: [
                    muc('p1', [{ slug: 'o1', hoc: 10, n: 10 }, { slug: 'o2' }]),
                    muc('p2', [{ slug: 'o3', name: 'Guten Tag! — Greeting', hoc: 3, n: 12 }]),
                ],
            },
        ]);
        renderApp('/chu-de');
        const o = await screen.findByTestId('o-hoc-tiep');
        expect(o.getAttribute('aria-label')).toBe('Học tiếp: Guten Tag!, đã học 3/12 từ');
        expect(o.getAttribute('href')).toBe('/hoc?chu-de=o3');
        expect(within(o).getByText('Guten Tag!').getAttribute('lang')).toBe('de');
        // Đợt 11: nền hộp tối ở cả hai bản (bản tối tim và nhan cùng một màu nên thanh chìm vào nền)
        expect(o.className).toContain('bg-box');
        expect(o.className).not.toContain('bg-tim');
    });

    it('không có chủ đề học dở thì chủ đề đầu chưa học từ nào', async () => {
        moCay([{ slug: 'a1', name: 'A1', parents: [muc('p1', [{ slug: 'q1', hoc: 10 }, { slug: 'q2' }, { slug: 'q3' }])] }]);
        renderApp('/chu-de');
        expect((await screen.findByTestId('o-hoc-tiep')).getAttribute('aria-label')).toBe('Học tiếp: Chủ đề q2, đã học 0/10 từ');
    });

    it('chủ đề khoá thì ô Học tiếp tới trang chủ đề, dòng có dấu khoá thay vòng', async () => {
        moCay([{ slug: 'a1', name: 'A1', parents: [muc('p1', [{ slug: 'r1', locked: true }])] }]);
        renderApp('/chu-de');
        expect((await screen.findByTestId('o-hoc-tiep')).getAttribute('href')).toBe('/chu-de/r1');
        const dong = screen.getByRole('link', { name: /^Chủ đề r1/ });
        expect(within(dong).getByText('Thuộc gói Premium', { exact: false })).toBeTruthy();
        expect(within(dong).queryByRole('img')).toBeNull();
    });
});

describe('Chủ đề L: mục gập mở và vòng tiến độ', () => {
    it('mặc định mở mục chứa chủ đề Học tiếp; bấm mục khác thì mở thêm, mục cũ vẫn mở; bấm lại thì đóng', async () => {
        moCay([{ slug: 'a1', name: 'A1', parents: [muc('p1', [{ slug: 's1', hoc: 10 }]), muc('p2', [{ slug: 's2', hoc: 2 }]), muc('p3', [{ slug: 's3' }])] }]);
        renderApp('/chu-de');
        await screen.findByRole('link', { name: /^Chủ đề s2/ });
        const [m1, m2, m3] = nutMuc();
        expect([m1, m2, m3].map((b) => b.getAttribute('aria-expanded'))).toEqual(['false', 'true', 'false']);
        expect(screen.queryByRole('link', { name: /^Chủ đề s1/ })).toBeNull();
        fireEvent.click(m1);
        expect(screen.getByRole('link', { name: /^Chủ đề s1/ })).toBeTruthy();
        expect(screen.getByRole('link', { name: /^Chủ đề s2/ })).toBeTruthy();
        fireEvent.click(m2);
        expect(m2.getAttribute('aria-expanded')).toBe('false');
        expect(screen.queryByRole('link', { name: /^Chủ đề s2/ })).toBeNull();
    });

    it('không có ô Học tiếp thì mở mục đầu', async () => {
        moCay([{ slug: 'a1', name: 'A1', parents: [muc('p1', [{ slug: 'u1', hoc: 10 }]), muc('p2', [{ slug: 'u2', hoc: 10 }])] }]);
        renderApp('/chu-de');
        expect(await screen.findByRole('link', { name: /^Chủ đề u1/ })).toBeTruthy();
        expect(screen.queryByRole('link', { name: /^Chủ đề u2/ })).toBeNull();
    });

    it('tên: mục chỉ hiện phần trước " · ", chủ đề chỉ hiện phần trước " — " (phần sau thành title); số thứ tự mục', async () => {
        moCay([{ slug: 'a1', name: 'A1', parents: [muc('p1', [{ slug: 'v1', name: 'Guten Tag! — Greeting and introducing yourself' }], 'Hallo! · Hello!')] }]);
        renderApp('/chu-de');
        const dong = await screen.findByRole('link', { name: /^Guten Tag!/ });
        expect(dong.textContent).not.toContain('Greeting');
        expect(dong.getAttribute('title')).toBe('Greeting and introducing yourself');
        expect(within(dong).getByText('Guten Tag!').getAttribute('lang')).toBe('de');
        const nut = screen.getByRole('button', { name: /Hallo!/ });
        expect(nut.textContent).toBe('1Hallo!');
        expect(nut.getAttribute('title')).toBe('Hello!');
    });

    it('vòng tiến độ: rỗng, đang học, học hết; mục cộng dồn số từ', async () => {
        moCay([{ slug: 'a1', name: 'A1', parents: [muc('p1', [{ slug: 'w1', hoc: 0, n: 8 }, { slug: 'w2', hoc: 3, n: 8 }, { slug: 'w3', hoc: 8, n: 8 }])] }]);
        renderApp('/chu-de');
        const vong = (slug: string) => within(screen.getByRole('link', { name: new RegExp(`^Chủ đề ${slug}`) })).getByRole('img');
        expect((await screen.findByRole('link', { name: /^Chủ đề w1/ })).getAttribute('href')).toBe('/chu-de/w1');
        expect([vong('w1'), vong('w2'), vong('w3')].map((v) => [v.getAttribute('aria-label'), v.dataset.vong])).toEqual([
            ['0/8 từ', 'rong'],
            ['3/8 từ', 'dang'],
            ['đã học hết', 'het'],
        ]);
        expect(within(screen.getByRole('button', { name: /Mục p1/ })).getByRole('img').getAttribute('aria-label')).toBe('11/24 từ');
        // chủ đề đang học dở in đậm
        expect(within(screen.getByRole('link', { name: /^Chủ đề w2/ })).getByText('Chủ đề w2').className).toContain('font-bold');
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
        expect(await screen.findByRole('link', { name: /^Ở tiệm bánh/ })).toBeTruthy();
        expect(screen.getByRole('heading', { level: 1, name: 'Giao tiếp' })).toBeTruthy();
        expect(screen.queryByRole('link', { name: /Bánh mì/ })).toBeNull();
        await waitFor(() => expect(goi.some((g) => g.url === '/api/v1/chu-de?bo=comm')).toBe(true));
    });

    it('Giao tiếp không có thẻ thì không có công tắc', async () => {
        moCay([{ slug: 'a1', name: 'A1', parents: [muc('p', [{ slug: 'y1' }])] }], [
            { code: 'vocab', card_count: 10 },
            { code: 'comm', card_count: 0 },
        ]);
        renderApp('/chu-de');
        await screen.findByRole('link', { name: /^Chủ đề y1/ });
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

// G3 tuần 9, mục tự kiểm 11: tải cả mục về máy (đợt 10: nút nhỏ "Tải về máy" ở cuối mục đang mở).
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
        renderApp('/chu-de');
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
