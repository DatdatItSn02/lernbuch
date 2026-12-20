// Giao diện L, đợt 5d: thư viện Đọc, Viết, Nói, Đề luyện, Nghe (ô lọc bo tròn, dòng bấm được, kết quả trong ô nhỏ).
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { giaNoiDung } from '../../test/noiDungGia';
import { renderApp } from '../../test/render';

const ds = (data: unknown[]) => () => ({ json: { data } });
const baiDoc = (id: number, title: string, doi = {}) => ({ id, title, kind: 'story', level: 'A1', words: 68, questions: 3, read: false, quiz: null, ...doi });
const deViet = (id: number, title: string, doi = {}) => ({ id, title, level: 'A1', min_words: 30, attempts: 0, last: null, ...doi });
const deNoi = (id: number, title: string, doi = {}) => ({ id, title, level: 'A1', max_seconds: 30, attempts: 0, last: null, ...doi });
const deLuyen = (id: number, title: string, doi = {}) => ({
    id,
    title,
    level: 'A1',
    minutes: 20,
    parts: 4,
    skills: ['read', 'listen', 'write', 'speak'],
    attempts: 0,
    best: null,
    doing: false,
    ...doi,
});
const baiNghe = (id: number, title: string, doi = {}) => ({ id, title, level: 'A1', kind: 'youtube', timed: true, segments: 3, passed: 0, own: false, ...doi });
const danhSachNghe = (data: Partial<{ library: unknown[]; mine: unknown[]; failed: unknown[] }> = {}, meta = {}) => () => ({
    json: { data: { library: [], mine: [], failed: [], ...data }, meta: { limit: 3, can_create: true, ...meta } },
});

const ketQua = (a: HTMLElement) => a.querySelector('[data-ket-qua]');

describe('thư viện ở giao diện L', () => {
    beforeEach(() => {
        document.documentElement.dataset.skin = 'l';
    });
    afterEach(() => {
        delete document.documentElement.dataset.skin;
    });

    it('Đọc: dòng bấm được, kết quả trong ô; lọc cấp và kiểu bằng ô bấm; quay lại "Luyện tập"', async () => {
        giaNoiDung({
            'GET /api/v1/doc': ds([
                baiDoc(1, 'Im Supermarkt', { quiz: { correct: 2, total: 3 }, read: true }),
                baiDoc(2, 'Neue Fahrradwege', { kind: 'news', level: 'A2' }),
                baiDoc(3, 'Ein Tag im Park', { read: true }),
            ]),
        });
        renderApp('/doc');
        const vung = await screen.findByRole('region', { name: 'Bài đọc' });
        const a = within(vung).getByRole('link', { name: /^Im Supermarkt/ });
        expect(a.getAttribute('href')).toBe('/doc/1');
        expect(ketQua(a)?.textContent).toBe('Câu hỏi: 2/3');
        expect(ketQua(within(vung).getByRole('link', { name: /^Neue Fahrradwege/ }))).toBeNull();
        expect(ketQua(within(vung).getByRole('link', { name: /^Ein Tag im Park/ }))?.textContent).toBe('Đã đọc');
        expect(screen.queryByRole('combobox')).toBeNull();
        expect(screen.getByRole('link', { name: 'Về Luyện tập' }).getAttribute('href')).toBe('/bai-tap');

        const ten = () => within(vung).queryAllByRole('link').map((x) => x.querySelector('[lang="de"]')?.textContent);
        const kieu = within(vung).getByRole('group', { name: 'Lọc theo kiểu' });
        const cap = within(vung).getByRole('group', { name: 'Lọc theo cấp' });
        fireEvent.click(within(kieu).getByRole('button', { name: 'Tin' }));
        expect(ten()).toEqual(['Neue Fahrradwege']);
        fireEvent.click(within(cap).getByRole('button', { name: 'A1' }));
        expect(ten()).toEqual([]);
        expect(within(vung).getByText('Không có bài nào khớp bộ lọc.')).toBeTruthy();
        fireEvent.click(within(kieu).getByRole('button', { name: 'Mọi kiểu' }));
        expect(ten()).toEqual(['Im Supermarkt', 'Ein Tag im Park']);
        expect(within(cap).getByRole('button', { name: 'A1' }).getAttribute('aria-pressed')).toBe('true');
    });

    it('Đọc: chỉ một cấp thì không có nhóm "Lọc theo cấp"', async () => {
        giaNoiDung({ 'GET /api/v1/doc': ds([baiDoc(1, 'Im Supermarkt'), baiDoc(2, 'Zwei')]) });
        renderApp('/doc');
        await screen.findByRole('link', { name: /^Im Supermarkt/ });
        expect(screen.queryByRole('group', { name: 'Lọc theo cấp' })).toBeNull();
        expect(screen.getByRole('group', { name: 'Lọc theo kiểu' })).toBeTruthy();
    });

    it('Viết: đề đã nộp có điểm trong ô; đề chưa nộp không có ô, không có chữ "Chưa nộp"; lọc cấp bằng ô bấm', async () => {
        giaNoiDung({ 'GET /api/v1/viet': ds([deViet(1, 'E-Mail: Einladung'), deViet(2, 'Meine Wohnung', { level: 'A2', attempts: 2, last: { score: 16, max: 20 } })]) });
        renderApp('/viet');
        const a = await screen.findByRole('link', { name: /^Meine Wohnung/ });
        expect(a.getAttribute('href')).toBe('/viet/2');
        expect(ketQua(a)?.textContent).toBe('16/20');
        expect(ketQua(screen.getByRole('link', { name: /^E-Mail: Einladung/ }))).toBeNull();
        expect(screen.queryByText(/Chưa nộp/)).toBeNull();
        fireEvent.click(within(screen.getByRole('group', { name: 'Lọc theo cấp' })).getByRole('button', { name: 'A2' }));
        expect(screen.queryByRole('link', { name: /^E-Mail/ })).toBeNull();
        expect(screen.getByRole('link', { name: /^Meine Wohnung/ })).toBeTruthy();
    });

    it('Nói: điểm trên 100 trong ô; không có chữ "Chưa nói"', async () => {
        giaNoiDung({ 'GET /api/v1/noi': ds([deNoi(1, 'Sich vorstellen', { attempts: 1, last: { overall: 78 } }), deNoi(2, 'Mein Wochenende')]) });
        renderApp('/noi');
        const a = await screen.findByRole('link', { name: /^Sich vorstellen/ });
        expect(a.getAttribute('href')).toBe('/noi/1');
        expect(ketQua(a)?.textContent).toBe('78/100');
        expect(ketQua(screen.getByRole('link', { name: /^Mein Wochenende/ }))).toBeNull();
        expect(screen.queryByText(/Chưa nói/)).toBeNull();
    });

    it('Đề luyện: đang làm và chưa đạt là "chua", đạt là "dat", chưa làm không có ô; đề khoá có dấu khoá', async () => {
        giaNoiDung({
            'GET /api/v1/de-luyen': ds([
                deLuyen(1, 'Test Eins'),
                deLuyen(2, 'Test Zwei', { doing: true }),
                deLuyen(3, 'Test Drei', { attempts: 2, best: { percent: 82, passed: true } }),
                deLuyen(4, 'Test Vier', { attempts: 1, best: { percent: 40, passed: false } }),
                deLuyen(5, 'Test Fünf', { locked: true }),
            ]),
        });
        renderApp('/de-luyen');
        const dong = async (ten: string) => screen.findByRole('link', { name: new RegExp(`^${ten}`) });
        expect(ketQua(await dong('Test Eins'))).toBeNull();
        const dang = ketQua(await dong('Test Zwei'));
        expect(dang?.textContent).toBe('Đang làm');
        expect(dang?.getAttribute('data-ket-qua')).toBe('chua');
        const dat = ketQua(await dong('Test Drei'));
        expect(dat?.textContent).toBe('82%');
        expect(dat?.getAttribute('data-ket-qua')).toBe('dat');
        expect(ketQua(await dong('Test Vier'))?.getAttribute('data-ket-qua')).toBe('chua');
        expect((await dong('Test Fünf')).textContent).toContain('Thuộc gói Premium');
        expect((await dong('Test Drei')).getAttribute('href')).toBe('/de-luyen/3');
    });

    it('Nghe: dòng thư viện, link phụ giữ đường dẫn; form thêm đường dẫn sau nút', async () => {
        giaNoiDung({
            'GET /api/v1/nghe': danhSachNghe({ library: [baiNghe(1, 'Im Café', { passed: 2, questions: 2 }), baiNghe(2, 'Am Bahnhof', { level: 'A2', segments: 2 })] }),
        });
        renderApp('/nghe');
        const tv = await screen.findByRole('region', { name: 'Thư viện' });
        const a = within(tv).getByRole('link', { name: /^Im Café/ });
        expect(a.getAttribute('href')).toBe('/nghe/1');
        expect(ketQua(a)?.textContent).toBe('2/3 câu đạt');
        expect(ketQua(within(tv).getByRole('link', { name: /^Am Bahnhof/ }))).toBeNull();
        expect(within(tv).getByRole('link', { name: 'Nghe hiểu (2 câu hỏi)' }).getAttribute('href')).toBe('/nghe/1/cau-hoi');
        expect(within(tv).getByRole('link', { name: 'Lời thoại: Im Café' }).getAttribute('href')).toBe('/nghe/1/loi-thoai');
        expect(within(tv).getByRole('group', { name: 'Lọc theo cấp' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Về Luyện tập' }).getAttribute('href')).toBe('/bai-tap');

        const toi = screen.getByRole('region', { name: 'Đường dẫn của tôi' });
        const nut = within(toi).getByRole('button', { name: 'Thêm đường dẫn' });
        expect(nut.getAttribute('aria-expanded')).toBe('false');
        expect(within(toi).queryByRole('textbox', { name: 'Link YouTube' })).toBeNull();
        fireEvent.click(nut);
        expect(document.activeElement).toBe(within(toi).getByRole('textbox', { name: 'Link YouTube' }));
    });

    it('đợt 12 Nghe: Lời thoại và Hiểu là nút biểu tượng cuối dòng (có title), mã bài thành nhãn nhỏ; bài khoá không có Lời thoại', async () => {
        giaNoiDung({
            'GET /api/v1/nghe': danhSachNghe({
                library: [baiNghe(1, 'K01A · Hallo', { questions: 2 }), baiNghe(2, 'Am Bahnhof'), baiNghe(3, 'K02B · Familie', { locked: true })],
            }),
        });
        renderApp('/nghe');
        const tv = await screen.findByRole('region', { name: 'Thư viện' });
        const dong = within(tv).getByRole('link', { name: /^K01A\s*Hallo/ });
        expect(within(dong).getByText('K01A').className).toContain('text-label');
        expect(within(dong).getByText('Hallo').getAttribute('lang')).toBe('de');
        const loi = within(tv).getByRole('link', { name: 'Lời thoại: K01A · Hallo' });
        expect(loi.getAttribute('title')).toBe('Lời thoại');
        expect(loi.querySelector('svg')).toBeTruthy();
        expect(loi.textContent).toBe('');
        expect(loi.parentElement).toBe(dong.parentElement);
        const hieu = within(tv).getByRole('link', { name: 'Nghe hiểu (2 câu hỏi)' });
        expect(hieu.getAttribute('title')).toBe('Nghe hiểu (2 câu hỏi)');
        expect(hieu.className).toContain('size-11');
        expect(within(tv).getByRole('link', { name: 'Lời thoại: Am Bahnhof' })).toBeTruthy();
        expect(within(tv).getAllByRole('link', { name: /Nghe hiểu/ })).toHaveLength(1);
        expect(within(tv).queryByRole('link', { name: 'Lời thoại: K02B · Familie' })).toBeNull();
    });

    it('Nghe: hết lượt thì có câu báo, không có nút thêm', async () => {
        giaNoiDung({ 'GET /api/v1/nghe': danhSachNghe({}, { can_create: false }) });
        renderApp('/nghe');
        expect(await screen.findByText('Bạn đã dùng hết 3 đường dẫn của gói.')).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Thêm đường dẫn' })).toBeNull();
    });
});
