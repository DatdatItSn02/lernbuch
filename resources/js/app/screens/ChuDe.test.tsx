import 'fake-indexeddb/auto';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { TrangChuDe } from '../lib/noiDung';
import { giaApi, type Tuyen } from '../../test/fakeApi';
import { fakeSpeech } from '../../test/fakeSpeech';
import { giaNoiDung, trangChuDe, tuyenChuDe } from '../../test/noiDungGia';
import { renderApp } from '../../test/render';

// Giao diện L, đợt 27g (docs/viec-giao-dien-l-dot-27.md mục 7.2): tên, thanh ba màu, nút học, rồi các ô từ với một thanh công cụ dính.
const ds = () => screen.queryByRole('list', { name: 'Các từ của chủ đề' });
/** Các ô từ đang bày. */
const o = () => [...document.querySelectorAll<HTMLElement>('[data-o-tu]')];
/** Tên các từ (ô đang che tiếng Đức thì không có link). */
const words = () => o().map((li) => within(li).queryByRole('link')?.textContent);
const where = () => screen.getByTestId('duong-dan').textContent;
const thanh = () => document.querySelector<HTMLElement>('[data-thanh-cong-cu]')!;

const moLoc = () => fireEvent.click(screen.getByRole('button', { name: 'Tìm và lọc' }));
const batChe = () => fireEvent.click(screen.getByRole('button', { name: 'Che nghĩa để tự kiểm tra' }));

async function mo(duong: string, doi: Record<string, Tuyen> = {}) {
    const goi = giaNoiDung({ ...tuyenChuDe('banh-mi-tu-vung'), ...tuyenChuDe('so-dem-tu-vung'), ...tuyenChuDe('o-tiem-banh-giao-tiep'), ...doi });
    renderApp(duong);
    await screen.findByRole('heading', { level: 1 });
    return goi;
}

/** Trang banh-mi-tu-vung với mức thuộc của từng thẻ và số đến hạn. */
const coTienDo =
    (box: Record<number, number>, due = 0): Record<string, Tuyen> => ({
        'GET /api/v1/chu-de/banh-mi-tu-vung': (_b, u) => {
            const kq = trangChuDe('banh-mi-tu-vung', u) as TrangChuDe;
            const cards = kq.data.cards.map((c) => ({ ...c, box: box[c.id] ?? 0 }));
            const levels = [0, 1, 2, 3, 4, 5].map((m) => cards.filter((c) => c.box === m).length);
            return { json: { data: { ...kq.data, cards, progress: { due, new: levels[0], levels } }, meta: kq.meta } };
        },
    });

describe('Trang một chủ đề: đầu trang', () => {
    it('link về đúng chương ở trang Chủ đề, tên hai thứ tiếng, thanh ba màu, nút nói đúng việc sẽ làm, phiếu chọn chế độ học', async () => {
        await mo('/chu-de/banh-mi-tu-vung');
        expect(screen.getByRole('heading', { level: 1, name: 'Bánh mì · bánh ngọt' })).toBeTruthy();
        expect(screen.getByText('Bread · cake').getAttribute('lang')).toBe('en');
        const ve = within(screen.getByRole('navigation', { name: 'Vị trí' })).getByRole('link');
        expect(ve.getAttribute('aria-label')).toBe('Bánh và tiệm bánh');
        expect(ve.getAttribute('href')).toBe('/chu-de?nhom=an-uong&muc=banh-va-tiem-banh');
        expect(screen.getByRole('img', { name: '5 mục: 0 đã thuộc, 0 đang học, 5 chưa học, 0 đến hạn ôn' })).toBeTruthy();
        expect(screen.getByRole('heading', { level: 2, name: '5 từ' })).toBeTruthy();
        const hoc = screen.getByRole('link', { name: 'Học 5 từ mới' });
        expect(hoc.getAttribute('href')).toBe('/hoc?chu-de=banh-mi-tu-vung');

        const doi = screen.getByRole('button', { name: 'Đổi chế độ, hiện là Flashcard' });
        expect(screen.queryByRole('dialog')).toBeNull();
        fireEvent.click(doi);
        const phieu = screen.getByRole('dialog', { name: 'Chế độ học' });
        const cheDo = within(within(phieu).getByRole('navigation', { name: 'Chế độ học' })).getAllByRole('link');
        expect(cheDo).toHaveLength(7);
        expect(cheDo[1].getAttribute('href')).toBe('/hoc?chu-de=banh-mi-tu-vung&che-do=quiz');
        fireEvent.click(within(phieu).getByRole('button', { name: 'Đóng' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

        // Nút tải chỉ có biểu tượng, câu mô tả thành tên cho trình đọc
        expect((await screen.findByRole('button', { name: 'Tải về máy: 5 từ, kèm âm thanh. Học được cả khi mất mạng.' })).textContent).toBe('');
        await waitFor(() => expect(document.title).toBe('Bánh mì · bánh ngọt · Lernbuch'));
    });

    it('thanh ba màu chia theo số từ; có thẻ đến hạn thì nút ghi cả ôn và học mới; ô đã học có thanh mức thuộc, ô chưa học thì không vẽ gì (29/12)', async () => {
        await mo('/chu-de/banh-mi-tu-vung', coTienDo({ 1: 5, 2: 2, 3: 4 }, 2));
        const bar = screen.getByRole('img', { name: '5 mục: 2 đã thuộc, 1 đang học, 2 chưa học, 2 đến hạn ôn' });
        expect([...bar.querySelectorAll<HTMLElement>('[data-phan]')].map((p) => [p.dataset.phan, p.style.flexGrow])).toEqual([
            ['thuoc', '2'],
            ['hoc', '1'],
            ['moi', '2'],
        ]);
        expect(screen.getByRole('link', { name: 'Ôn 2 · học 2 từ mới' })).toBeTruthy();
        const muc = o().map((li) => li.querySelector<HTMLElement>('[data-muc]')!);
        expect(muc.map((x) => x.getAttribute('aria-label') ?? x.textContent)).toEqual(['Mức ghi nhớ 5/5', 'Mức ghi nhớ 2/5', 'Mức ghi nhớ 4/5', 'Chưa học', 'Chưa học']);
        expect(muc.map((x) => (x.firstElementChild as HTMLElement | null)?.style.width)).toEqual(['100%', '40%', '80%', undefined, undefined]);
        expect(muc[3].className).toBe('sr-only');
    });

    it('chỉ còn thẻ đến hạn: nút ghi số thẻ ôn', async () => {
        await mo('/chu-de/banh-mi-tu-vung', coTienDo({ 1: 5, 2: 2, 3: 4, 4: 1, 5: 1 }, 3));
        expect(screen.getByRole('link', { name: 'Ôn 3 thẻ' }).getAttribute('href')).toBe('/hoc?chu-de=banh-mi-tu-vung');
    });

    it('tên có " — ": h1 là phần trước (tiếng Đức), dòng dưới là nghĩa; không có thẻ thì không có nút học, không có thanh', async () => {
        giaNoiDung({
            'GET /api/v1/chu-de/gt': () => ({
                json: {
                    data: {
                        topic: { slug: 'gt', name: 'Guten Tag! — Greeting', name_en: null, icon: null, collection: { code: 'vocab', name: 'Từ vựng' }, card_count: 0 },
                        parent: null,
                        group: null,
                        levels: [],
                        pos: [],
                        progress: { due: 0, new: 0, levels: [0, 0, 0, 0, 0, 0] },
                        cards: [],
                    },
                    meta: { page: 1, per_page: 20, total: 0, pages: 1 },
                },
            }),
        });
        renderApp('/chu-de/gt');
        const h1 = await screen.findByRole('heading', { level: 1, name: 'Guten Tag!' });
        expect(h1.getAttribute('lang')).toBe('de');
        expect(screen.getByText('Greeting')).toBeTruthy();
        // Không có nhóm: link về danh sách
        expect(within(screen.getByRole('navigation', { name: 'Vị trí' })).getByRole('link').getAttribute('href')).toBe('/chu-de');
        expect(screen.getByText('Bạn đã học hết chủ đề này')).toBeTruthy();
        expect(screen.queryByRole('button', { name: /Đổi chế độ/ })).toBeNull();
        expect(screen.queryByRole('img', { name: /chưa học/ })).toBeNull();
    });

    it('chủ đề Giao tiếp: link về chủ đề vừa ở trang Giao tiếp, đếm theo câu', async () => {
        await mo('/chu-de/o-tiem-banh-giao-tiep');
        const ve = within(screen.getByRole('navigation', { name: 'Vị trí' })).getByRole('link');
        expect(ve.getAttribute('href')).toBe('/giao-tiep?nhom=an-uong&muc=banh-va-tiem-banh');
        expect(screen.getByRole('heading', { level: 2, name: '1 câu' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Học 1 câu mới' })).toBeTruthy();
    });

    it('chủ đề không có thì báo không tìm thấy, có đường về danh sách', async () => {
        await mo('/chu-de/khong-co');
        expect(screen.getByRole('heading', { level: 1, name: 'Không có chủ đề này' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Về danh sách chủ đề' }).getAttribute('href')).toBe('/chu-de');
    });

    it('mất mạng: báo rõ và có nút Thử lại; thử lại được thì hiện chủ đề', async () => {
        let lan = 0;
        vi.stubGlobal(
            'fetch',
            vi.fn(async (url: string) => {
                lan += 1;
                if (lan === 1) throw new TypeError('Failed to fetch');
                const kq = trangChuDe('banh-mi-tu-vung', new URL(url, 'http://lernbuch.test'));
                return new Response(JSON.stringify(kq), { status: 200, headers: { 'Content-Type': 'application/json' } });
            }),
        );
        renderApp('/chu-de/banh-mi-tu-vung');
        expect(await screen.findByText('Không có mạng. Kiểm tra kết nối rồi thử lại.')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
        expect(await screen.findByRole('heading', { level: 1, name: 'Bánh mì · bánh ngọt' })).toBeTruthy();
    });
});

describe('Trang một chủ đề: các ô từ', () => {
    it('mỗi từ một ô: link mang đúng từ (mạo từ có màu và có chữ), nghĩa, ảnh nếu có, nút nghe; không còn bảng', async () => {
        await mo('/chu-de/banh-mi-tu-vung');
        expect(screen.queryByRole('table')).toBeNull();
        expect(words()).toEqual(['das Brötchen', 'das Brot', 'das Mehl', 'backen', 'süß']);
        const [broetchen, brot] = o();
        const link = within(broetchen).getByRole('link', { name: 'das Brötchen' });
        expect(link.getAttribute('href')).toBe('/tu/1');
        expect(link.querySelector('[lang="de"]')?.textContent).toBe('das Brötchen');
        expect(link.querySelector('.text-das')?.textContent).toBe('das');
        // Nghĩa là mô tả của link: trình đọc màn hình nghe từ rồi nghe nghĩa
        expect(document.getElementById(link.getAttribute('aria-describedby')!)?.textContent).toBe('bánh mì nhỏ (ổ tròn)');
        expect(broetchen.querySelector('[data-anh-nho]')?.getAttribute('src')).toBe('/anh-tu/brot-v.jpg');
        expect(brot.querySelector('[data-anh-nho]')).toBeNull();
        expect(within(brot).getByRole('button', { name: 'Nghe: das Brot' })).toBeTruthy();
        // Dạng, cấp không bày ở đây (có trong thẻ)
        expect(o()[2].textContent).toBe('das Mehlbột mìChưa học');
    });

    it('nút nghe đọc từ đó, không mở thẻ', async () => {
        const giong = fakeSpeech();
        await mo('/chu-de/banh-mi-tu-vung');
        fireEvent.click(screen.getByRole('button', { name: 'Nghe: das Brot' }));
        await waitFor(() => expect(giong.spoken.map((u) => u.text)).toEqual(['das Brot']));
        expect(where()).toBe('/chu-de/banh-mi-tu-vung');
    });

    it('20 từ mỗi trang; sang trang 2 thì đường dẫn có ?trang=2, tiêu điểm về đầu danh sách, nút quay lại vẫn về nơi đã mở chủ đề', async () => {
        const cay = {
            collection: { code: 'vocab', name: 'Từ vựng' },
            topic_count: 1,
            card_count: 25,
            levels: [],
            pos: [],
            groups: [{ slug: 'con-so', name: 'Con số', topic_count: 1, card_count: 25, learned_count: 0, parents: [{ slug: 'dem-so', name: 'Đếm số', topics: [{ slug: 'so-dem-tu-vung', name: 'Số đếm', icon: null, card_count: 25, learned_count: 0 }] }] }],
        };
        await mo('/chu-de', { 'GET /api/v1/chu-de': () => ({ json: { data: cay } }) });
        fireEvent.click(await screen.findByRole('link', { name: /^Số đếm/ }));
        await screen.findByRole('heading', { level: 1, name: 'Số đếm' });
        expect(o()).toHaveLength(20);
        const trang = screen.getByRole('navigation', { name: 'Phân trang' });
        expect(within(trang).getByText('1/2').getAttribute('aria-current')).toBe('page');
        expect(within(trang).queryByRole('link', { name: 'Trang trước' })).toBeNull();
        fireEvent.click(within(trang).getByRole('link', { name: 'Trang sau' }));
        await waitFor(() => expect(o()).toHaveLength(5));
        expect(where()).toBe('/chu-de/so-dem-tu-vung?trang=2');
        expect(words()).toEqual(['siebzehn', 'achtzehn', 'neunzehn', 'zwanzig', 'dreißig']);
        expect(screen.queryByRole('link', { name: 'Trang sau' })).toBeNull();
        // Tiêu điểm dời trong useEffect sau khi trang mới hiện
        await waitFor(() => expect(document.activeElement?.textContent).toBe('25 từ · trang 2/2'));
        fireEvent.click(within(screen.getByRole('navigation', { name: 'Vị trí' })).getByRole('link'));
        await waitFor(() => expect(where()).toBe('/chu-de?nhom=con-so&muc=dem-so'));
    });

    it('số trang quá lớn thì hiện trang cuối (máy chủ trả trang cuối)', async () => {
        await mo('/chu-de/so-dem-tu-vung?trang=99');
        expect(screen.getByText('2/2')).toBeTruthy();
        expect(o()).toHaveLength(5);
    });
});

describe('Trang một chủ đề: tìm và lọc', () => {
    it('đóng mặc định; bấm kính lúp thì mở, tiêu điểm vào ô tìm; bấm X thì đóng', async () => {
        await mo('/chu-de/banh-mi-tu-vung');
        const nut = screen.getByRole('button', { name: 'Tìm và lọc' });
        expect(nut.getAttribute('aria-expanded')).toBe('false');
        expect(screen.queryByRole('searchbox')).toBeNull();
        expect(screen.queryByRole('group', { name: 'Trình độ của thẻ' })).toBeNull();
        fireEvent.click(nut);
        expect(document.activeElement).toBe(screen.getByRole('searchbox', { name: 'Tìm trong chủ đề' }));
        expect(screen.getByRole('group', { name: 'Trình độ của thẻ' })).toBeTruthy();
        const dong = screen.getByRole('button', { name: 'Đóng và bỏ lọc' });
        expect(dong).toBe(nut);
        expect(document.getElementById(nut.getAttribute('aria-controls')!)?.hidden).toBe(false);
        fireEvent.click(dong);
        expect(screen.queryByRole('searchbox')).toBeNull();
        expect(where()).toBe('/chu-de/banh-mi-tu-vung');
    });

    it('đường dẫn có bộ lọc thì hàng lọc tự mở và ghi số khớp; X bỏ hết bộ lọc', async () => {
        await mo('/chu-de/banh-mi-tu-vung?cap=2&loai=verb');
        expect(words()).toEqual(['backen']);
        expect(screen.getByRole('heading', { level: 2, name: '1/5 từ khớp bộ lọc' })).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Đóng và bỏ lọc' }));
        await waitFor(() => expect(words()).toHaveLength(5));
        expect(where()).toBe('/chu-de/banh-mi-tu-vung');
        expect(screen.getByRole('button', { name: 'Tìm và lọc' })).toBeTruthy();
    });

    it('lọc theo cấp: bấm chọn, bấm lần nữa bỏ; đường dẫn và câu hỏi máy chủ đổi theo', async () => {
        const goi = await mo('/chu-de/banh-mi-tu-vung');
        moLoc();
        const nhom = screen.getByRole('group', { name: 'Trình độ của thẻ' });
        expect(within(nhom).getAllByRole('button').map((b) => b.textContent)).toEqual(['A12', 'A22', 'Chưa xếp trình độ1']);
        fireEvent.click(within(nhom).getByRole('button', { name: /^A2/ }));
        await waitFor(() => expect(words()).toEqual(['das Mehl', 'backen']));
        expect(where()).toBe('/chu-de/banh-mi-tu-vung?cap=2');
        expect(goi.at(-1)?.url).toBe('/api/v1/chu-de/banh-mi-tu-vung?cap=2');
        expect(within(nhom).getByRole('button', { name: /^A2/ }).getAttribute('aria-pressed')).toBe('true');

        fireEvent.click(within(nhom).getByRole('button', { name: /^Chưa xếp trình độ/ }));
        await waitFor(() => expect(words()).toEqual(['das Mehl', 'backen', 'süß']));
        expect(where()).toBe('/chu-de/banh-mi-tu-vung?cap=2%2C0');
        fireEvent.click(within(nhom).getByRole('button', { name: /^A2/ }));
        await waitFor(() => expect(words()).toEqual(['süß']));
    });

    it('lọc theo loại từ: chỉ có loại từ của chủ đề, kèm số thẻ', async () => {
        await mo('/chu-de/banh-mi-tu-vung');
        moLoc();
        const select = screen.getByRole('combobox', { name: 'Loại từ' }) as HTMLSelectElement;
        expect([...select.options].map((x) => x.textContent)).toEqual(['Mọi loại từ', 'danh từ (3)', 'tính từ (1)', 'động từ (1)']);
        fireEvent.change(select, { target: { value: 'verb' } });
        await waitFor(() => expect(words()).toEqual(['backen']));
        expect(where()).toBe('/chu-de/banh-mi-tu-vung?loai=verb');
    });

    it('lọc theo tiến độ chỉ bày mức có từ; chủ đề mới tinh (chỉ một mức) thì không có nhóm này', async () => {
        await mo('/chu-de/banh-mi-tu-vung');
        moLoc();
        expect(screen.queryByRole('group', { name: 'Lọc theo tiến độ' })).toBeNull();
    });

    it('lỗi: mức đang lọc không còn từ nào thì mức đó vẫn bày để bỏ chọn được', async () => {
        await mo('/chu-de/banh-mi-tu-vung?tien_do=den-han');
        const loc = screen.getByRole('group', { name: 'Lọc theo tiến độ' });
        expect(within(loc).getAllByRole('radio').map((r) => [r.closest('label')!.textContent, (r as HTMLInputElement).checked])).toEqual([
            ['Tất cả 5', false],
            ['Chưa học 5', false],
            ['Đến hạn 0', true],
        ]);
    });

    it('phím / mở hàng tìm và vào ô; ngừng gõ thì máy chủ lọc (không dấu vẫn ra); Esc xoá chữ, Esc nữa thì đóng', async () => {
        const goi = await mo('/chu-de/banh-mi-tu-vung');
        fireEvent.keyDown(window, { key: '/' });
        const box = await screen.findByRole('searchbox', { name: 'Tìm trong chủ đề' });
        expect(document.activeElement).toBe(box);
        fireEvent.change(box, { target: { value: 'brotchen' } });
        await waitFor(() => expect(words()).toEqual(['das Brötchen']));
        expect(where()).toBe('/chu-de/banh-mi-tu-vung?tim=brotchen');
        expect(goi.filter((g) => g.url.includes('tim=')).map((g) => g.url)).toEqual(['/api/v1/chu-de/banh-mi-tu-vung?tim=brotchen']);

        fireEvent.keyDown(box, { key: 'Escape' });
        expect((box as HTMLInputElement).value).toBe('');
        await waitFor(() => expect(words()).toHaveLength(5));
        fireEvent.keyDown(box, { key: 'Escape' });
        expect(screen.queryByRole('searchbox')).toBeNull();
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Tìm và lọc' }));
    });

    it('không có từ nào khớp thì báo và cho bỏ lọc', async () => {
        await mo('/chu-de/banh-mi-tu-vung?tim=khongcotunay');
        expect(screen.getByText('Không có từ nào khớp bộ lọc.')).toBeTruthy();
        expect(ds()).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Bỏ lọc' }));
        await waitFor(() => expect(words()).toHaveLength(5));
        expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('');
    });
});

describe('Trang một chủ đề: che để tự kiểm', () => {
    it('một chạm là che nghĩa; chạm vào ô thì hiện nghĩa, tiêu điểm sang link của từ; chạm nữa mới mở thẻ', async () => {
        await mo('/chu-de/banh-mi-tu-vung');
        expect(thanh().querySelector('[data-hang-che]')).toBeNull();
        batChe();
        expect(screen.getByRole('button', { name: 'Che nghĩa để tự kiểm tra' }).getAttribute('aria-pressed')).toBe('true');
        expect(screen.queryByText('bánh mì')).toBeNull();
        // Ảnh lộ nghĩa nên ẩn theo, nút nghe thì còn
        expect(document.querySelector('[data-anh-nho]')).toBeNull();
        expect(screen.getByRole('button', { name: 'Nghe: das Brot' })).toBeTruthy();
        const o2 = screen.getByRole('button', { name: 'Xem nghĩa của “das Brot”' });
        expect(o2.textContent).toBe('das Brot');
        fireEvent.click(o2);
        expect(screen.getByText('bánh mì')).toBeTruthy();
        expect(document.activeElement).toBe(screen.getByRole('link', { name: 'das Brot' }));
        expect(where()).toBe('/chu-de/banh-mi-tu-vung');
        // Các ô khác vẫn che
        expect(screen.getByRole('button', { name: 'Xem nghĩa của “das Mehl”' })).toBeTruthy();
    });

    it('đổi sang che tiếng Đức: từ và nút nghe ẩn, nghĩa còn; Hiện hết, Che lại', async () => {
        await mo('/chu-de/banh-mi-tu-vung');
        batChe();
        fireEvent.click(within(thanh()).getByRole('radio', { name: 'Tiếng Đức' }));
        expect(screen.queryByRole('link', { name: /Brötchen/ })).toBeNull();
        expect(screen.queryByRole('button', { name: /^Nghe/ })).toBeNull();
        expect(screen.getByText('bánh mì')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Xem tiếng Đức của “bánh mì nhỏ (ổ tròn)”' }));
        expect(words().filter(Boolean)).toEqual(['das Brötchen']);
        const nut = screen.getByRole('button', { name: 'Hiện tất cả' });
        nut.focus();
        fireEvent.click(nut);
        expect(words()).toEqual(['das Brötchen', 'das Brot', 'das Mehl', 'backen', 'süß']);
        // Hiện hết không kéo tiêu điểm khỏi nút vừa bấm; nút đổi chữ thành Che lại
        expect(document.activeElement).toBe(nut);
        expect(nut.textContent).toBe('Che lại');
        fireEvent.click(nut);
        expect(words().filter(Boolean)).toEqual([]);
    });

    it('tắt che thì mọi từ, nghĩa, ảnh hiện lại; bật lần sau lại che từ đầu', async () => {
        await mo('/chu-de/banh-mi-tu-vung');
        batChe();
        fireEvent.click(screen.getByRole('button', { name: 'Xem nghĩa của “das Brot”' }));
        batChe();
        expect(words()).toHaveLength(5);
        expect(document.querySelector('[data-anh-nho]')).toBeTruthy();
        batChe();
        expect(screen.getByRole('button', { name: 'Xem nghĩa của “das Brot”' })).toBeTruthy();
    });

    it('lỗi: máy chủ trả thẻ không có nghĩa tiếng nào đang bật thì ô vẫn bấm được', async () => {
        const goc = trangChuDe('banh-mi-tu-vung', new URL('http://x/')) as TrangChuDe;
        giaApi({ 'GET /api/v1/chu-de/banh-mi-tu-vung': () => ({ json: { ...goc, data: { ...goc.data, cards: [{ ...goc.data.cards[1], meanings: {} }] } } }) });
        renderApp('/chu-de/banh-mi-tu-vung');
        expect((await screen.findByRole('link', { name: 'das Brot' })).getAttribute('href')).toBe('/tu/2');
    });
});
