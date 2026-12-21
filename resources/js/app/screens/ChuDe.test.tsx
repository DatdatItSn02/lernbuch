import 'fake-indexeddb/auto';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { giaNoiDung, trangChuDe, tuyenChuDe } from '../../test/noiDungGia';
import { renderApp } from '../../test/render';

const bodyRows = () => {
    const table = screen.queryByRole('table');
    return table ? within(table).getAllByRole('row').slice(1) : [];
};
const words = () => bodyRows().map((r) => within(r).getAllByRole('cell')[0].querySelector('a')?.textContent);
const where = () => screen.getByTestId('duong-dan').textContent;

const moLoc = () => fireEvent.click(screen.getByRole('button', { name: /^Lọc/ }));

async function mo(duong: string) {
    const goi = giaNoiDung({ ...tuyenChuDe('banh-mi-tu-vung'), ...tuyenChuDe('so-dem-tu-vung'), ...tuyenChuDe('o-tiem-banh-giao-tiep') });
    renderApp(duong);
    await screen.findByRole('heading', { level: 1 });
    return goi;
}

describe('Trang chủ đề (API): sổ từ hai cột', () => {
    it('đầu trang: link về chủ đề vừa, tên hai thứ tiếng, một thanh tiến độ, nút Bắt đầu học và nút đổi chế độ', async () => {
        await mo('/chu-de/banh-mi-tu-vung');
        expect(screen.getByRole('heading', { level: 1, name: 'Bánh mì · bánh ngọt' })).toBeTruthy();
        expect(screen.getByText('Bread · cake').getAttribute('lang')).toBe('en');
        const ve = within(screen.getByRole('navigation', { name: 'Vị trí' })).getByRole('link');
        // Đợt 11: về màn của chủ đề vừa
        expect(ve.textContent).toBe('Bánh và tiệm bánh');
        expect(ve.getAttribute('href')).toBe('/chu-de?nhom=an-uong&muc=banh-va-tiem-banh');
        // Không còn dòng "Từ vựng · n từ" và dòng tiến độ bằng chữ
        expect(screen.queryByText('Từ vựng · 5 từ')).toBeNull();
        expect(screen.queryByText(/chưa học · 0 đã thành quả/)).toBeNull();
        expect(screen.getByRole('img', { name: 'Đã học 0/5 từ, 0 đến hạn' })).toBeTruthy();
        // Người học chưa học thẻ nào: nút "Bắt đầu học", số ôn và mới nằm trong tên cho trình đọc
        const hoc = screen.getByRole('link', { name: 'Bắt đầu học: 0 ôn · 5 mới' });
        expect(hoc.getAttribute('href')).toBe('/hoc?chu-de=banh-mi-tu-vung');
        expect(hoc.textContent).toBe('Bắt đầu học');
        // Nút vuông mở bảy ô chế độ ngay dưới; Esc đóng và trả tiêu điểm
        const doi = screen.getByRole('button', { name: 'Đổi chế độ, đang là Flashcard' });
        expect(doi.getAttribute('aria-expanded')).toBe('false');
        expect(screen.queryByRole('navigation', { name: 'Chế độ học' })).toBeNull();
        fireEvent.click(doi);
        expect(doi.getAttribute('aria-expanded')).toBe('true');
        const cheDo = within(screen.getByRole('navigation', { name: 'Chế độ học' })).getAllByRole('link');
        expect(cheDo).toHaveLength(7);
        expect(cheDo[1].getAttribute('href')).toBe('/hoc?chu-de=banh-mi-tu-vung&che-do=quiz');
        fireEvent.keyDown(cheDo[1], { key: 'Escape' });
        expect(doi.getAttribute('aria-expanded')).toBe('false');
        expect(document.activeElement).toBe(doi);
        // Nút tải gọn chỉ có biểu tượng, câu mô tả thành tên cho trình đọc
        expect((await screen.findByRole('button', { name: 'Tải về máy: 5 từ, kèm audio. Học được cả khi mất mạng.' })).textContent).toBe('');
        await waitFor(() => expect(document.title).toBe('Bánh mì · bánh ngọt · Lernbuch'));
    });

    it('tên có " — ": h1 là phần trước (tiếng Đức), dòng dưới là nghĩa', async () => {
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
        // Không có thẻ để học: không có nút học, không có nút đổi chế độ
        expect(screen.getByText('Đã học hết chủ đề này')).toBeTruthy();
        expect(screen.queryByRole('button', { name: /Đổi chế độ/ })).toBeNull();
    });

    it('khối Lọc đóng mặc định; bấm thì mở, bấm lần nữa thì đóng', async () => {
        await mo('/chu-de/banh-mi-tu-vung');
        const loc = screen.getByRole('button', { name: 'Lọc' });
        expect(loc.getAttribute('aria-expanded')).toBe('false');
        expect(screen.queryByRole('searchbox')).toBeNull();
        expect(screen.queryByRole('group', { name: 'Cấp của thẻ' })).toBeNull();
        fireEvent.click(loc);
        expect(loc.getAttribute('aria-expanded')).toBe('true');
        expect(document.getElementById(loc.getAttribute('aria-controls')!)?.hidden).toBe(false);
        expect(screen.getByRole('searchbox', { name: 'Tìm trong chủ đề' })).toBeTruthy();
        expect(screen.getByRole('group', { name: 'Cấp của thẻ' })).toBeTruthy();
        expect(screen.getByRole('group', { name: 'Che cột để tự kiểm' })).toBeTruthy();
        fireEvent.click(loc);
        expect(screen.queryByRole('searchbox')).toBeNull();
        expect(screen.queryByTestId('cham-loc')).toBeNull();
    });

    it('đường dẫn có bộ lọc thì khối Lọc tự mở; tên nút đếm số bộ lọc, có chấm', async () => {
        await mo('/chu-de/banh-mi-tu-vung?cap=2&loai=verb');
        const loc = screen.getByRole('button', { name: 'Lọc, đang có 2' });
        expect(loc.getAttribute('aria-expanded')).toBe('true');
        expect(within(loc).getByTestId('cham-loc')).toBeTruthy();
        fireEvent.click(screen.getByRole('radio', { name: 'Tiếng Đức' }));
        expect(screen.getByRole('button', { name: 'Lọc, đang có 3' })).toBeTruthy();
    });

    it('bảng: mạo từ tách riêng, link sang thẻ; mỗi dòng chỉ có từ và nghĩa (không còn dòng phụ); đề cột chỉ cho trình đọc', async () => {
        await mo('/chu-de/banh-mi-tu-vung');
        expect(words()).toEqual(['das Brötchen', 'das Brot', 'das Mehl', 'backen', 'süß']);
        const [broetchen, , mehl, , suess] = bodyRows();
        expect(within(broetchen).getByRole('link').getAttribute('href')).toBe('/tu/1');
        expect(broetchen.textContent).toBe('das Brötchenbánh mì nhỏ (ổ tròn)');
        expect(broetchen.className).toContain('h-14');
        expect(mehl.textContent).not.toContain('số ít');
        expect(mehl.textContent).not.toContain('A2');
        expect(suess.textContent).not.toContain('süßer');
        expect(screen.getByRole('table').querySelector('thead')?.className).toContain('sr-only');
        // Mạo từ có chữ riêng (người mù màu vẫn đọc được) và lang="de"
        const link = within(broetchen).getByRole('link');
        expect(link.querySelector('[lang="de"]')?.textContent).toBe('das Brötchen');
        expect(link.querySelector('.text-das')?.textContent).toBe('das');
    });

    it('lọc theo cấp: bấm chọn, bấm lần nữa bỏ; đường dẫn và câu hỏi máy chủ đổi theo', async () => {
        const goi = await mo('/chu-de/banh-mi-tu-vung');
        moLoc();
        const nhom = screen.getByRole('group', { name: 'Cấp của thẻ' });
        expect(within(nhom).getAllByRole('button').map((b) => b.textContent)).toEqual(['A12', 'A22', 'Chưa xếp cấp1']);
        fireEvent.click(within(nhom).getByRole('button', { name: /^A2/ }));
        await waitFor(() => expect(words()).toEqual(['das Mehl', 'backen']));
        expect(where()).toBe('/chu-de/banh-mi-tu-vung?cap=2');
        expect(goi.at(-1)?.url).toBe('/api/v1/chu-de/banh-mi-tu-vung?cap=2');
        expect(within(nhom).getByRole('button', { name: /^A2/ }).getAttribute('aria-pressed')).toBe('true');
        expect(screen.getByText('2/5 từ khớp bộ lọc')).toBeTruthy();

        fireEvent.click(within(nhom).getByRole('button', { name: /^Chưa xếp cấp/ }));
        await waitFor(() => expect(words()).toEqual(['das Mehl', 'backen', 'süß']));
        expect(where()).toBe('/chu-de/banh-mi-tu-vung?cap=2%2C0');

        fireEvent.click(screen.getByRole('button', { name: 'Bỏ lọc' }));
        await waitFor(() => expect(words()).toHaveLength(5));
        expect(where()).toBe('/chu-de/banh-mi-tu-vung');
    });

    it('lọc theo loại từ: chỉ có loại từ của chủ đề, kèm số thẻ', async () => {
        await mo('/chu-de/banh-mi-tu-vung');
        moLoc();
        const select = screen.getByRole('combobox', { name: 'Loại từ' }) as HTMLSelectElement;
        expect([...select.options].map((o) => o.textContent)).toEqual(['Mọi loại từ', 'danh từ (3)', 'tính từ (1)', 'động từ (1)']);
        fireEvent.change(select, { target: { value: 'verb' } });
        await waitFor(() => expect(words()).toEqual(['backen']));
        expect(where()).toBe('/chu-de/banh-mi-tu-vung?loai=verb');
    });

    it('phím / mở khối Lọc và vào ô tìm; ngừng gõ thì máy chủ lọc (không dấu vẫn ra); Esc xoá chữ', async () => {
        const goi = await mo('/chu-de/banh-mi-tu-vung');
        fireEvent.keyDown(window, { key: '/' });
        const box = await screen.findByRole('searchbox', { name: 'Tìm trong chủ đề' });
        await waitFor(() => expect(document.activeElement).toBe(box));
        fireEvent.change(box, { target: { value: 'brotchen' } });
        await waitFor(() => expect(words()).toEqual(['das Brötchen']));
        expect(where()).toBe('/chu-de/banh-mi-tu-vung?tim=brotchen');
        expect(goi.filter((g) => g.url.includes('tim=')).map((g) => g.url)).toEqual(['/api/v1/chu-de/banh-mi-tu-vung?tim=brotchen']);

        fireEvent.keyDown(box, { key: 'Escape' });
        expect((box as HTMLInputElement).value).toBe('');
        await waitFor(() => expect(words()).toHaveLength(5));
    });

    it('không có từ nào khớp thì báo và cho bỏ lọc', async () => {
        await mo('/chu-de/banh-mi-tu-vung?tim=khongcotunay');
        expect(screen.getByText('Không có từ nào khớp bộ lọc.')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Bỏ lọc' }));
        await waitFor(() => expect(words()).toHaveLength(5));
        expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('');
    });

    it('20 từ mỗi trang; sang trang 2 thì đường dẫn có ?trang=2 và tiêu điểm về đầu danh sách', async () => {
        await mo('/chu-de/so-dem-tu-vung');
        expect(bodyRows()).toHaveLength(20);
        expect(screen.getByText('Trang 1/2')).toBeTruthy();
        fireEvent.click(screen.getByRole('link', { name: 'Trang sau' }));
        await waitFor(() => expect(bodyRows()).toHaveLength(5));
        expect(where()).toBe('/chu-de/so-dem-tu-vung?trang=2');
        expect(words()).toEqual(['siebzehn', 'achtzehn', 'neunzehn', 'zwanzig', 'dreißig']);
        expect(screen.queryByRole('link', { name: 'Trang sau' })).toBeNull();
        // Tiêu điểm dời trong useEffect sau khi trang mới hiện
        await waitFor(() => expect(document.activeElement?.textContent).toContain('trang 2/2'));
    });

    it('số trang quá lớn thì hiện trang cuối (máy chủ trả trang cuối)', async () => {
        await mo('/chu-de/so-dem-tu-vung?trang=99');
        expect(screen.getAllByText('Trang 2/2').length).toBeGreaterThan(0);
        expect(bodyRows()).toHaveLength(5);
    });

    it('che cột tiếng Đức: chỉ còn nút Xem; chạm vào thì hiện từ của dòng đó; Hiện hết', async () => {
        await mo('/chu-de/banh-mi-tu-vung');
        moLoc();
        fireEvent.click(screen.getByRole('radio', { name: 'Tiếng Đức' }));
        expect(screen.queryByRole('link', { name: /Brötchen/ })).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Xem tiếng Đức của “bánh mì nhỏ (ổ tròn)”' }));
        expect(screen.getByRole('link', { name: /das Brötchen/ })).toBeTruthy();
        expect(screen.queryByRole('link', { name: /das Brot$/ })).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Hiện hết' }));
        expect(words()).toHaveLength(5);
    });

    it('che cột tiếng Việt: nhãn nút đọc ra từ tiếng Đức của dòng', async () => {
        await mo('/chu-de/banh-mi-tu-vung');
        moLoc();
        fireEvent.click(screen.getByRole('radio', { name: 'Tiếng Việt' }));
        expect(screen.queryByText('bánh mì')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Xem tiếng Việt của “das Brot”' }));
        expect(screen.getByText('bánh mì')).toBeTruthy();
    });

    it('chủ đề Giao tiếp: link về chủ đề vừa ở trang Giao tiếp, đếm theo câu', async () => {
        await mo('/chu-de/o-tiem-banh-giao-tiep');
        const ve = within(screen.getByRole('navigation', { name: 'Vị trí' })).getByRole('link');
        expect(ve.getAttribute('href')).toBe('/giao-tiep?nhom=an-uong&muc=banh-va-tiem-banh');
        expect(screen.getByRole('heading', { level: 2, name: '1 câu' })).toBeTruthy();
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

// Giao diện L, đợt 14: ảnh nhỏ cuối dòng; che cột tiếng Việt thì không có (ảnh lộ nghĩa)
describe('Trang chủ đề: ảnh nhỏ', () => {
    it('thẻ có ảnh thì có ảnh nhỏ ở ô nghĩa, thẻ không ảnh thì không; lỗi: đang che tiếng Việt thì ảnh ẩn theo', async () => {
        await mo('/chu-de/banh-mi-tu-vung');
        const dong = bodyRows();
        expect(dong[0].querySelector('[data-anh-nho]')?.getAttribute('src')).toBe('/anh-tu/brot-v.jpg');
        expect(dong.slice(1).every((r) => r.querySelector('[data-anh-nho]') === null)).toBe(true);
        fireEvent.click(screen.getByRole('button', { name: /^Lọc/ }));
        fireEvent.click(screen.getByRole('radio', { name: 'Tiếng Việt' }));
        expect(document.querySelector('[data-anh-nho]')).toBeNull();
    });
});

