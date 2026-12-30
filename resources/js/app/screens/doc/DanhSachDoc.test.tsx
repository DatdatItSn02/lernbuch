// Danh sách bài đọc (G5 tuần 5, giao diện đợt 27i) và mọi luật chung của trang danh sách kỹ năng (components/thuVien).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { giaNoiDung } from '../../../test/noiDungGia';
import { renderApp } from '../../../test/render';

const bai = (id: number, title: string, doi = {}) => ({ id, title, kind: 'story', level: 'A1', words: 68, questions: 3, read: false, quiz: null, ...doi });
const ds = (data: unknown[], current: unknown = null) => () => ({ json: { data, meta: { current } } });
const where = () => screen.getByTestId('duong-dan').textContent;
const vung = () => screen.findByRole('region', { name: 'Bài đọc' });
/** Tên các bài đang hiện trong danh sách. */
const ten = async () => within(await vung()).queryAllByRole('link').map((a) => a.querySelector('[lang="de"]')?.textContent);
const nutCap = (cap: string) => screen.getByRole('button', { name: `${cap}, đổi trình độ` });
async function chonCap(cu: string, moi: string) {
    fireEvent.click(nutCap(cu));
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Trình độ' })).getByRole('button', { name: new RegExp(`^${moi}`) }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}

const HAI_CAP = [bai(1, 'Im Supermarkt', { read: true }), bai(2, 'Im Park'), bai(3, 'Neue Fahrradwege', { level: 'A2' }), bai(4, 'Der Umzug', { level: 'A2' })];

describe('Bài đọc: danh sách', () => {
    it('đầu trang có nút về Kỹ năng; dòng có tên tiếng Đức, kết quả, và cấp, kiểu, số từ cho trình đọc', async () => {
        giaNoiDung({
            'GET /api/v1/doc': ds([bai(1, 'Im Supermarkt', { read: true, quiz: { correct: 2, total: 3 } }), bai(2, 'Ohne Fragen', { read: true, words: 1 }), bai(3, 'Neu')]),
        });
        renderApp('/doc');
        expect(await screen.findByRole('heading', { level: 1, name: 'Bài đọc' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Về Kỹ năng' }).getAttribute('href')).toBe('/bai-tap');
        const a = await screen.findByRole('link', { name: 'Im Supermarkt, A1 · Truyện · 68 từ, Câu hỏi: 2/3' });
        expect(a.getAttribute('href')).toBe('/doc/1');
        expect(a.getAttribute('title')).toBe('A1 · Truyện · 68 từ');
        const dong = a.closest('li')!;
        expect(dong.querySelector('[data-ket-qua="dat"]')?.textContent).toBe('2/3');
        // Đã đọc mà không có điểm: chỉ dấu tích, lời đọc nói rõ
        const doc = screen.getByRole('link', { name: 'Ohne Fragen, A1 · Truyện · 1 từ, Đã đọc' }).closest('li')!;
        expect(doc.querySelector('[data-ket-qua]')).toBeNull();
        expect(doc.querySelector('.lucide-check')).toBeTruthy();
    });

    it('khối đầu: bài đầu tiên chưa đọc và nút chính; thanh tiến độ của cả cấp', async () => {
        giaNoiDung({ 'GET /api/v1/doc': ds([bai(1, 'Im Supermarkt', { read: true }), bai(2, 'Zu', { locked: true }), bai(3, 'Im Park'), bai(4, 'Am See')]) });
        renderApp('/doc');
        const nut = await screen.findByRole('link', { name: 'Đọc bài này: Im Park' });
        expect(nut.getAttribute('href')).toBe('/doc/3');
        expect(screen.getByRole('heading', { level: 2, name: 'Im Park' }).getAttribute('lang')).toBe('de');
        expect(screen.getByRole('img', { name: 'Đã làm 1/4 bài' })).toBeTruthy();
        expect(screen.getByRole('link', { name: /^Zu, .*Thuộc gói Premium$/ })).toBeTruthy();
    });

    it('khối đầu cho đọc thử vài câu mở đầu; bài không có đoạn mở đầu thì chỉ có tên và nút', async () => {
        giaNoiDung({ 'GET /api/v1/doc': ds([bai(1, 'Im Park', { code: 'lesen-a1-01', teaser: 'Heute scheint die Sonne.' })]) });
        const { unmount } = renderApp('/doc');
        const thu = await screen.findByText('Heute scheint die Sonne.');
        expect(thu.getAttribute('lang')).toBe('de');
        unmount();
        giaNoiDung({ 'GET /api/v1/doc': ds([bai(1, 'Im Park', { code: null, teaser: '' })]) });
        renderApp('/doc');
        await screen.findByRole('link', { name: 'Đọc bài này: Im Park' });
        expect(document.querySelector('[data-doc-thu]')).toBeNull();
        // Bài chưa có ảnh riêng: ô có số thứ tự thay cho ảnh
        expect(within(await vung()).getByRole('listitem').querySelector('[data-bia="soc"]')?.textContent).toBe('1');
    });

    it('mở sẵn trình độ đang học theo lộ trình; danh sách không có cấp đó thì cấp gần nhất phía dưới', async () => {
        giaNoiDung({ 'GET /api/v1/doc': ds(HAI_CAP, { level: 2, chapter: 'K14' }) });
        const { unmount } = renderApp('/doc');
        expect(await ten()).toEqual(['Neue Fahrradwege', 'Der Umzug']);
        fireEvent.click(nutCap('A2'));
        const phieu = screen.getByRole('dialog', { name: 'Trình độ' });
        expect(within(phieu).getByRole('button', { name: /^A2/ }).textContent).toBe('A2Đang học');
        expect(within(phieu).getByRole('button', { name: /^A1/ }).textContent).toBe('A12 bài');
        unmount();

        giaNoiDung({ 'GET /api/v1/doc': ds(HAI_CAP, { level: 5, chapter: null }) });
        renderApp('/doc');
        expect(await ten()).toEqual(['Neue Fahrradwege', 'Der Umzug']);
    });

    it('đổi cấp trong phiếu: lên địa chỉ, về cấp mở sẵn thì bỏ tham số; Mọi cấp chia theo cấp; không lưu', async () => {
        giaNoiDung({ 'GET /api/v1/doc': ds([...HAI_CAP, bai(5, 'Ohne Stufe', { level: null })]) });
        renderApp('/doc');
        expect(await ten()).toEqual(['Im Supermarkt', 'Im Park']);
        await chonCap('A1', 'A2');
        expect(where()).toBe('/doc?cap=A2');
        expect(await ten()).toEqual(['Neue Fahrradwege', 'Der Umzug']);
        await chonCap('A2', 'Mọi trình độ');
        expect(where()).toBe('/doc?cap=tat-ca');
        expect(await ten()).toEqual(['Im Supermarkt', 'Im Park', 'Neue Fahrradwege', 'Der Umzug', 'Ohne Stufe']);
        expect(within(await vung()).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['A1', 'A2', 'Khác']);
        await chonCap('Mọi trình độ', 'A1');
        expect(where()).toBe('/doc');
    });

    it('chỉ một cấp thì không có nút trình độ và hiện mọi bài, kể cả bài không ghi cấp', async () => {
        giaNoiDung({ 'GET /api/v1/doc': ds([bai(1, 'Im Supermarkt'), bai(2, 'Ohne Stufe', { level: null })]) });
        renderApp('/doc');
        expect(await ten()).toEqual(['Im Supermarkt', 'Ohne Stufe']);
        expect(screen.queryByRole('button', { name: /đổi trình độ/ })).toBeNull();
    });

    it('làm hết một cấp: khối đầu mời sang cấp kế; hết cả bài mở được thì mời xem gói', async () => {
        const xong = HAI_CAP.map((b) => ({ ...b, read: b.level === 'A1' }));
        giaNoiDung({ 'GET /api/v1/doc': ds(xong) });
        const { unmount } = renderApp('/doc');
        expect(await screen.findByText('Bạn đã làm hết bài A1.')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Sang A2' }));
        expect(await screen.findByRole('link', { name: 'Đọc bài này: Neue Fahrradwege' })).toBeTruthy();
        unmount();

        giaNoiDung({ 'GET /api/v1/doc': ds([bai(1, 'Im Supermarkt', { read: true }), bai(2, 'Zu', { locked: true })]) });
        renderApp('/doc');
        expect(await screen.findByText('Các bài còn lại thuộc gói Premium.')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Xem gói Premium' }).getAttribute('href')).toBe('/goi');
    });

    it('có cả truyện và tin thì có hàng lọc kiểu, số thứ tự giữ nguyên; chỉ một kiểu thì không', async () => {
        giaNoiDung({ 'GET /api/v1/doc': ds([bai(1, 'Im Supermarkt'), bai(2, 'Neue Fahrradwege', { kind: 'news' })]) });
        const { unmount } = renderApp('/doc');
        fireEvent.click(await screen.findByRole('radio', { name: 'Tin' }));
        expect(await ten()).toEqual(['Neue Fahrradwege']);
        expect(within(await vung()).getByRole('listitem').textContent).toMatch(/^2/);
        fireEvent.click(screen.getByRole('radio', { name: 'Tất cả dạng câu hỏi' }));
        expect(await ten()).toHaveLength(2);
        unmount();

        giaNoiDung({ 'GET /api/v1/doc': ds([bai(1, 'Im Supermarkt'), bai(2, 'Zwei')]) });
        renderApp('/doc');
        await ten();
        expect(screen.queryByRole('radio', { name: 'Tin' })).toBeNull();
    });

    it('đang lọc mà sang cấp chỉ có truyện thì hàng lọc biến mất, không bài nào bị giấu', async () => {
        giaNoiDung({ 'GET /api/v1/doc': ds([bai(1, 'Im Supermarkt'), bai(2, 'Neue Fahrradwege', { kind: 'news' }), bai(3, 'Der Umzug', { level: 'A2' })]) });
        renderApp('/doc');
        fireEvent.click(await screen.findByRole('radio', { name: 'Tin' }));
        expect(await ten()).toEqual(['Neue Fahrradwege']);
        await chonCap('A1', 'A2');
        expect(await ten()).toEqual(['Der Umzug']);
        expect(screen.queryByRole('radio', { name: 'Tin' })).toBeNull();
    });

    it('mở một bài khi đang xem cấp khác: nút quay lại của bài về đúng cấp đó', async () => {
        const chiTiet = { ...bai(3, 'Neue Fahrradwege', { level: 'A2' }), intro: null, paragraphs: ['Hallo.'], source: null, source_url: null, questions: [] };
        giaNoiDung({ 'GET /api/v1/doc': ds(HAI_CAP), 'GET /api/v1/doc/3': () => ({ json: { data: chiTiet } }) });
        renderApp('/doc?cap=A2');
        fireEvent.click(await screen.findByRole('link', { name: /^Neue Fahrradwege/ }));
        expect(await screen.findByRole('heading', { level: 1, name: 'Neue Fahrradwege' })).toBeTruthy();
        const ve = screen.getByRole('link', { name: 'Về danh sách bài đọc' });
        expect(ve.getAttribute('href')).toBe('/doc?cap=A2');
        fireEvent.click(ve);
        expect(await ten()).toEqual(['Neue Fahrradwege', 'Der Umzug']);
        expect(where()).toBe('/doc?cap=A2');
    });

    it('thư viện trống có câu báo; tải lỗi có nút Thử lại', async () => {
        giaNoiDung({ 'GET /api/v1/doc': ds([]) });
        const { unmount } = renderApp('/doc');
        expect(await screen.findByText('Chưa có bài đọc nào.')).toBeTruthy();
        unmount();

        giaNoiDung({ 'GET /api/v1/doc': () => ({ status: 503 }) });
        renderApp('/doc');
        expect(await screen.findByRole('button', { name: /Thử lại/ })).toBeTruthy();
    });

    it('mở từ một bài của lộ trình: nút về có chữ "Về bài đang học"', async () => {
        giaNoiDung({ 'GET /api/v1/doc': ds([bai(1, 'Im Supermarkt')]) });
        renderApp(`/doc?ve=${encodeURIComponent('/khoa-hoc/K01/S01/hoc?b=2')}`);
        expect((await screen.findByRole('link', { name: 'Về bài đang học' })).getAttribute('href')).toBe('/khoa-hoc/K01/S01/hoc?b=2');
        expect(screen.queryByRole('link', { name: 'Về Kỹ năng' })).toBeNull();
    });

    it('Kỹ năng có ô Bài đọc dẫn tới /doc', async () => {
        giaNoiDung({ 'GET /api/v1/doc': ds([]) });
        renderApp('/bai-tap');
        expect((await screen.findByRole('link', { name: 'Lesen Đọc' })).getAttribute('href')).toBe('/doc');
    });
});
