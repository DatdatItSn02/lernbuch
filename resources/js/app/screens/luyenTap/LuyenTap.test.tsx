import 'fake-indexeddb/auto';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { giaApi, toiMau, type LanGoi } from '../../../test/fakeApi';
import { BAI_GIONG, CAU_DONG_TU, CAU_LB3, CAU_PHIEU, DONG_TU, DS_BAI_TAP, THE_DIEN_CAU, nhanKetQua } from '../../../test/luyenTapGia';
import { fakeSpeech } from '../../../test/fakeSpeech';
import { renderApp, renderAppCoTaiKhoan } from '../../../test/render';
import { CHO_KET_QUA, type KetQuaGui } from '../../lib/baiTap';
import { datLaiChoTest, type LuotCham } from '../../lib/hangCho';

// Đợt 11: xu đang ẩn (lib/xu.ts); file này kiểm nhánh bật để bật lại vẫn đúng
vi.mock('../../lib/xu', () => ({ HIEN_XU: true }));

const key = (k: string, doi: Partial<KeyboardEventInit> = {}) => fireEvent.keyDown(window, { key: k, ...doi });
const where = () => screen.getByTestId('duong-dan').textContent;
const lienKet = (ten: string | RegExp) => screen.getByRole('link', { name: ten }).getAttribute('href');
/** Chữ của các vùng thông báo (bỏ ô ghi đường dẫn của test, cũng có vai trò status). */
const bao = () =>
    screen
        .queryAllByRole('status')
        .filter((e) => e.tagName !== 'OUTPUT')
        .map((e) => e.textContent)
        .join(' ');
const ketQuaGui = (goi: LanGoi[]) => goi.filter((g) => g.method === 'POST' && g.url === '/api/v1/bai-tap/ket-qua').map((g) => g.body as KetQuaGui);

beforeEach(async () => {
    await datLaiChoTest();
});

afterEach(async () => {
    vi.restoreAllMocks();
    await datLaiChoTest();
});

describe('Ngữ pháp', () => {
    it('trang bài: tiêu đề tiếng Đức, mục lục khi có hơn 2 phần, luyện tập bài này, các khối nội dung, bài sau', async () => {
        giaApi({ 'GET /api/v1/ngu-phap/g-A1-22': () => ({ json: { data: BAI_GIONG } }) });
        const cuon = vi.fn();
        Element.prototype.scrollIntoView = cuon;
        renderApp('/ngu-phap/g-A1-22');

        const h1 = await screen.findByRole('heading', { level: 1 });
        expect(h1.textContent).toBe('Genus: der, die, das');
        expect(h1.getAttribute('lang')).toBe('de');
        await waitFor(() => expect(document.title).toBe('Genus: der, die, das · Giống: der, die, das · Lernbuch'));
        expect(screen.getByText('Giống: der, die, das')).toBeTruthy();
        expect(['A1', '1. Danh từ & mạo từ'].map((x) => screen.getByText(x).tagName)).toEqual(['LI', 'LI']);
        // Giao diện L đợt 27: chú giải chỉ các màu bài này có dùng (công thức có der, die, das)
        expect(within(screen.getByRole('list', { name: 'Chú giải màu' })).getAllByRole('listitem').map((x) => x.textContent)).toEqual(['der', 'die', 'das']);

        // Việc luyện tập nằm ở khối đầu bài (29/12), máy tính luôn thấy; bài có hai bộ thì mỗi bộ một dòng
        const luyen = screen.getByRole('region', { name: 'Luyện tập bài này' });
        expect(within(luyen).getByRole('link', { name: 'Giống danh từ & mạo từ (der / die / das) (4 câu)' }).getAttribute('href')).toBe(
            '/bai-tap/lam?bo=bt-LB3&n=20&ve=%2Fngu-phap%2Fg-A1-22',
        );

        const mucLuc = screen.getByRole('navigation', { name: 'Mục lục' });
        expect(within(mucLuc).getAllByRole('link').map((a) => a.textContent)).toEqual(['1Ví dụ', '2Bảng mạo từ', '3Ghi nhớ']);
        fireEvent.click(within(mucLuc).getByRole('link', { name: 'Bảng mạo từ' }));
        expect(cuon).toHaveBeenCalled();
        // Số trang ở cuối tiêu đề phần bị bỏ; tiêu đề có mã neo cho mục lục
        expect(screen.getByRole('heading', { level: 2, name: 'Bảng mạo từ' }).id).toBe(within(mucLuc).getByRole('link', { name: 'Bảng mạo từ' }).getAttribute('href')?.slice(1));

        // Công thức, mẹo, ví dụ (câu tiếng Đức và bản dịch), tiêu đề nhỏ bỏ cấp, bảng, danh sách, cặp khoá, đoạn nhiều thứ tiếng
        const congThuc = document.querySelector('[data-cong-thuc] p')!;
        expect(congThuc.getAttribute('lang')).toBe('de');
        expect(congThuc.textContent).toBe('der (m)·die (f)·das (n)·die (Plural)');
        expect(['der (m)', 'die (f)', 'das (n)'].map((x) => screen.getByText(x).className.match(/text-(der|die|das)/)?.[1])).toEqual(['der', 'die', 'das']);
        expect(screen.getByText('LUÔN').tagName).toBe('STRONG');
        expect(screen.getAllByText('Mẹo')).toHaveLength(1);
        // Nhãn ngôi (who) nằm cùng dòng với câu tiếng Đức
        expect(screen.getByText('Das Brot ist frisch.', { exact: false }).textContent).toBe('dasDas Brot ist frisch.');
        expect(screen.getByRole('button', { name: 'Nghe: Das Brot ist frisch.' })).toBeTruthy();
        expect(screen.getByText('Bánh mì còn tươi.').getAttribute('lang')).toBe('vi');
        expect(screen.getByText('The bread is fresh.').getAttribute('lang')).toBe('en');
        expect(screen.getByRole('heading', { level: 3, name: 'Câu hỏi' })).toBeTruthy();
        expect(screen.getByText('Cái đèn có mới không?')).toBeTruthy();
        expect(screen.getByRole('columnheader', { name: 'giống đực' })).toBeTruthy();
        expect(screen.getByRole('rowheader', { name: 'Nominativ' })).toBeTruthy();
        expect(screen.getAllByRole('listitem').some((li) => li.textContent === 'Số nhiều luôn là die.')).toBe(true);
        expect(screen.getByText('-ung').tagName).toBe('DT');
        expect(screen.getByText('每个名词都有词性。').closest('[lang]')?.getAttribute('lang')).toBe('zh');
        expect(screen.getByText('Nhắc lại')).toBeTruthy();
        expect(screen.getByText('Chú ý')).toBeTruthy();

        expect(screen.getByRole('link', { name: /Bài sau/ }).getAttribute('href')).toBe('/ngu-phap/g-A1-23');
        expect(screen.queryByRole('link', { name: /Bài trước/ })).toBeNull();
    });

    it('bài của khoá học: tên bài học làm tiêu đề, nhãn cấp, chương, bài; một bộ thì một nút Làm bài tập', async () => {
        const bai = {
            ...BAI_GIONG,
            slug: 'lw-k01a-grammatik',
            title: 'K01A · Sie oder du? · Verb',
            title_local: 'K01A · Sie oder du? · Verb',
            course: { chapter: 'K01', section: 'S01', lesson: 'K01A', title_de: 'Guten Tag!', title_en: 'Greeting' },
            blocks: [
                { t: 'h2' as const, x: 'Sie oder du?' },
                { t: 'md' as const, x: 'has two ways: *Wie heißen **Sie**?*\n\n| | heißen | sein |\n|---|---|---|\n| ich | heiße | bin |\n| du | heißt | bist |' },
                { t: 'h2' as const, x: 'Verb:' },
                { t: 'md' as const, x: '> **Tipp:** Nimm **Sie**.' },
            ],
            sets: [{ slug: 'lw-k01a', title: 'K01A · Übungen', count: 14 }],
        };
        giaApi({ 'GET /api/v1/ngu-phap/lw-k01a-grammatik': () => ({ json: { data: bai } }) });
        renderApp('/ngu-phap/lw-k01a-grammatik');
        expect(await screen.findByRole('heading', { level: 1, name: 'Guten Tag!' })).toBeTruthy();
        expect(['A1', 'Chương 1', 'Bài A'].map((x) => screen.getByText(x).tagName)).toEqual(['LI', 'LI', 'LI']);
        expect(within(screen.getByRole('navigation', { name: 'Mục lục' })).getAllByRole('link').map((a) => a.textContent)).toEqual(['1Sie oder du?', '2Verb']);
        // Chữ nối của tên điểm đứng dòng riêng nên viết hoa; câu ví dụ thành dòng có nút nghe, chỗ đậm tô bút dạ quang
        expect(screen.getByText('Has two ways:')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Nghe: Wie heißen Sie?' })).toBeTruthy();
        expect(screen.getByRole('heading', { level: 2, name: 'Verb' })).toBeTruthy();
        expect(screen.getByRole('columnheader', { name: 'heißen' }).className).toContain('text-gp-verb');
        expect(document.querySelector('[data-ghi-chu="meo"]')?.textContent).toBe('MẹoNimm Sie.');
        expect(within(screen.getByRole('list', { name: 'Chú giải màu' })).getAllByRole('listitem').map((x) => x.textContent)).toEqual(['động từ', 'chỗ cần nhớ']);
        const luyen = screen.getByRole('region', { name: 'Luyện tập bài này' });
        expect(within(luyen).getByText('14 câu')).toBeTruthy();
        expect(within(luyen).getByRole('link', { name: 'Làm bài tập' }).getAttribute('href')).toBe('/bai-tap/lam?bo=lw-k01a&n=20&ve=%2Fngu-phap%2Flw-k01a-grammatik');
    });

    it('bài không có thì báo; bài không có bộ bài tập thì không có phần luyện tập', async () => {
        giaApi({
            'GET /api/v1/ngu-phap/khong-co': () => ({ status: 404, json: { code: 'khong_thay', message: 'Không tìm thấy.' } }),
            'GET /api/v1/ngu-phap/slang': () => ({ json: { data: { ...BAI_GIONG, slug: 'slang', title: 'Tiếng lóng', level: null, chapter: null, blocks: [], sets: [], prev: null, next: null } } }),
        });
        renderApp('/ngu-phap/khong-co');
        expect(await screen.findByText('Không có bài này.')).toBeTruthy();

        renderApp('/ngu-phap/slang');
        expect(await screen.findByRole('heading', { level: 1, name: 'Tiếng lóng' })).toBeTruthy();
        expect(screen.queryByRole('region', { name: 'Luyện tập bài này' })).toBeNull();
        expect(screen.queryByRole('navigation', { name: 'Mục lục' })).toBeNull();
    });
});

describe('Bài tập', () => {
    const oKyNang = () => [...document.querySelectorAll<HTMLElement>('[data-o-ky-nang]')];

    it('Kỹ năng (đợt 19): ô kỹ năng, thi thử, Luyện nhanh; Ngữ pháp và Bài tập theo chương chỉ là liên kết cuối trang; không xu', async () => {
        giaApi({ 'GET /api/v1/bai-tap': () => ({ json: { data: DS_BAI_TAP } }) });
        renderApp('/bai-tap');

        const o = screen.getByRole('navigation', { name: 'Cách luyện' });
        expect(await within(o).findByRole('link', { name: 'Bài tập theo chương' })).toBeTruthy();
        expect(screen.getByRole('heading', { level: 1, name: 'Kỹ năng' }).className).not.toContain('sr-only');
        const [kyNang, nhanh] = within(o).getAllByRole('list');
        expect(within(kyNang).getAllByRole('link').map((a) => [a.textContent?.trim(), a.getAttribute('href')])).toEqual([
            ['Hören Nghe', '/nghe'],
            ['Lesen Đọc', '/doc'],
        ]);
        expect(within(kyNang).getByText('Hören').getAttribute('lang')).toBe('de');
        expect(oKyNang()[0].querySelector('img')?.getAttribute('srcset')).toBe('/anh/bia/lt-nghe-600.jpg 600w, /anh/bia/lt-nghe-1200.jpg 1200w');
        expect(within(o).getByRole('link', { name: /^Prüfung/ }).getAttribute('href')).toBe('/de-luyen');
        expect(within(nhanh).getAllByRole('link').map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
            ['Trộn câu', '/bai-tap/lam?n=15'],
            ['Điền câu', '/bai-tap/dien-cau'],
            ['Động từ', '/bai-tap/chia-dong-tu'],
            ['Số nhiều', '/so-nhieu'],
            ['Câu sai · 2', '/bai-tap/lam?on=1&n=15'],
        ]);
        expect(within(nhanh).getByRole('link', { name: 'Câu sai, 2 câu' })).toBeTruthy();
        const tra = document.querySelector<HTMLElement>('[data-tra-lai]')!;
        expect(within(tra).getAllByRole('link').map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
            ['Ngữ pháp', '/ngu-phap'],
            ['Bài tập theo chương', '/bai-tap/bo'],
        ]);
        expect(screen.queryByText(/xu/)).toBeNull();
        // /hom-nay không trả được: không nhãn, không báo lỗi
        expect(screen.queryByText('Nên luyện')).toBeNull();
        expect(screen.queryByText('Không tải được nội dung.')).toBeNull();
    });

    it('Kỹ năng: có AI thì đủ bốn ô và Viết câu; skill_tip của Hôm nay gắn nhãn Nên luyện đúng một ô', async () => {
        giaApi({
            'GET /api/v1/bai-tap': () => ({ json: { data: DS_BAI_TAP } }),
            'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai: { state: 'ready' } as never }) } }),
            'GET /api/v1/hom-nay': () => ({ json: { data: { skill_tip: { skill: 'write', reason: 'none', score: null, to: '/viet' } } } }),
        });
        renderAppCoTaiKhoan('/bai-tap');
        const nhan = await screen.findByText('Nên luyện');
        expect(nhan.closest('a')?.getAttribute('href')).toBe('/viet');
        expect(oKyNang().map((a) => a.getAttribute('href'))).toEqual(['/nghe', '/doc', '/viet', '/noi']);
        expect(await screen.findByRole('link', { name: 'Viết câu' })).toBeTruthy();
    });

    it('Kỹ năng (27/12/2026): bốn ô Luyện nhanh nằm một hàng, cả khi có câu sai; Câu sai là dòng riêng bên dưới', async () => {
        const cot = () => document.querySelector('[data-luyen-nhanh]')!.className;
        const o = () => [...document.querySelectorAll('[data-luyen-nhanh] > li')].map((li) => [li.textContent, li.className]);
        const coAi = () => ({ json: { data: toiMau({ ai: { state: 'ready' } as never }) } });
        const bo = (sai: number, soNhieu: boolean) => ({
            json: { data: { ...DS_BAI_TAP, sets: DS_BAI_TAP.sets.filter((s) => soNhieu || s.section !== 'plural').map((s, i) => ({ ...s, weak: i === 0 ? sai : 0 })) } },
        });

        giaApi({ 'GET /api/v1/bai-tap': () => bo(0, false), 'GET /api/v1/toi': coAi });
        const { unmount } = renderAppCoTaiKhoan('/bai-tap');
        await waitFor(() => expect(o().map(([ten]) => ten)).toEqual(['Trộn câu', 'Điền câu', 'Động từ', 'Viết câu']));
        expect(cot()).toMatch(/(^| )grid-cols-4( |$)/);
        unmount();

        giaApi({ 'GET /api/v1/bai-tap': () => bo(12, false), 'GET /api/v1/toi': coAi });
        const lan2 = renderAppCoTaiKhoan('/bai-tap');
        await waitFor(() => expect(o()).toHaveLength(5));
        expect(o()[4]).toEqual(['Câu sai · 12', 'col-span-full']);
        expect(cot()).toMatch(/(^| )grid-cols-4( |$)/);
        expect(screen.getByRole('link', { name: 'Câu sai, 12 câu' }).getAttribute('href')).toBe('/bai-tap/lam?on=1&n=15');
        lan2.unmount();

        // Có thêm Số nhiều: năm ô, một hàng khi đủ chỗ
        giaApi({ 'GET /api/v1/bai-tap': () => bo(0, true), 'GET /api/v1/toi': coAi });
        renderAppCoTaiKhoan('/bai-tap');
        await waitFor(() => expect(o()).toHaveLength(5));
        expect(cot()).toContain('sm:grid-cols-5');
    });

    it('Kỹ năng: ảnh hỏng thì ô vẫn còn tên và vẫn bấm được', async () => {
        giaApi({ 'GET /api/v1/bai-tap': () => ({ json: { data: DS_BAI_TAP } }) });
        renderApp('/bai-tap');
        fireEvent.error(oKyNang()[0].querySelector('img')!);
        expect(oKyNang()[0].querySelector('img')).toBeNull();
        expect(lienKet('Hören Nghe')).toBe('/nghe');
    });

    it('/bai-tap có tab hay cap thì chuyển sang /bai-tap/bo giữ tham số', async () => {
        giaApi({ 'GET /api/v1/bai-tap': () => ({ json: { data: DS_BAI_TAP } }) });
        renderApp('/bai-tap?tab=on-tap');
        await waitFor(() => expect(where()).toBe('/bai-tap/bo?tab=on-tap'));
        expect(await screen.findByRole('heading', { level: 1, name: 'Bài tập' })).toBeTruthy();
    });

    const chonCap = async (cu: string, moi: string | RegExp) => {
        fireEvent.click(await screen.findByRole('button', { name: `${cu}, đổi trình độ` }));
        fireEvent.click(within(screen.getByRole('dialog', { name: 'Trình độ' })).getByRole('button', { name: moi }));
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    };

    it('Bài tập (/bai-tap/bo): nút về Kỹ năng; mở sẵn trình độ đang học, đổi bằng phiếu; bài theo cấp › chương › bài ngữ pháp › bộ', async () => {
        giaApi({ 'GET /api/v1/bai-tap': () => ({ json: { data: DS_BAI_TAP, meta: { current: { level: 2, chapter: 'K13' } } } }) });
        renderApp('/bai-tap/bo');

        expect(await screen.findByText('2 / 34 câu đã thuộc')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Về Kỹ năng' }).getAttribute('href')).toBe('/bai-tap');
        expect(screen.getByRole('region', { name: 'A2' })).toBeTruthy();
        expect(screen.queryByRole('region', { name: 'A1' })).toBeNull();
        await chonCap('A2', /^A1/);
        expect(where()).toBe('/bai-tap/bo?cap=A1');

        // Chỉ còn A1: chương 1 gồm bài Giống (bộ theo cấp và bộ Ôn tập ngữ pháp gắn với bài) và bài Số nhiều
        expect(screen.queryByText('Dativ, Imperativ, sollen')).toBeNull();
        const chuong = screen.getByText('1. Danh từ & mạo từ').closest('details') as HTMLElement;
        expect(within(chuong).getByRole('link', { name: /Giống: der, die, das/ }).getAttribute('href')).toBe('/ngu-phap/g-A1-22');
        const dong = within(chuong).getByRole('link', { name: /Giống danh từ & mạo từ/ });
        expect(dong.getAttribute('href')).toBe('/bai-tap/lam?bo=bt-LB3&n=20&ve=%2Fbai-tap%2Fbo');
        expect(dong.textContent).toContain('1/4');
        expect(dong.textContent).toContain('2 sai');
        expect(within(dong).getByRole('img', { name: '1 / 4 câu đã thuộc' })).toBeTruthy();
        // Bộ có nhóm làm cả bộ theo thứ tự
        expect(within(chuong).getByRole('link', { name: /1A · Điền der/ }).getAttribute('href')).toBe('/bai-tap/lam?bo=dx-g1-1A&n=3&thu-tu=1&ve=%2Fbai-tap%2Fbo');
        expect(within(chuong).getByRole('link', { name: /Số nhiều: Thêm -e/ })).toBeTruthy();

        // Mọi cấp: bộ không gắn bài ngữ pháp vào "Tổng hợp" ở cuối cấp của nó
        await chonCap('A1', 'Mọi trình độ');
        expect(where()).toBe('/bai-tap/bo?cap=tat-ca');
        expect(screen.getByText('Tổng hợp')).toBeTruthy();
        expect(screen.getByText('3. Động từ')).toBeTruthy();
    });

    it('Bài tập: địa chỉ cũ ?cap=2 vẫn mở A2; cấp lạ thì về cấp mở sẵn', async () => {
        giaApi({ 'GET /api/v1/bai-tap': () => ({ json: { data: DS_BAI_TAP } }) });
        const { unmount } = renderApp('/bai-tap?cap=2');
        expect(await screen.findByRole('region', { name: 'A2' })).toBeTruthy();
        expect(where()).toBe('/bai-tap/bo?cap=2');
        unmount();
        renderApp('/bai-tap/bo?cap=9');
        expect(await screen.findByRole('region', { name: 'A1' })).toBeTruthy();
    });

    it('tab Ôn tập: Từ vựng và Ngữ pháp theo chương (bài ôn sau bài cuối nó ôn), trộn cả chương, chọn cách chấm nhớ trên máy', async () => {
        giaApi({ 'GET /api/v1/bai-tap': () => ({ json: { data: DS_BAI_TAP } }) });
        renderApp('/bai-tap/bo');
        await screen.findByText('1. Danh từ & mạo từ');

        fireEvent.click(screen.getByRole('button', { name: 'Ôn tập' }));
        expect(where()).toBe('/bai-tap/bo?tab=on-tap');
        expect(screen.getByText('Hai phần ôn tập riêng, không trộn với bài tập theo trình độ.')).toBeTruthy();

        const tuVung = screen.getByRole('region', { name: 'Từ vựng' });
        expect([...tuVung.querySelectorAll('summary')].map((s) => s.querySelector('.flex-1')?.textContent)).toEqual([
            'Bài 1 · Person & Familie',
            'Bài 2 · Wohnen',
            'Ôn tập 1 · Bài 1 đến Bài 2',
        ]);
        const nguPhap = screen.getByRole('region', { name: 'Ngữ pháp' });
        expect(within(nguPhap).getByRole('link', { name: /1A · Điền der/ }).getAttribute('href')).toBe('/bai-tap/lam?bo=dx-g1-1A&n=3&thu-tu=1&ve=%2Fbai-tap%2Fbo%3Ftab%3Don-tap');
        const tron = within(nguPhap).getAllByRole('link', { name: 'Trộn cả chương' });
        expect(tron[0].getAttribute('href')).toBe('/bai-tap/lam?bo=dx-g1-1A&n=3&ve=%2Fbai-tap%2Fbo%3Ftab%3Don-tap');

        fireEvent.click(screen.getByRole('radio', { name: 'Làm cả bộ rồi chấm' }));
        expect(window.localStorage.getItem('lernbuch.baitap.cachcham')).toBe('sheet');
        expect(within(nguPhap).getByRole('link', { name: /1A · Điền der/ }).getAttribute('href')).toBe('/bai-tap/lam?bo=dx-g1-1A&n=3&thu-tu=1&cham=phieu&ve=%2Fbai-tap%2Fbo%3Ftab%3Don-tap');
    });

    it('chưa có bộ nào: Kỹ năng không có Bài tập theo chương, Trộn câu, Số nhiều, Câu sai, không báo gì; trang Bài tập báo chưa có', async () => {
        giaApi({ 'GET /api/v1/bai-tap': () => ({ json: { data: { sets: [], lessons: [], chapters: [] } } }) });
        const { unmount } = renderApp('/bai-tap');
        const o = screen.getByRole('navigation', { name: 'Cách luyện' });
        await waitFor(() => expect(within(o).getAllByRole('link').length).toBe(6));
        expect(within(o).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['/nghe', '/doc', '/de-luyen', '/bai-tap/dien-cau', '/bai-tap/chia-dong-tu', '/ngu-phap']);
        expect(screen.queryByText('Chưa có bài tập nào.')).toBeNull();
        unmount();
        renderApp('/bai-tap/bo');
        expect(await screen.findByText('Chưa có bài tập nào.')).toBeTruthy();
    });

    it('máy chủ lỗi: Kỹ năng vẫn có các ô không cần bộ bài, không báo lỗi', async () => {
        giaApi({ 'GET /api/v1/bai-tap': () => ({ status: 500, json: null }) });
        renderApp('/bai-tap');
        const o = screen.getByRole('navigation', { name: 'Cách luyện' });
        expect(within(o).getByRole('link', { name: 'Hören Nghe' })).toBeTruthy();
        await new Promise((r) => setTimeout(r, 50));
        expect(within(o).queryByRole('link', { name: 'Bài tập theo chương' })).toBeNull();
        expect(screen.queryByText('Không tải được nội dung.')).toBeNull();
    });

    it('Số nhiều: mỗi quy tắc một ô, kèm tiến độ; ôn trộn tất cả; bài lý thuyết', async () => {
        giaApi({ 'GET /api/v1/bai-tap': () => ({ json: { data: DS_BAI_TAP } }) });
        renderApp('/so-nhieu');

        expect(await screen.findByText('Viết dạng số nhiều của danh từ · 1 / 5 đã thuộc')).toBeTruthy();
        const o = screen.getByRole('link', { name: /Thêm -e/ });
        expect(o.getAttribute('href')).toBe('/bai-tap/lam?bo=pl-e&n=20&ve=%2Fso-nhieu');
        expect(o.textContent).toContain('Quy tắc: nhiều danh từ một âm tiết thêm -e.');
        expect(o.textContent).not.toContain('Việc cần làm');
        expect(o.textContent).toContain('1/3 từ');
        expect(screen.getByRole('link', { name: /Thêm -n/ })).toBeTruthy();
        expect(lienKet('Ôn trộn tất cả')).toBe('/bai-tap/lam?bo=pl-e%2Cpl-n&n=25&ve=%2Fso-nhieu');
        expect(lienKet('Bài lý thuyết')).toBe('/ngu-phap/g-A1-23');
    });
});

describe('Bảng động từ', () => {
    it('đợt 12: dòng mở rộng có câu ví dụ, ghi chú, mẫu giới từ khi API có; không có thì không hiện; chỉ có phần thêm vẫn mở được', async () => {
        const co = {
            ...DONG_TU[1],
            example: { de: 'Ich backe einen Kuchen.', en: 'I bake a cake.' },
            note: 'Strong verb in older German.',
            patterns: [{ pattern: 'backen für + Akk', meaning: 'bake for someone', example: 'Ich backe für dich.' }],
        };
        const chiThem = { ...DONG_TU[0], infinitive: 'warten', conjugation: null, example: null, note: null, patterns: [{ pattern: 'warten auf + Akk' }] };
        giaApi({ 'GET /api/v1/dong-tu': () => ({ json: { data: [co, DONG_TU[0], chiThem], meta: { page: 1, per_page: 80, total: 3, pages: 1 } } }) });
        renderApp('/dong-tu');

        fireEvent.click(await screen.findByRole('button', { name: /backen/ }));
        const them = document.querySelector<HTMLElement>('[data-them-dong-tu]')!;
        expect(within(them).getByRole('button', { name: 'Nghe: Ich backe einen Kuchen.' })).toBeTruthy();
        expect(within(them).getByText('Ich backe einen Kuchen.').getAttribute('lang')).toBe('de');
        expect(within(them).getByText('I bake a cake.').getAttribute('lang')).toBe('en');
        expect(within(them).getByText('Strong verb in older German.')).toBeTruthy();
        expect(within(them).getByText('backen für + Akk').getAttribute('lang')).toBe('de');
        expect(within(them).getByText('Ich backe für dich.')).toBeTruthy();
        expect(within(them).getByRole('list', { name: 'Mẫu câu' })).toBeTruthy();

        // anrufen: không bảng chia, không ví dụ; mở ra vẫn có dạng du (bảng chỉ có er, Präteritum, Perfekt)
        fireEvent.click(screen.getByRole('button', { name: /anrufen/ }));
        const du = document.querySelector<HTMLElement>('[data-them-dong-tu]')!;
        expect(du.textContent).toBe('du rufst an');

        fireEvent.click(screen.getByRole('button', { name: /warten/ }));
        const chi = document.querySelector<HTMLElement>('[data-them-dong-tu]')!;
        expect(within(chi).getByText('warten auf + Akk')).toBeTruthy();
        expect(chi.querySelector('[data-vi-du]')).toBeNull();
        expect(screen.queryByRole('table', { name: /warten/ })).toBeNull();
        // Mỗi lúc một động từ mở
        expect(screen.getAllByRole('button', { expanded: true })).toHaveLength(1);
    });

    it('câu ví dụ có bản dịch hai tiếng: chỉ hiện tiếng đang bật; ghi chú và nghĩa của mẫu tiếng Việt có lang vi', async () => {
        const co = {
            ...DONG_TU[1],
            example: { de: 'Ich backe einen Kuchen.', en: 'I bake a cake.', vi: 'Tôi nướng một cái bánh.' },
            note: 'Động từ mạnh trong tiếng Đức cũ.',
            patterns: [{ pattern: 'backen für + Akk', meaning: 'nướng bánh cho ai' }],
        };
        giaApi({ 'GET /api/v1/dong-tu': () => ({ json: { data: [co], meta: { page: 1, per_page: 80, total: 1, pages: 1 } } }) });
        renderApp('/dong-tu');
        fireEvent.click(await screen.findByRole('button', { name: /backen/ }));
        const them = document.querySelector<HTMLElement>('[data-them-dong-tu]')!;
        expect(within(them).getByText('Tôi nướng một cái bánh.').getAttribute('lang')).toBe('vi');
        expect(within(them).queryByText('I bake a cake.')).toBeNull();
        expect(within(them).getByText('Động từ mạnh trong tiếng Đức cũ.').getAttribute('lang')).toBe('vi');
        expect(within(them).getByText(/nướng bánh cho ai/).getAttribute('lang')).toBe('vi');
    });

    it('đợt 27i: máy chủ mở sẵn trình độ đang học; đổi cấp bằng phiếu; tìm thì tìm mọi cấp và nói cấp của từng động từ; tiền tố có màu ở mọi dạng', async () => {
        const levels = [{ level: 1, total: 276 }, { level: 2, total: 353 }];
        const goi = giaApi({
            'GET /api/v1/dong-tu': (_b, u) => ({
                json: { data: u.searchParams.has('q') ? DONG_TU : [DONG_TU[0]], meta: { page: 1, per_page: 80, total: 1, pages: 1, open: 1, current: { level: 1, chapter: 'K01' }, levels } },
            }),
        });
        renderApp('/dong-tu');
        const dong = await screen.findByRole('rowheader', { name: 'anrufen, tách' });
        expect(goi.at(-1)?.url).toBe('/api/v1/dong-tu?cap=dang-hoc');
        const hang = dong.closest('tr')!;
        expect([...hang.querySelectorAll('[data-tien-to]')].map((x) => x.textContent)).toEqual(['an', 'an', 'an', 'an']);
        expect(within(hang).queryByText('A1')).toBeNull();
        expect(lienKet('Luyện chia động từ')).toBe('/bai-tap/chia-dong-tu?cap=1');

        fireEvent.click(screen.getByRole('button', { name: 'A1, đổi trình độ' }));
        const phieu = within(screen.getByRole('dialog', { name: 'Trình độ' }));
        expect(phieu.getAllByRole('button', { name: /^A\d/ }).map((b) => b.textContent)).toEqual(['A1Đang học', 'A2353 động từ']);
        fireEvent.click(phieu.getByRole('button', { name: /^A2/ }));
        await waitFor(() => expect(goi.at(-1)?.url).toBe('/api/v1/dong-tu?cap=2'));
        expect(where()).toBe('/dong-tu?cap=A2');

        fireEvent.change(screen.getAllByRole('searchbox', { name: 'Tìm động từ hoặc nghĩa' })[0], { target: { value: 'an' } });
        await waitFor(() => expect(goi.at(-1)?.url).toBe('/api/v1/dong-tu?q=an'));
        expect((await screen.findByRole('rowheader', { name: /backen/ })).closest('tr')!.textContent).toContain('A2');
        expect(screen.getByRole('button', { name: 'A2, đổi trình độ' }).className).toContain('invisible');
    });

    it('danh sách; mở bảng chia; tìm, lọc động từ tách; hiện thêm trang sau', async () => {
        const goi = giaApi({
            'GET /api/v1/dong-tu': (_b, u) => {
                const trang = Number(u.searchParams.get('trang') ?? '1');
                const ds = u.searchParams.get('tach') === '1' ? [DONG_TU[0]] : trang === 2 ? [DONG_TU[1]] : [DONG_TU[0]];
                return { json: { data: ds, meta: { page: trang, per_page: 80, total: u.searchParams.get('tach') === '1' ? 1 : 2, pages: 2 } } };
            },
        });
        renderApp('/dong-tu');

        expect(await screen.findByText('2 động từ')).toBeTruthy();
        expect(screen.getByRole('rowheader', { name: /anrufen/ }).textContent).toContain('tách');
        const prat = within(screen.getByRole('rowheader', { name: /anrufen/ }).closest('tr')!).getAllByRole('cell')[2];
        expect([prat.textContent, prat.querySelector('[lang]')?.getAttribute('lang')]).toEqual(['rief an', 'de']);
        fireEvent.click(screen.getByRole('button', { name: 'Hiện thêm (1)' }));
        const mo = await screen.findByRole('button', { name: /backen/ });
        expect(screen.queryByRole('button', { name: /Hiện thêm/ })).toBeNull();

        expect(mo.getAttribute('aria-expanded')).toBe('false');
        fireEvent.click(mo);
        expect(mo.getAttribute('aria-expanded')).toBe('true');
        const bang = screen.getByRole('table', { name: 'Bảng chia của backen' });
        expect(within(bang).getAllByRole('columnheader').map((c) => c.textContent)).toEqual(['Präsens', 'Präteritum', 'Perfekt']);
        expect(within(bang).getByRole('row', { name: /er \/ sie \/ es/ }).textContent).toBe('er / sie / esbacktbacktehat gebacken');
        expect(screen.getByText('back! · backt! · backen Sie!').getAttribute('lang')).toBe('de');
        expect(lienKet('Xem thẻ từ')).toBe('/tu/4');

        fireEvent.click(screen.getByRole('button', { name: 'Động từ tách' }));
        await waitFor(() => expect(where()).toBe('/dong-tu?tach=1'));
        expect(await screen.findByText('1 động từ')).toBeTruthy();

        fireEvent.change(screen.getAllByRole('searchbox', { name: 'Tìm động từ hoặc nghĩa' })[0], { target: { value: 'gọi' } });
        await waitFor(() => expect(goi.some((g) => g.url === `/api/v1/dong-tu?q=${encodeURIComponent('gọi')}&tach=1`)).toBe(true));
        // Không cấp nào đủ động từ để mở sẵn: đang xem mọi cấp, luyện chia cũng mọi cấp
        expect(lienKet('Luyện chia động từ')).toBe('/bai-tap/chia-dong-tu?cap=tat-ca&tach=1');
    });
});

describe('Làm bài: chấm ngay từng câu', () => {
    function moBo(path = '/bai-tap/lam?bo=bt-LB3&n=20', cau = CAU_LB3, ketQua = () => nhanKetQua()) {
        const goi = giaApi({
            'GET /api/v1/bai-tap/phien': () => ({ json: { data: cau } }),
            'POST /api/v1/bai-tap/ket-qua': ketQua,
            'GET /api/v1/bai-tap': () => ({ json: { data: DS_BAI_TAP } }),
        });
        renderApp(path);
        return goi;
    }

    it('4 dạng câu, câu sai quay lại để luyện, tổng kết đúng số; gửi lần trả lời đầu của từng câu; làm lại câu sai', async () => {
        const goi = moBo();

        // Trắc nghiệm: phím 2 chọn "Der" (đúng)
        expect(await screen.findByRole('group', { name: 'Các đáp án' })).toBeTruthy();
        expect(screen.getByText('Chọn đáp án đúng')).toBeTruthy();
        expect(goi.find((g) => g.url.startsWith('/api/v1/bai-tap/phien'))?.url).toBe('/api/v1/bai-tap/phien?bo=bt-LB3&n=20');
        key('2');
        expect(bao()).toContain('Đúng');
        expect(screen.getByText('Tisch là giống đực: der Tisch.')).toBeTruthy();
        key('Enter');

        // Điền, phân biệt hoa thường: "das" chỉ đúng chữ
        const o = await screen.findByRole('textbox', { name: 'Câu trả lời' });
        fireEvent.change(o, { target: { value: 'das' } });
        fireEvent.keyDown(o, { key: 'Enter' });
        expect(bao()).toContain('Đúng từ rồi, chú ý chữ hoa và ä, ö, ü, ß');
        key('Enter');

        // Sắp xếp: bấm từ theo thứ tự; bấm lại để bỏ ra
        fireEvent.click(await screen.findByRole('button', { name: 'Thêm “spielt” vào câu' }));
        fireEvent.click(screen.getByRole('button', { name: 'Bỏ “spielt” khỏi câu' }));
        for (const tu of ['Das Kind', 'spielt', 'im Garten']) fireEvent.click(screen.getByRole('button', { name: `Thêm “${tu}” vào câu` }));
        fireEvent.click(screen.getByRole('button', { name: /Kiểm tra/ }));
        expect(bao()).toContain('Đúng');
        key('Enter');

        // Sửa lỗi: ô có sẵn câu sai; để nguyên là sai, câu quay lại sau (ôn lại) rồi sửa đúng
        const sua = await screen.findByRole('textbox', { name: 'Câu trả lời' });
        expect((sua as HTMLInputElement).value).toBe('Das Frau heißt Anna.');
        fireEvent.keyDown(sua, { key: 'Enter' });
        expect(bao()).toContain('Chưa đúng');
        expect(screen.getByText('Die Frau heißt Anna')).toBeTruthy();
        key('Enter');
        expect(await screen.findByText('Ôn lại')).toBeTruthy();
        const lai = screen.getByRole('textbox', { name: 'Câu trả lời' });
        fireEvent.change(lai, { target: { value: 'Die Frau heißt Anna.' } });
        fireEvent.keyDown(lai, { key: 'Enter' });
        key('Enter');

        expect(await screen.findByRole('heading', { level: 1, name: 'Bạn làm đúng ngay lần đầu 2/4 câu.' })).toBeTruthy();
        expect(await screen.findByText('+10 xu')).toBeTruthy();
        const canOn = screen.getByRole('region', { name: 'Cần ôn lại' });
        expect(within(canOn).getAllByRole('listitem')).toHaveLength(2);
        const gui = ketQuaGui(goi);
        expect(gui).toHaveLength(1);
        expect(gui[0]).toMatchObject({ mode: 'set', grading: 'instant', set: 'bt-LB3' });
        expect(gui[0].items).toEqual([
            { id: 101, answer: 'Der' },
            { id: 102, answer: 'das' },
            { id: 103, answer: 'Das Kind spielt im Garten' },
            { id: 104, answer: 'Das Frau heißt Anna.' },
        ]);
        expect(gui[0].uid).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);
        expect(gui[0].finished_at_ms).toBeGreaterThanOrEqual(gui[0].started_at_ms);

        // Làm lại 2 câu sai: lượt mới, mã mới
        fireEvent.click(screen.getByRole('button', { name: 'Làm lại 2 câu sai' }));
        expect(await screen.findByText('0/2')).toBeTruthy();
    });

    it('Xem đáp án là sai; Esc thoát về trang trước; mất mạng thì kết quả nằm chờ trên máy', async () => {
        const goi = giaApi({ 'GET /api/v1/bai-tap/phien': () => ({ json: { data: [CAU_LB3[1]] } }), 'GET /api/v1/bai-tap': () => ({ json: { data: DS_BAI_TAP } }) });
        renderApp('/bai-tap/lam?bo=bt-LB3&n=3&ve=/ngu-phap/g-A1-22');
        fireEvent.click(await screen.findByRole('button', { name: 'Xem đáp án' }));
        expect(bao()).toContain('Chưa đúng');
        key('Enter');
        // Câu sai quay lại một lần
        fireEvent.click(await screen.findByRole('button', { name: 'Xem đáp án' }));
        globalThis.fetch = (() => Promise.reject(new TypeError('Failed to fetch'))) as typeof fetch;
        key('Enter');

        expect(await screen.findByText('Chưa gửi được kết quả vì mất mạng, sẽ tự gửi khi có mạng.')).toBeTruthy();
        expect(JSON.parse(window.localStorage.getItem(CHO_KET_QUA) ?? '[]')[0].items).toEqual([{ id: 102, answer: '' }]);
        expect(goi.filter((g) => g.method === 'POST')).toHaveLength(0);

        fireEvent.click(screen.getByRole('link', { name: 'Quay lại' }));
        expect(where()).toBe('/ngu-phap/g-A1-22');
    });

    it('Esc thoát; đường quay lại ngoài app thì về Bài tập; không có câu thì báo', async () => {
        moBo('/bai-tap/lam?n=15&ve=//evil.example');
        await screen.findByRole('group', { name: 'Các đáp án' });
        key('Escape');
        expect(where()).toBe('/bai-tap');

        giaApi({ 'GET /api/v1/bai-tap/phien': () => ({ json: { data: [] } }) });
        renderApp('/bai-tap/lam?on=1&n=15');
        expect(await screen.findByRole('heading', { level: 1, name: 'Chưa có câu nào cần ôn lại.' })).toBeTruthy();
    });

    it('30/12 trả lời xong thì nghe được cả câu đúng, bằng nút hay phím P; chưa trả lời thì không có nút và phím P không đọc', async () => {
        const giong = fakeSpeech();
        moBo('/bai-tap/lam?bo=bt-LB3&n=20', [CAU_LB3[0]]);
        await screen.findByRole('group', { name: 'Các đáp án' });
        expect(screen.queryByRole('button', { name: /^Nghe câu đúng/ })).toBeNull();
        key('p', { code: 'KeyP' });
        expect(giong.spoken).toHaveLength(0);

        key('1');
        fireEvent.click(await screen.findByRole('button', { name: /^Nghe câu đúng/ }));
        await waitFor(() => expect(giong.spoken.map((u) => u.text)).toEqual(['Der Tisch ist neu.']));
        giong.finish();
        key('p', { code: 'KeyP' });
        await waitFor(() => expect(giong.spoken).toHaveLength(2));
        expect(giong.spoken[1].text).toBe('Der Tisch ist neu.');
        vi.unstubAllGlobals();
    });

    it.each([
        ['Ngày mai chúng tôi đi thư viện.', 'Dịch sang tiếng Đức'],
        ['We should clarify what happens.', 'Dịch sang tiếng Đức'],
        ['Wir machen um zwölf Uhr Pause.', 'Viết câu trả lời'],
        ['____ Buch ist interessant.', 'Điền vào chỗ trống'],
    ])('30/12 lời dặn theo đề: "%s" là %s', async (prompt, nhan) => {
        moBo('/bai-tap/lam?bo=bt-LB3&n=20', [{ ...CAU_LB3[1], prompt, label: null }]);
        expect(await screen.findByText(nhan)).toBeTruthy();
        if (!prompt.includes('_')) expect(screen.queryByText('Điền vào chỗ trống')).toBeNull();
    });

    it('Luyện nhanh và Ôn câu sai gửi đúng loại lượt; Số nhiều là loại riêng', async () => {
        const goi = moBo('/bai-tap/lam?n=15&cap=1', [CAU_LB3[0]]);
        await screen.findByRole('group', { name: 'Các đáp án' });
        expect(goi[0].url).toBe('/api/v1/bai-tap/phien?cap=1&n=15');
        key('2');
        key('Enter');
        await waitFor(() => expect(ketQuaGui(goi)).toHaveLength(1));
        expect(ketQuaGui(goi)[0]).toMatchObject({ mode: 'quick', set: null });

        const goi2 = moBo('/bai-tap/lam?bo=pl-e%2Cpl-n&n=25', [CAU_LB3[0]]);
        await screen.findAllByRole('group', { name: 'Các đáp án' });
        key('2');
        key('Enter');
        await waitFor(() => expect(ketQuaGui(goi2)).toHaveLength(1));
        expect(ketQuaGui(goi2)[0]).toMatchObject({ mode: 'plural', set: null });
    });
});

describe('Làm cả phiếu rồi chấm', () => {
    it('Enter sang câu sau, từ cho sẵn, Ctrl+Enter hỏi lại khi còn câu chưa làm, chấm và gửi, ghi nhớ, làm lại câu sai', async () => {
        const goi = giaApi({
            'GET /api/v1/bai-tap/phien': () => ({ json: { data: CAU_PHIEU } }),
            'POST /api/v1/bai-tap/ket-qua': () => nhanKetQua({ coins: 5, correct: 1, total: 3 }),
        });
        renderApp('/bai-tap/lam?bo=dx-g1-1A&n=3&thu-tu=1&cham=phieu');

        expect(await screen.findByRole('heading', { level: 1, name: 'Điền der / die / das' })).toBeTruthy();
        expect(goi[0].url).toBe('/api/v1/bai-tap/phien?bo=dx-g1-1A&n=3&thu_tu=1');
        expect(screen.getByText('Chương 1 · Artikel & Genus · 1A')).toBeTruthy();
        expect(screen.getByText('Điền der, die hoặc das.')).toBeTruthy();
        expect(screen.getByText('Đã làm 0 / 3')).toBeTruthy();

        // Một chỗ trống: ô nằm ngay trong câu; Enter sang ô sau
        const o1 = screen.getByRole('textbox', { name: 'Câu 1' });
        expect(o1.closest('p')?.textContent).toContain('Hier ist');
        fireEvent.change(o1, { target: { value: 'die' } });
        fireEvent.keyDown(o1, { key: 'Enter' });
        expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Câu 2' }));
        fireEvent.click(within(screen.getByRole('group', { name: 'Từ cho sẵn' })).getByRole('button', { name: 'Familie' }));
        expect(screen.getByText('Đã làm 2 / 3')).toBeTruthy();

        key('Enter', { ctrlKey: true });
        expect(screen.getByRole('alert').textContent).toBe('Còn 1 câu chưa làm. Bạn vẫn muốn chấm?');
        fireEvent.click(screen.getByRole('button', { name: 'Làm tiếp' }));
        fireEvent.click(within(screen.getByRole('group', { name: 'Câu 3' })).getByRole('button', { name: 'Die' }));
        fireEvent.click(within(screen.getByRole('group', { name: 'Câu 3' })).getByRole('button', { name: 'Die' }));
        expect(screen.getByText('Đã làm 2 / 3')).toBeTruthy();
        key('Enter', { ctrlKey: true });
        fireEvent.click(screen.getByRole('button', { name: 'Vẫn chấm' }));

        expect(await screen.findByText('Đúng 1/3 câu.', { selector: 'p' })).toBeTruthy();
        expect(screen.getByText('2 câu cần xem lại.')).toBeTruthy();
        expect(screen.getByText('Chưa làm')).toBeTruthy();
        expect(screen.getByText('Mạo từ xác định ở Nominativ: der, die, das.')).toBeTruthy();
        expect(await screen.findByText('+5 xu')).toBeTruthy();
        const gui = ketQuaGui(goi);
        expect(gui[0]).toMatchObject({ mode: 'set', grading: 'sheet', set: 'dx-g1-1A' });
        expect(gui[0].items).toEqual([
            { id: 201, answer: 'die' },
            { id: 202, answer: 'Familie' },
            { id: 203, answer: '' },
        ]);

        fireEvent.click(screen.getByRole('button', { name: 'Làm lại 2 câu sai' }));
        expect(await screen.findByText('Đã làm 0 / 2')).toBeTruthy();
    });
});

describe('Điền câu và Chia động từ', () => {
    it('Điền câu: mỗi câu trả lời lần đầu là một lượt chấm thẻ chế độ cloze (Tốt, Khó hay Quên); câu đầy đủ kèm bản dịch', async () => {
        const goi = giaApi({
            'GET /api/v1/bai-tap/dien-cau': () => ({ json: { data: THE_DIEN_CAU } }),
            'POST /api/v1/hoc/luot-cham': (body) => {
                const n = (body as { reviews: unknown[] }).reviews.length;
                return { json: { data: { received: n, duplicates: 0, skipped: [], coins: 10 * n, too_fast: 0, cards: [], today: { reviewed: n, goal: 20, coins: 0, streak: 1 } } } };
            },
        });
        renderApp('/bai-tap/dien-cau?cap=1');
        const o = await screen.findByRole('textbox', { name: 'Câu trả lời' });
        expect(goi[0].url).toBe('/api/v1/bai-tap/dien-cau?cap=1');
        expect(screen.getByText('Bánh mì · bánh ngọt')).toBeTruthy();
        expect(screen.getByText('bánh mì')).toBeTruthy();

        // Danh từ viết thường: đúng chữ (Khó); hiện câu đầy đủ và bản dịch
        fireEvent.change(o, { target: { value: 'brot' } });
        fireEvent.keyDown(o, { key: 'Enter' });
        expect(bao()).toContain('Đúng từ');
        expect(screen.getByText('Das Brot ist noch frisch.')).toBeTruthy();
        expect(screen.getByText('Bánh mì vẫn còn tươi.')).toBeTruthy();
        key('Enter');

        const o2 = await screen.findByRole('textbox', { name: 'Câu trả lời' });
        fireEvent.change(o2, { target: { value: 'zählt' } });
        fireEvent.keyDown(o2, { key: 'Enter' });
        expect(bao()).toContain('Đúng');
        key('Enter');

        expect(await screen.findByRole('heading', { level: 1, name: 'Bạn làm đúng ngay lần đầu 1/2 câu.' })).toBeTruthy();
        expect(screen.getByText('Kết quả được tính vào mức ghi nhớ của từng thẻ.')).toBeTruthy();
        expect(await screen.findByText('+20 xu')).toBeTruthy();
        const luot = goi.filter((g) => g.url === '/api/v1/hoc/luot-cham').flatMap((g) => (g.body as { reviews: LuotCham[] }).reviews);
        expect(luot.map((l) => [l.card_id, l.rating, l.mode, l.session_id])).toEqual([
            [2, 1, 'cloze', null],
            [9, 2, 'cloze', null],
        ]);
        expect(goi.some((g) => g.url === '/api/v1/bai-tap/ket-qua')).toBe(false);
    });

    it('Chia động từ: hỏi một dạng, nghe động từ sau khi trả lời; gửi theo mã câu, loại lượt chia động từ', async () => {
        const goi = giaApi({
            'GET /api/v1/dong-tu/luyen': () => ({ json: { data: CAU_DONG_TU } }),
            'POST /api/v1/bai-tap/ket-qua': () => nhanKetQua({ coins: 10, correct: 1, total: 2 }),
        });
        renderApp('/bai-tap/chia-dong-tu?tach=1');
        const o = await screen.findByRole('textbox', { name: 'Câu trả lời' });
        // Đợt 27i: không nói cấp thì máy chủ lấy trình độ đang học
        expect(goi[0].url).toBe('/api/v1/dong-tu/luyen?cap=dang-hoc&tach=1');
        expect(screen.getByText('lesen → du')).toBeTruthy();
        expect(screen.getByText('đọc')).toBeTruthy();

        fireEvent.change(o, { target: { value: 'liest' } });
        fireEvent.keyDown(o, { key: 'Enter' });
        expect(bao()).toContain('Đúng');
        expect(screen.getByRole('button', { name: /Phát âm/ })).toBeTruthy();
        expect(screen.getByText('liest · liest · las · hat gelesen')).toBeTruthy();
        key('Enter');

        const o2 = await screen.findByRole('textbox', { name: 'Câu trả lời' });
        fireEvent.change(o2, { target: { value: 'rief' } });
        fireEvent.keyDown(o2, { key: 'Enter' });
        expect(bao()).toContain('Chưa đúng');
        key('Enter');
        const o3 = await screen.findByRole('textbox', { name: 'Câu trả lời' });
        expect(screen.getByText('Ôn lại')).toBeTruthy();
        fireEvent.change(o3, { target: { value: 'rief an' } });
        fireEvent.keyDown(o3, { key: 'Enter' });
        key('Enter');

        expect(await screen.findByRole('heading', { level: 1, name: 'Bạn làm đúng ngay lần đầu 1/2 câu.' })).toBeTruthy();
        // Đợt 12: tổng kết có ảnh ăn mừng (bản thường vì còn câu sai), ba ô số liệu, nút Đóng tới trang về; không thanh trên
        expect((document.querySelector('[data-mung]') as HTMLElement).dataset.mung).toBe('thuong');
        expect(document.querySelector('[data-mung] img')?.getAttribute('src')).toBe('/anh/bia/dinh-nui-600.jpg');
        expect(screen.getByText('1 câu đúng')).toBeTruthy();
        expect(screen.getByText('1 câu cần ôn')).toBeTruthy();
        expect(screen.getByText('2 câu đã làm')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Thoát (Esc)' }).getAttribute('href')).toBe('/bai-tap');
        expect(screen.queryByRole('progressbar')).toBeNull();
        const gui = ketQuaGui(goi);
        expect(gui).toHaveLength(1);
        expect(gui[0]).toMatchObject({ mode: 'conjugate', grading: 'instant', set: null });
        expect(gui[0].items).toEqual([
            { sig: 'v:lesen:du', answer: 'liest' },
            { sig: 'v:anrufen:prat', answer: 'rief' },
        ]);
    });
});
