// Đề thi thử đợt 26: trang bìa của một đề ở chế độ thi (thay màn một đề luyện của G5 tuần 8). Các phần thi và số phút, luật làm
// bài, thử loa, một nút Bắt đầu thi; bài đang làm dở ở máy này, lượt đang làm ở máy khác; khách chỉ xem và khách dùng chung.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import type { DeChiTiet } from '../../lib/deLuyen';
import { tachTenDe, tenDeNgan } from '../../lib/thi/deThi';
import { quenDeThiChoTest } from '../../lib/thi/taiDe';
import { baiMoi, datBai, layBai, luuKetQua, quenHetChoTest } from '../../lib/thi/trangThai';
import { SAN_SANG } from '../../../test/aiGia';
import { DE_THI, DE_VIET_C2, deThiMau, luotThi, mayChuThi } from '../../../test/deThiGia';
import { giaApi, toiMau, type LanGoi, type Tuyen } from '../../../test/fakeApi';
import { fakeSpeech } from '../../../test/fakeSpeech';
import { renderAppCoTaiKhoan } from '../../../test/render';
import type { Toi } from '../../state/taiKhoan';

const duongDan = () => screen.getByTestId('duong-dan').textContent;
const hoi = (ten: string) => screen.getByRole('dialog', { name: ten });
const gui = (goi: LanGoi[]) => goi.filter((g) => g.method === 'POST').map((g) => [g.url, g.body]);

beforeEach(() => {
    quenHetChoTest();
    quenDeThiChoTest();
});

type Mo = { toi?: Partial<Toi>; de?: DeChiTiet; doi?: Partial<DeChiTiet>; noiDung?: Record<string, unknown>; tuyen?: Record<string, Tuyen> };

/** Mở trang bìa của một đề; trả các lần gọi API và máy chủ giả. Nút chính bật khi đã tải xong mọi phần của đề. */
function moBia({ toi = {}, de = DE_THI, doi = {}, noiDung = {}, tuyen = {} }: Mo = {}) {
    const may = mayChuThi({ de, doi, noiDung });
    const goi = giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau(toi) } }), ...may.tuyen, ...tuyen });
    const man = renderAppCoTaiKhoan(`/de-luyen/${de.id}`);
    return { goi, may, ...man };
}

/** Nút chính khi đã bấm được. Tìm lại ở mỗi lần thử: trang bìa dựng lại khi dữ liệu của đề đổi (số lượt đã làm), nút cũ rời khỏi trang. */
function nutChinh(ten: RegExp) {
    return waitFor(() => {
        const nut = screen.getByRole('button', { name: ten });
        expect(nut).toHaveProperty('disabled', false);
        return nut;
    });
}

describe('Trang bìa của đề: chưa làm', () => {
    it('tên đề tách hai dòng, mỗi phần thi một dòng kèm số phút, cả đề và ngưỡng đạt, luật làm bài; Bắt đầu thì vào phòng thi', async () => {
        fakeSpeech();
        const { goi } = moBia();
        expect(await screen.findByRole('heading', { level: 1, name: 'Goethe-Format A1' })).toBeTruthy();
        expect(screen.getByText('Übungstest 1').getAttribute('lang')).toBe('de');

        // Nút chính có ngay nhưng chưa bấm được tới khi mọi phần của đề tải xong (giữa giờ thi không phải chờ mạng)
        const batDau = screen.getByRole('button', { name: /^Bắt đầu thi/ });
        expect(batDau).toHaveProperty('disabled', true);
        await waitFor(() => expect(batDau).toHaveProperty('disabled', false));
        expect(goi.filter((g) => g.method === 'GET').map((g) => g.url)).toEqual(expect.arrayContaining(['/api/v1/nghe/11', '/api/v1/doc/13', '/api/v1/viet/14', '/api/v1/viet/15', '/api/v1/noi/16']));

        const phan = document.querySelector('[data-phan-thi]') as HTMLElement;
        expect(within(phan).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['HörenNghe20 phút', 'LesenĐọc25 phút', 'SchreibenViết20 phút', 'SprechenNói15 phút']);
        expect(screen.getByText('Cả đề 80 phút')).toBeTruthy();
        expect(screen.getByText('Đạt từ 60/100 điểm')).toBeTruthy();
        expect(screen.getByText('Bài nghe tự phát, không dừng và không nghe lại được.')).toBeTruthy();
        expect(screen.getByText('Không được tra từ. Nộp bài xong mới biết điểm.')).toBeTruthy();
        expect(screen.getByText('Phần nào hết giờ thì phần đó tự động nộp.')).toBeTruthy();
        expect(screen.getByText('Viết và Nói: bạn tự chấm theo bài mẫu.')).toBeTruthy();
        expect(screen.getByText('Übungstest von Lernbuch. Das ist keine offizielle Prüfung.').getAttribute('lang')).toBe('de');
        // Chưa có gì để làm tiếp hay xem lại
        expect(document.querySelector('[data-dang-do], [data-may-khac], [data-lan-truoc]')).toBeNull();
        expect(screen.queryByRole('button', { name: 'Bỏ bài này, làm lại từ đầu' })).toBeNull();

        fireEvent.click(batDau);
        await waitFor(() => expect(duongDan()).toBe('/de-luyen/9/thi'));
        // Tài khoản thường: không xin lượt riêng
        expect(gui(goi)).toEqual([['/api/v1/de-luyen/9/bat-dau', {}]]);
        expect(layBai(9)).toMatchObject({ de: 9, luot: 40, man: 'vao', mo: 0, nop: [], boNghe: false });
    });

    it('máy chủ từ chối bắt đầu (hết lượt của gói): hiện câu của máy chủ kèm lời mời xem gói, ở lại trang bìa', async () => {
        fakeSpeech();
        const { goi } = moBia({ tuyen: { 'POST /api/v1/de-luyen/9/bat-dau': () => ({ status: 403, json: { code: 'de_luyen_gioi_han', message: 'Gói của bạn làm được 1 đề luyện và bạn đã dùng hết.' } }) } });
        fireEvent.click(await nutChinh(/^Bắt đầu thi/));
        const bao = await screen.findByRole('alert');
        expect(within(bao).getByText('Gói của bạn làm được 1 đề luyện và bạn đã dùng hết.')).toBeTruthy();
        expect(duongDan()).toBe('/de-luyen/9');
        expect(layBai(9)).toBeNull();
        expect(gui(goi)).toHaveLength(1);
        // Bấm lại được (nút không kẹt ở trạng thái đang gửi)
        expect(screen.getByRole('button', { name: /^Bắt đầu thi/ })).toHaveProperty('disabled', false);
    });

    it('mất mạng lúc bắt đầu: câu báo chung, không vào phòng thi', async () => {
        fakeSpeech();
        moBia({
            tuyen: {
                'POST /api/v1/de-luyen/9/bat-dau': () => {
                    throw new TypeError('mất mạng');
                },
            },
        });
        fireEvent.click(await nutChinh(/^Bắt đầu thi/));
        expect((await screen.findByRole('alert')).textContent).toBe('Chưa bắt đầu được, bạn thử lại nhé.');
        expect(duongDan()).toBe('/de-luyen/9');
    });

    it('một phần của đề chưa tải được: báo, nút Bắt đầu chưa bấm được; Thử lại thì tải lại và bấm được', async () => {
        let hong = true;
        const may = mayChuThi();
        moBia({ tuyen: { 'GET /api/v1/doc/13': (b, u) => (hong ? { status: 500, json: { message: 'lỗi' } } : may.tuyen['GET /api/v1/doc/13'](b, u)) } });
        const bao = await screen.findByRole('alert');
        expect(within(bao).getByText('Chưa tải được đề. Kiểm tra mạng rồi thử lại.')).toBeTruthy();
        expect(screen.getByRole('button', { name: /^Bắt đầu thi/ })).toHaveProperty('disabled', true);
        hong = false;
        fireEvent.click(within(bao).getByRole('button', { name: 'Thử lại' }));
        expect(await nutChinh(/^Bắt đầu thi/)).toBeTruthy();
        expect(screen.queryByRole('alert')).toBeNull();
        expect(document.querySelector('[data-phan-thi]')).not.toBeNull();
    });

    it('đề không có (404) hay mã sai: trang không thấy', async () => {
        giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau() } }), 'GET /api/v1/de-luyen/77': () => ({ status: 404, json: { code: 'khong_thay', message: '' } }) });
        const { unmount } = renderAppCoTaiKhoan('/de-luyen/77');
        expect(await screen.findByRole('heading', { name: 'Không tìm thấy trang này' })).toBeTruthy();
        unmount();
        renderAppCoTaiKhoan('/de-luyen/abc');
        expect(await screen.findByRole('heading', { name: 'Không tìm thấy trang này' })).toBeTruthy();
    });
});

describe('Trang bìa của đề: ai chấm Viết và Nói', () => {
    it('AI dùng được: dòng luật nói AI chấm; AI ẩn hay chưa đủ tuổi: tự chấm, không có nút bật', async () => {
        const { unmount } = moBia({ toi: { ai: SAN_SANG } });
        expect(await screen.findByText('Viết và Nói do AI chấm sau khi bạn nộp.')).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Bật AI chấm' })).toBeNull();
        unmount();
        for (const ai of [{ state: 'hidden' }, { state: 'underage', min_age: 18 }] as Toi['ai'][]) {
            const man = moBia({ toi: { ai } });
            expect(await screen.findByText('Viết và Nói: bạn tự chấm theo bài mẫu.')).toBeTruthy();
            await nutChinh(/^Bắt đầu thi/);
            expect(screen.queryByRole('button', { name: 'Bật AI chấm' })).toBeNull();
            man.unmount();
        }
    });

    it('AI đã mở nhưng chưa khai ngày sinh hay chưa đồng ý (khách dùng chung trên web thật): có nút "Bật AI chấm" mở cổng AI ngay trên trang bìa', async () => {
        const { unmount } = moBia({ toi: { shared: true, ai: { state: 'need_birth_date', min_age: 18 } } });
        expect(await screen.findByText('Viết và Nói: bạn tự chấm theo bài mẫu.')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Bật AI chấm' }));
        const phieu = hoi('Bật AI chấm');
        // Bước khai ngày sinh của cổng AI: ba ô chọn ngày, tháng, năm
        expect(within(phieu).getAllByRole('combobox')).toHaveLength(3);
        unmount();

        moBia({ toi: { ai: { state: 'need_consent', min_age: 18, consent_version: '2026-11', tier: 'free' } } });
        fireEvent.click(await screen.findByRole('button', { name: 'Bật AI chấm' }));
        expect(within(hoi('Bật AI chấm')).getAllByRole('button').length).toBeGreaterThan(0);
    });

    it('đề chỉ có phần Viết: một phần thi nên không lặp "Cả đề … phút"; dòng luật chỉ nói về bài viết', async () => {
        const { unmount } = moBia({ de: DE_VIET_C2, doi: { format: { modules: [{ skill: 'write', minutes: 80, parts: [21, 22] }], plays: {} } }, toi: { ai: SAN_SANG } });
        expect(await screen.findByText('Bài viết do AI chấm sau khi bạn nộp.')).toBeTruthy();
        await nutChinh(/^Bắt đầu thi/);
        expect(within(document.querySelector('[data-phan-thi]') as HTMLElement).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['SchreibenViết80 phút']);
        expect(screen.queryByText(/^Cả đề/)).toBeNull();
        expect(screen.getByText('Đạt từ 60/100 điểm')).toBeTruthy();
        // Không có phần Nghe: không có luật nghe, không có nút thử loa; một đồng hồ cho cả bài
        expect(screen.queryByText('Bài nghe tự phát, không dừng và không nghe lại được.')).toBeNull();
        expect(screen.queryByRole('button', { name: 'Thử loa' })).toBeNull();
        expect(screen.getByText('Hết giờ, bài sẽ tự động nộp.')).toBeTruthy();
        unmount();

        // Máy chủ bản cũ chưa trả format: phần thi không có số phút riêng thì vẫn ghi "Cả đề … phút". Đề đổi khuôn (hết format) nên
        // tờ đề đã dựng ở lần mở trước không được dùng lại
        moBia({ de: DE_VIET_C2 });
        expect(await screen.findByText('Bài viết: bạn tự chấm theo bài mẫu.')).toBeTruthy();
        expect(await screen.findByText('Cả đề 80 phút')).toBeTruthy();
    });

    it('đề theo chứng chỉ không có ngưỡng đạt: không ghi "Đạt từ"; đề cũ không có thang điểm: ngưỡng theo phần trăm', async () => {
        const { unmount } = moBia({ doi: { scoring: { raw_max: 30, scaled_max: 25, pass_points: null } } });
        await nutChinh(/^Bắt đầu thi/);
        expect(screen.getByText('Cả đề 80 phút')).toBeTruthy();
        expect(screen.queryByText(/^Đạt từ/)).toBeNull();
        unmount();
        moBia({ doi: { scoring: undefined } });
        expect(await screen.findByText('Đạt từ 60%')).toBeTruthy();
    });

    it('tên đề: dòng lớn là tên ngắn của kỳ thi; tên phụ sau dấu hai chấm và số đề nằm ở dòng nhỏ', async () => {
        expect(tachTenDe('Goethe-Format A1 · Übungstest 1')).toEqual({ ten: 'Goethe-Format A1', phu: 'Übungstest 1' });
        expect(tachTenDe('Goethe-Format B1 · Übungstest 1 · Hören')).toEqual({ ten: 'Goethe-Format B1', phu: 'Übungstest 1 · Hören' });
        expect(tachTenDe('Goethe-Zertifikat C2: Großes Deutsches Sprachdiplom · Schreiben 01')).toEqual({ ten: 'Goethe-Zertifikat C2', phu: 'Großes Deutsches Sprachdiplom · Schreiben 01' });
        expect(tachTenDe('Übungstest A1')).toEqual({ ten: 'Übungstest A1', phu: '' });
        // Dấu hai chấm ở đầu hay không có gì phía sau thì không tách
        expect(tachTenDe(': Schreiben')).toEqual({ ten: ': Schreiben', phu: '' });
        // Một dòng (nút về đề ở trang kết quả): bỏ tên phụ, giữ số đề
        expect(tenDeNgan('Goethe-Zertifikat C2: Großes Deutsches Sprachdiplom · Schreiben 01')).toBe('Goethe-Zertifikat C2 · Schreiben 01');
        expect(tenDeNgan('Goethe-Format B1 · Übungstest 1 · Hören')).toBe('Goethe-Format B1 · Übungstest 1 · Hören');
        expect(tenDeNgan('Übungstest A1')).toBe('Übungstest A1');

        moBia({ de: DE_VIET_C2, doi: { title: 'Goethe-Zertifikat A1: Start Deutsch 1 · Schreiben 01' } });
        expect(await screen.findByRole('heading', { level: 1, name: 'Goethe-Zertifikat A1' })).toBeTruthy();
        expect(screen.getByText('Start Deutsch 1 · Schreiben 01').getAttribute('lang')).toBe('de');
        await waitFor(() => expect(document.title).toContain('Goethe-Zertifikat A1: Start Deutsch 1 · Schreiben 01'));
    });

    it('đề nhiều phần thi dùng chung một đồng hồ: không ghi số phút từng phần, luật giờ nói về cả bài', async () => {
        const chung = DE_THI.format?.modules.map((m) => ({ ...m, minutes: null })) ?? [];
        moBia({ doi: { format: { modules: chung, plays: { '1': 2 } } } });
        await nutChinh(/^Bắt đầu thi/);
        expect(within(document.querySelector('[data-phan-thi]') as HTMLElement).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['HörenNghe', 'LesenĐọc', 'SchreibenViết', 'SprechenNói']);
        expect(screen.getByText('Cả đề 80 phút')).toBeTruthy();
        expect(screen.getByText('Hết giờ, bài sẽ tự động nộp.')).toBeTruthy();
        expect(screen.queryByText('Phần nào hết giờ thì phần đó tự động nộp.')).toBeNull();
    });
});

describe('Trang bìa của đề: phần Nghe và giọng đọc của máy', () => {
    it('thử loa: máy đọc một câu tiếng Đức, đọc xong thì báo loa nghe được', async () => {
        const giong = fakeSpeech();
        moBia();
        await nutChinh(/^Bắt đầu thi/);
        expect(screen.getByText('Nghe một câu để chỉnh âm lượng.')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Thử loa' }));
        await waitFor(() => expect(giong.spoken).toHaveLength(1));
        expect(giong.spoken[0].text).toBe('Dies ist ein Tontest. Hören Sie mich gut?');
        expect(screen.getByText('Đang đọc câu thử…').getAttribute('role')).toBe('status');
        expect(screen.getByRole('button', { name: 'Thử loa' })).toHaveProperty('disabled', true);
        giong.finish();
        expect(await screen.findByText('Loa nghe được')).toBeTruthy();
    });

    it('máy không có giọng tiếng Đức: bấm Bắt đầu thì hỏi; "Để sau" không tạo lượt; "Làm đề, bỏ phần Nghe" thì phần Nghe coi như đã nộp', async () => {
        fakeSpeech([{ lang: 'en-US', name: 'Sam' }]);
        const { goi } = moBia();
        fireEvent.click(await nutChinh(/^Bắt đầu thi/));
        const phieu = await screen.findByRole('dialog', { name: 'Máy chưa có giọng đọc tiếng Đức' });
        expect(within(phieu).getByText(/^Android:/)).toBeTruthy();
        expect(within(phieu).getByText(/^iPhone:/)).toBeTruthy();
        expect(screen.getByText('Máy này chưa có giọng đọc tiếng Đức.')).toBeTruthy();
        fireEvent.click(within(phieu).getByRole('button', { name: 'Để sau' }));
        expect(gui(goi)).toEqual([]);
        expect(duongDan()).toBe('/de-luyen/9');

        fireEvent.click(await nutChinh(/^Bắt đầu thi/));
        fireEvent.click(within(await screen.findByRole('dialog', { name: 'Máy chưa có giọng đọc tiếng Đức' })).getByRole('button', { name: 'Làm đề, bỏ phần Nghe' }));
        await waitFor(() => expect(duongDan()).toBe('/de-luyen/9/thi'));
        // Phần Nghe khoá lại ngay, phần của nó chờ gửi (0 điểm); bắt đầu từ phần Đọc
        expect(layBai(9)).toMatchObject({ boNghe: true, nop: [0], choGui: [1], mo: 1, man: 'vao' });
        expect(await screen.findByRole('heading', { level: 1, name: 'Lesen' })).toBeTruthy();
    });

    it('trình duyệt không có giọng đọc nào: thử loa cũng mở phiếu hướng dẫn', async () => {
        fakeSpeech([]);
        moBia();
        await nutChinh(/^Bắt đầu thi/);
        fireEvent.click(screen.getByRole('button', { name: 'Thử loa' }));
        expect(await screen.findByRole('dialog', { name: 'Máy chưa có giọng đọc tiếng Đức' })).toBeTruthy();
    });
});

describe('Trang bìa của đề: bài đang làm dở và lượt cũ', () => {
    const dangDoc = () => datBai({ ...baiMoi(deThiMau(), 40), man: 'lam', mo: 1, pi: 1, nop: [0], het: { 1: Date.now() + 600_000 }, tl: { 2: { 131: 'Richtig' } } });

    it('bài đang làm dở ở máy này: nói đang ở phần nào, nút chính là "Làm tiếp" (không gọi máy chủ), vào lại đúng chỗ', async () => {
        dangDoc();
        const { goi } = moBia();
        expect(await screen.findByText('Bạn đang làm dở phần Đọc.')).toBeTruthy();
        fireEvent.click(await nutChinh(/^Làm tiếp/));
        await waitFor(() => expect(duongDan()).toBe('/de-luyen/9/thi'));
        expect(gui(goi)).toEqual([]);
        expect(await screen.findByRole('heading', { level: 2, name: 'Teil 1' })).toBeTruthy();
    });

    it('đã nộp hết các phần thi, còn bước chấm: nói rõ như vậy', async () => {
        datBai({ ...baiMoi(deThiMau(), 40), man: 'cham', mo: 3, pi: 4, nop: [0, 1, 2, 3], tl: { 4: { text: 'Hallo' } } });
        moBia();
        expect(await screen.findByText('Bạn đã nộp hết các phần, chỉ còn bước chấm.')).toBeTruthy();
    });

    it('bỏ bài đang làm: hỏi trước; "Ở lại" giữ nguyên; "Nộp và bỏ" chốt lượt ở máy chủ, xoá bài ở máy, trang bìa về lại lúc chưa làm', async () => {
        dangDoc();
        const { goi } = moBia();
        await nutChinh(/^Làm tiếp/);
        fireEvent.click(screen.getByRole('button', { name: 'Bỏ bài này, làm lại từ đầu' }));
        expect(within(hoi('Bỏ bài đang làm?')).getByText('Lượt này chỉ tính những phần bạn đã nộp. Phần chưa nộp được 0 điểm.')).toBeTruthy();
        fireEvent.click(within(hoi('Bỏ bài đang làm?')).getByRole('button', { name: 'Ở lại' }));
        expect(layBai(9)).not.toBeNull();

        fireEvent.click(screen.getByRole('button', { name: 'Bỏ bài này, làm lại từ đầu' }));
        fireEvent.click(within(hoi('Bỏ bài đang làm?')).getByRole('button', { name: 'Nộp và bỏ' }));
        await waitFor(() => expect(layBai(9)).toBeNull());
        expect(gui(goi)).toEqual([['/api/v1/de-luyen/luot/40/nop', {}]]);
        await waitFor(() => expect(document.querySelector('[data-dang-do]')).toBeNull());
        expect(screen.queryByRole('button', { name: 'Bỏ bài này, làm lại từ đầu' })).toBeNull();
    });

    it('bài lưu ở máy mà máy chủ đã chốt lượt (quá hạn, hay nộp từ máy khác): bỏ bài lưu, hiện lần gần nhất và nút "Làm lại"', async () => {
        dangDoc();
        const xong = luotThi({ status: 'done' }, { 1: { score: 6 }, 2: { score: 4 }, 3: { score: 4 }, 4: { score: 5 }, 5: { score: 2 } });
        moBia({ doi: { attempts: [{ id: 40, no: 1, finished_at: 1_800_003_000, percent: 70, passed: true }] }, tuyen: { 'GET /api/v1/de-luyen/luot/40': () => ({ json: { data: xong } }) } });
        await waitFor(() => expect(layBai(9)).toBeNull());
        const lan = await waitFor(() => {
            const x = document.querySelector<HTMLElement>('[data-lan-truoc]');
            if (!x) throw new Error('chưa có');
            return x;
        });
        expect(lan.textContent).toBe('Lần gần nhất70%Đạt');
        expect(await nutChinh(/^Làm lại/)).toBeTruthy();
        expect(document.querySelector('[data-dang-do]')).toBeNull();
        fireEvent.click(lan);
        await waitFor(() => expect(duongDan()).toBe('/de-luyen/9/ket-qua/40'));
    });

    it('bài lưu ở máy mà lượt không còn ở máy chủ (404): bỏ bài lưu', async () => {
        dangDoc();
        moBia({ tuyen: { 'GET /api/v1/de-luyen/luot/40': () => ({ status: 404, json: { code: 'khong_thay', message: '' } }) } });
        await waitFor(() => expect(layBai(9)).toBeNull());
        expect(await nutChinh(/^Bắt đầu thi/)).toBeTruthy();
    });

    it('lượt đang làm ở máy khác (tài khoản thường): báo, nút chính nộp lượt đó rồi mở lượt mới', async () => {
        fakeSpeech();
        const { goi } = moBia({ doi: { doing: luotThi({ id: 41 }) }, tuyen: { 'POST /api/v1/de-luyen/luot/41/nop': () => ({ json: { data: luotThi({ id: 41, status: 'done' }) } }) } });
        expect(await screen.findByText('Có một lượt đang làm dở ở máy khác.')).toBeTruthy();
        fireEvent.click(await nutChinh(/^Nộp lượt đó, bắt đầu lượt mới/));
        await waitFor(() => expect(duongDan()).toBe('/de-luyen/9/thi'));
        expect(gui(goi)).toEqual([['/api/v1/de-luyen/luot/41/nop', {}], ['/api/v1/de-luyen/9/bat-dau', {}]]);
        expect(layBai(9)?.luot).toBe(40);
    });

    it('lần gần nhất chưa đạt, hoặc đề không có ngưỡng: ghi đúng như vậy', async () => {
        const { unmount } = moBia({ doi: { attempts: [{ id: 38, no: 2, finished_at: 1_800_003_000, percent: 45, passed: false }, { id: 37, no: 1, finished_at: 1_800_000_000, percent: 80, passed: true }] } });
        await nutChinh(/^Làm lại/);
        expect(document.querySelector('[data-lan-truoc]')?.textContent).toBe('Lần gần nhất45%Chưa đạt');
        unmount();
        moBia({ doi: { attempts: [{ id: 38, no: 1, finished_at: 1_800_003_000, percent: 45, passed: null }] } });
        await nutChinh(/^Làm lại/);
        expect(document.querySelector('[data-lan-truoc]')?.textContent).toBe('Lần gần nhất45%');
    });
});

describe('Trang bìa của đề: khách xem thử', () => {
    it('khách chỉ xem (guest): xem được đề, không có nút Bắt đầu, không có dòng luật về chấm', async () => {
        moBia({ toi: { guest: true }, doi: { quota: null } });
        expect((await screen.findByText('Ở chế độ xem thử, bạn chỉ xem được đề.')).hasAttribute('data-chi-xem')).toBe(true);
        await waitFor(() => expect(document.querySelector('[data-phan-thi]')).not.toBeNull());
        expect(screen.queryByRole('button', { name: /^Bắt đầu thi/ })).toBeNull();
        expect(screen.queryByText(/tự chấm theo bài mẫu/)).toBeNull();
        // Vẫn thử loa được
        expect(screen.getByRole('button', { name: 'Thử loa' })).toBeTruthy();
    });

    it('khách dùng chung đủ tính năng (web thật): có nút Bắt đầu, mở lượt của riêng máy này; lượt dở của người xem thử khác không tính là "máy khác"', async () => {
        fakeSpeech();
        const { goi } = moBia({ toi: { shared: true }, doi: { doing: luotThi({ id: 41 }), attempts: [{ id: 30, no: 1, finished_at: 1_800_000_000, percent: 90, passed: true }] } });
        const batDau = await nutChinh(/^Bắt đầu thi/);
        expect(document.querySelector('[data-may-khac]')).toBeNull();
        // Lần gần nhất của khách lấy từ máy này, không lấy lượt của người khác trong tài khoản chung
        expect(document.querySelector('[data-lan-truoc]')).toBeNull();
        fireEvent.click(batDau);
        await waitFor(() => expect(duongDan()).toBe('/de-luyen/9/thi'));
        expect(gui(goi)).toEqual([['/api/v1/de-luyen/9/bat-dau', { fresh: true }]]);
    });

    it('khách dùng chung đã làm đề này ở máy này: lần gần nhất lấy từ kết quả giữ ở máy', async () => {
        const kq = luotThi({ status: 'done' }, { 1: { score: 6 }, 2: { score: 4 }, 3: { score: 4 }, 4: { score: 5 }, 5: { score: 2 } });
        luuKetQua(9, baiMoi(deThiMau(), 40), kq);
        moBia({ toi: { shared: true }, tuyen: { 'GET /api/v1/de-luyen/luot/40': () => ({ json: { data: kq } }) } });
        await nutChinh(/^Làm lại/);
        expect(document.querySelector('[data-lan-truoc]')?.textContent).toBe('Lần gần nhất70%Đạt');
    });
});

describe('Trang bìa của đề: đề có dạng bài chế độ thi chưa làm được', () => {
    it('có câu hỏi ghép cặp trong phần Đọc: nói rõ và không có nút Bắt đầu', async () => {
        const noiDung = { '/doc/13': { id: 13, title: 'Zwei E-Mails', paragraphs: ['Hallo'], questions: [{ id: 131, kind: 'detail', question: 'Was passt?', options: [], type: 'match' }] } };
        moBia({ noiDung });
        expect((await screen.findByText('Đề này có dạng bài mà chế độ thi chưa hỗ trợ, nên chưa bắt đầu được.')).hasAttribute('data-khong-lam-duoc')).toBe(true);
        expect(screen.queryByRole('button', { name: /^Bắt đầu thi/ })).toBeNull();
        // Vẫn xem được các phần thi của đề
        expect(document.querySelector('[data-phan-thi]')).not.toBeNull();
    });

    it('bài nghe không có lời thoại để giọng của máy đọc: cũng không cho bắt đầu', async () => {
        const noiDung = { '/nghe/11': { id: 11, title: 'Kurze Gespräche', kind: 'file', audio_url: '/x.mp3', video_id: null, questions: [{ id: 111, kind: 'detail', question: 'Wo?', options: ['a', 'b', 'c'] }], segments: [] } };
        moBia({ noiDung });
        expect(await screen.findByText('Đề này có dạng bài mà chế độ thi chưa hỗ trợ, nên chưa bắt đầu được.')).toBeTruthy();
    });
});
