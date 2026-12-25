// G5 tuần 7, mục tự kiểm 10: màn nói theo đề (micro giả), kết quả, ba cách trả lời, bản dự phòng, lỗi.
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TrangThaiAi } from '../../lib/ai';
import { batDauGhi, coMicro, LoiGhiAm, sangWav16k } from '../../lib/ghiAm';
import { coNhanGiong, nhanGiong, type KetQuaNhanGiong } from '../../lib/nhanGiong';
import { META, SAN_SANG } from '../../../test/aiGia';
import { giaApi, toiMau, type LanGoi, type Tuyen } from '../../../test/fakeApi';
import { renderAppCoTaiKhoan } from '../../../test/render';

vi.mock('../../lib/ghiAm', async (goc) => ({ ...(await goc<typeof import('../../lib/ghiAm')>()), coMicro: vi.fn(), batDauGhi: vi.fn(), sangWav16k: vi.fn() }));
vi.mock('../../lib/nhanGiong', () => ({ coNhanGiong: vi.fn(), nhanGiong: vi.fn() }));

const luot = (id: number, lan: number, tong: number, doi = {}) => ({
    id,
    attempt: lan,
    created_at: 1764900000 + lan,
    provider: 'azure',
    transcript: `Ich heiße Anna ${lan}.`,
    scores: { overall: tong, pron: 92, fluency: 88, vocab: 70, grammar: 60 },
    words: [
        { word: 'Ich', score: 95, error: 'none' },
        { word: 'heiße', score: 40, error: 'none' },
        { word: 'Anna', score: 80, error: 'mispronounced' },
        { word: 'ich', score: 30, error: 'none' },
        { word: 'Heiße', score: 20, error: 'none' },
    ],
    vocab_comment: `Từ vựng ${lan}`,
    grammar_comment: `Ngữ pháp ${lan}`,
    content: `Nội dung ${lan}`,
    errors: [{ wrong: 'und ich komme', right: 'und komme', why: 'Bỏ ich.' }],
    corrected: `Đã sửa ${lan}`,
    versions: {
        simple: { de: 'Ich heiße Anna.', vi: 'Tôi tên là Anna.' },
        neutral: { de: 'Ich heiße Anna und komme aus Vietnam.', vi: 'Tôi tên Anna, đến từ Việt Nam.' },
        advanced: { de: 'Mein Name ist Anna.', vi: 'Tên tôi là Anna.' },
    },
    tips: [`Gợi ý ${lan}`],
    ...doi,
});
const tom = (l: ReturnType<typeof luot>) => ({ id: l.id, attempt: l.attempt, created_at: l.created_at, overall: l.scores.overall });
const DE = {
    id: 5,
    title: 'Sich vorstellen',
    level: 'A1',
    prompt: 'Stellen Sie sich vor.',
    note: 'Giới thiệu bản thân.',
    points: ['Wie heißen Sie?', 'Woher kommen Sie?'],
    max_seconds: 30,
    submissions: [] as ReturnType<typeof tom>[],
    latest: null as ReturnType<typeof luot> | null,
    quota: { limit: 10, used: 0, reset_at: 0 },
    mode: 'azure',
};
const L1 = luot(21, 1, 78);
const L2 = luot(22, 2, 90, { scores: { overall: 90, pron: 92, fluency: 88, vocab: 90, grammar: 90 } });

type PhienGia = { dung: ReturnType<typeof vi.fn>; huy: ReturnType<typeof vi.fn>; tuDung: () => void; giay: (g: number) => void; muc: (m: number) => void };
let phien: PhienGia;

beforeEach(() => {
    vi.mocked(coMicro).mockReturnValue(true);
    vi.mocked(batDauGhi).mockImplementation(async ({ onGiay, onTuDung, onMuc }) => {
        phien = { dung: vi.fn(async () => new Blob(['ghi'])), huy: vi.fn(), tuDung: () => onTuDung?.(), giay: (g) => onGiay?.(g), muc: (m) => onMuc?.(m) };
        return { dung: phien.dung as () => Promise<Blob>, huy: phien.huy as () => void };
    });
    vi.mocked(sangWav16k).mockResolvedValue(new Uint8Array([77, 97, 110]));
    vi.mocked(coNhanGiong).mockReturnValue(true);
});
afterEach(() => {
    vi.clearAllMocks();
});

function mo(doi: Record<string, Tuyen> = {}, de: Partial<typeof DE> = {}, ai: TrangThaiAi = SAN_SANG): LanGoi[] {
    const goi = giaApi({
        'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai }) } }),
        'GET /api/v1/noi/5': () => ({ json: { data: { ...DE, ...de } } }),
        ...doi,
    });
    renderAppCoTaiKhoan('/noi/5');
    return goi;
}
const nopOk = (l: ReturnType<typeof luot>) => () => ({ status: 201, json: { data: l, meta: META, quota: { limit: 10, used: 1, reset_at: 0 } } });
const daGui = (goi: LanGoi[], duong: string) => goi.filter((g) => g.method === 'POST' && g.url === `/api/v1${duong}`);

describe('Bài nói: một đề', () => {
    it('ghi âm: Bắt đầu → Đang ghi → Dừng và nộp gửi audio; kết quả đủ phần, tiêu điểm tới tiêu đề kết quả', async () => {
        const goi = mo({ 'POST /api/v1/noi/5/nop': nopOk(L1) });
        expect(await screen.findByRole('heading', { level: 1, name: 'Sich vorstellen' })).toBeTruthy();
        expect(screen.getByText('Wie heißen Sie?').closest('ul')?.getAttribute('lang')).toBe('de');
        expect(screen.getByText('Ghi âm không được lưu lại: chỉ lời chép và điểm được lưu.')).toBeTruthy();
        expect(screen.getByText('Hôm nay còn 10 lượt chấm bài nói.')).toBeTruthy();

        fireEvent.click(await screen.findByRole('button', { name: 'Bắt đầu nói' }));
        const dung = await screen.findByRole('button', { name: 'Dừng và nộp' });
        await waitFor(() => expect(document.activeElement).toBe(dung));
        act(() => phien.giay(2));
        expect(screen.getByText('Đang ghi 2/30 giây').getAttribute('role')).toBe('status');
        // 25/12: khối ghi âm có đồng hồ và dải sóng theo mức âm của micro (cột mới nhất ở cuối, tiếng nhỏ vẫn còn một vạch)
        const khoi = dung.closest('[data-khoi-ghi]') as HTMLElement;
        expect(khoi.textContent).toContain('0:02 / 0:30');
        const cot = () => [...khoi.querySelectorAll<HTMLElement>('[data-song] i')].map((e) => e.style.height);
        expect(cot()).toHaveLength(44);
        expect(new Set(cot())).toEqual(new Set(['6%']));
        act(() => {
            phien.muc(0.5);
            phien.muc(0.02);
            phien.muc(1);
        });
        expect(cot().slice(-3)).toEqual(['50%', '6%', '100%']);
        expect(cot().slice(0, 41).every((h) => h === '6%')).toBe(true);
        fireEvent.click(dung);

        const h = await screen.findByRole('heading', { name: 'Kết quả lượt 1' });
        await waitFor(() => expect(document.activeElement).toBe(h));
        expect(daGui(goi, '/noi/5/nop')[0].body).toEqual({ audio: 'TWFu' });
        expect(screen.getByText('Điểm tổng: 78/100')).toBeTruthy();
        const bang = screen.getByRole('table', { name: 'Điểm từng phần' });
        expect(within(bang).getByRole('rowheader', { name: 'Phát âm' })).toBeTruthy();
        expect(within(bang).getByText('92/100')).toBeTruthy();
        expect(within(bang).getByText('Từ vựng 1')).toBeTruthy();
        expect(screen.getByText('Ich heiße Anna 1.').getAttribute('lang')).toBe('de');
        // Từ cần luyện: dưới 60 hoặc có lỗi, bỏ trùng không phân biệt hoa thường
        const luyen = screen.getByRole('heading', { name: 'Từ cần luyện phát âm' }).parentElement!;
        expect(within(luyen).getAllByRole('listitem').map((li) => li.querySelector('[lang="de"]')?.textContent)).toEqual(['heiße', 'Anna', 'ich']);
        expect(within(luyen).getByText('đọc chưa đúng')).toBeTruthy();
        expect(screen.getByText('und komme')).toBeTruthy();
        const ba = screen.getByRole('heading', { name: 'Ba cách trả lời' }).parentElement!;
        expect(within(ba).getAllByRole('heading', { level: 4 }).map((x) => x.textContent)).toEqual(['Đơn giản', 'Tự nhiên', 'Nâng cao']);
        expect(within(ba).getByRole('button', { name: 'Nghe: Tự nhiên' })).toBeTruthy();
        expect(screen.getByText('Gợi ý 1')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Nói lại' })).toBeTruthy();
    });

    it('hết giây thì tự nộp; Huỷ không gọi máy chủ và tắt micro; rời trang tắt micro', async () => {
        const goi = mo({ 'POST /api/v1/noi/5/nop': nopOk(L1) });
        fireEvent.click(await screen.findByRole('button', { name: 'Bắt đầu nói' }));
        await screen.findByRole('button', { name: 'Huỷ' });
        fireEvent.click(screen.getByRole('button', { name: 'Huỷ' }));
        expect(phien.huy).toHaveBeenCalled();
        expect(await screen.findByRole('button', { name: 'Bắt đầu nói' })).toBeTruthy();
        expect(daGui(goi, '/noi/5/nop')).toHaveLength(0);

        fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu nói' }));
        await screen.findByRole('button', { name: 'Dừng và nộp' });
        await act(async () => phien.tuDung());
        expect(await screen.findByRole('heading', { name: 'Kết quả lượt 1' })).toBeTruthy();
        expect(daGui(goi, '/noi/5/nop')).toHaveLength(1);

        fireEvent.click(screen.getByRole('button', { name: 'Nói lại' }));
        await screen.findByRole('button', { name: 'Dừng và nộp' });
        fireEvent.click(screen.getAllByRole('link', { name: 'Về danh sách đề nói' })[0]);
        await waitFor(() => expect(phien.huy).toHaveBeenCalled());
    });

    it('bản dự phòng: gửi heard, điểm Azure hiện "chưa chấm" kèm câu giải thích; trình duyệt không nghe được thì báo, không gọi máy chủ', async () => {
        let tra: (k: KetQuaNhanGiong) => void = () => undefined;
        vi.mocked(nhanGiong).mockImplementation(() => ({ ketQua: new Promise((r) => (tra = r)), dung: vi.fn(), huy: vi.fn() }));
        const dp = luot(23, 1, 75, { provider: 'browser', scores: { overall: 75, pron: null, fluency: null, vocab: 80, grammar: 70 }, words: [] });
        const goi = mo({ 'POST /api/v1/noi/5/nop/du-phong': nopOk(dp) }, { mode: 'browser' });
        expect(await screen.findByText(/Đang dùng bản dự phòng/)).toBeTruthy();

        fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu nói' }));
        expect((await screen.findByText('Đang nghe 0/30 giây')).getAttribute('role')).toBe('status');
        // Trình duyệt tự nhận giọng thì không đo được mức âm: khối có đồng hồ, không có dải sóng
        expect(document.querySelector('[data-khoi-ghi]')?.textContent).toContain('0:00 / 0:30');
        expect(document.querySelector('[data-khoi-ghi] [data-song]')).toBeNull();
        await act(async () => tra({ text: 'Ich heiße Anna.' }));
        expect(await screen.findByRole('heading', { name: 'Kết quả lượt 1' })).toBeTruthy();
        expect(daGui(goi, '/noi/5/nop/du-phong')[0].body).toEqual({ heard: 'Ich heiße Anna.' });
        expect(screen.getAllByText('chưa chấm')).toHaveLength(2);
        expect(screen.getByText('Lượt này dùng bản dự phòng nên chưa có điểm phát âm và trôi chảy.')).toBeTruthy();
        expect(screen.queryByRole('heading', { name: 'Từ cần luyện phát âm' })).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: 'Nói lại' }));
        await act(async () => tra({ loi: 'khong-nghe' }));
        expect((await screen.findByRole('alert')).textContent).toContain('Chưa nghe thấy tiếng');
        expect(daGui(goi, '/noi/5/nop/du-phong')).toHaveLength(1);
    });

    it('không có SpeechRecognition ở bản dự phòng: có câu báo, không có nút', async () => {
        vi.mocked(coNhanGiong).mockReturnValue(false);
        mo({}, { mode: 'browser' });
        expect(await screen.findByText(/Trình duyệt này không nhận được giọng nói/)).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Bắt đầu nói' })).toBeNull();
    });

    it('chế độ tắt có câu tạm tắt', async () => {
        mo({}, { mode: 'off' });
        expect(await screen.findByText('Phần chấm bài nói đang tạm tắt.')).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Bắt đầu nói' })).toBeNull();
    });

    it('micro bị từ chối: báo, về lại nút Bắt đầu', async () => {
        vi.mocked(batDauGhi).mockRejectedValue(new LoiGhiAm('tu-choi'));
        mo();
        fireEvent.click(await screen.findByRole('button', { name: 'Bắt đầu nói' }));
        expect((await screen.findByRole('alert')).textContent).toContain('chưa được phép dùng micro');
        expect(screen.getByRole('button', { name: 'Bắt đầu nói' })).toBeTruthy();
    });

    it('409: tải lại hồ sơ và đề; noi_het_luot có giờ có lượt mới; 404 khi nộp thì câu đề đã gỡ', async () => {
        let lan = 0;
        const goi = mo({
            'POST /api/v1/noi/5/nop': () =>
                ++lan === 1
                    ? { status: 409, json: { code: 'phat_am_doi_che_do', message: 'Đã đổi cách chấm.' } }
                    : lan === 2
                      ? { status: 429, json: { code: 'noi_het_luot', message: 'Hôm nay bạn đã dùng hết 1 lượt chấm bài nói.', limit: 1, reset_at: 1764262800 } }
                      : { status: 404, json: { code: 'khong_thay', message: '' } },
        });
        const noi = async () => {
            fireEvent.click(await screen.findByRole('button', { name: 'Bắt đầu nói' }));
            fireEvent.click(await screen.findByRole('button', { name: 'Dừng và nộp' }));
        };
        await noi();
        await waitFor(() => expect(goi.filter((g) => g.url === '/api/v1/noi/5').length).toBeGreaterThanOrEqual(2));
        expect(goi.filter((g) => g.url === '/api/v1/toi').length).toBeGreaterThanOrEqual(2);

        await noi();
        expect(await screen.findByText('Hôm nay bạn đã dùng hết 1 lượt chấm bài nói.')).toBeTruthy();
        expect(screen.getByText(/lượt mới/)).toBeTruthy();

        await noi();
        expect(await screen.findByText('Đề này vừa được gỡ.')).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Bắt đầu nói' })).toBeNull();
    });

    it('chuyển lượt xem tải đúng lượt', async () => {
        const goi = mo({ 'GET /api/v1/noi/5/luot/21': () => ({ json: { data: L1 } }) }, { submissions: [tom(L2), tom(L1)], latest: L2 });
        expect(await screen.findByRole('heading', { name: 'Kết quả lượt 2' })).toBeTruthy();
        expect(screen.getByText('Điểm tổng: 90/100')).toBeTruthy();
        expect(screen.getByRole('button', { name: /^Lượt 2 · 90\/100/ }).getAttribute('aria-current')).toBe('true');
        fireEvent.click(screen.getByRole('button', { name: /^Lượt 1 · 78\/100/ }));
        expect(await screen.findByText('Điểm tổng: 78/100')).toBeTruthy();
        expect(goi.filter((g) => g.url === '/api/v1/noi/5/luot/21')).toHaveLength(1);
    });

    it('tài khoản không dùng được AI: câu khongAi, không có nút', async () => {
        mo({}, {}, { state: 'hidden' });
        expect(await screen.findByText('Tài khoản này chưa dùng được AI nên chưa chấm bài nói được.')).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Bắt đầu nói' })).toBeNull();
    });

    it('G5 tuần 8: mở từ đề luyện thì có dải đề, nộp gửi exam_attempt, exam_part; recorded false thì câu không ghi', async () => {
        const goi = giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai: SAN_SANG }) } }),
            'GET /api/v1/noi/5': () => ({ json: { data: DE } }),
            'POST /api/v1/noi/5/nop': () => ({ status: 201, json: { data: L1, meta: META, quota: { limit: 10, used: 1, reset_at: 0 }, exam: { recorded: false } } }),
        });
        renderAppCoTaiKhoan('/noi/5?de=3&luot=40&phan=11');
        fireEvent.click(await screen.findByRole('button', { name: 'Bắt đầu nói' }));
        expect(screen.getByText(/Bạn đang làm một đề luyện/)).toBeTruthy();
        fireEvent.click(await screen.findByRole('button', { name: 'Dừng và nộp' }));
        expect(await screen.findByText(/Kết quả này không được ghi vào đề/)).toBeTruthy();
        expect(daGui(goi, '/noi/5/nop')[0].body).toMatchObject({ exam_attempt: 40, exam_part: 11 });
    });

    it('đợt 21: trong đề, không có AI: ghi rồi tự chấm; bài mẫu chỉ hiện lúc tự chấm; có AI thì là nút phụ', async () => {
        const mo1 = (ai: TrangThaiAi) => {
            const goi = giaApi({
                'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai }) } }),
                'GET /api/v1/noi/5': () => ({ json: { data: { ...DE, sample: 'Ich heiße Anna Lang.' } } }),
                'POST /api/v1/de-luyen/luot/40/phan/11/tu-cham': () => ({ json: { data: { recorded: true, score: 3, points: 3 } } }),
            });
            return { goi, ...renderAppCoTaiKhoan('/noi/5?de=3&luot=40&phan=11') };
        };
        const { goi, unmount } = mo1({ state: 'hidden' });
        const nut = await screen.findByRole('button', { name: 'Nói xong, xem bài mẫu và tự chấm' });
        expect(screen.getByRole('button', { name: 'Bấm để nói' })).toBeTruthy();
        expect(screen.queryByText('Ich heiße Anna Lang.')).toBeNull();
        fireEvent.click(nut);
        const khoi = await screen.findByRole('region', { name: 'Tự chấm' });
        expect(within(khoi).getByText('Ich heiße Anna Lang.')).toBeTruthy();
        fireEvent.click(within(khoi).getByRole('checkbox', { name: 'Wie heißen Sie?' }));
        fireEvent.click(within(khoi).getByRole('radio', { name: /^Hiểu được/ }));
        fireEvent.click(within(khoi).getByRole('button', { name: 'Ghi điểm vào đề' }));
        expect(await screen.findByText('Đã ghi kết quả phần này vào đề.')).toBeTruthy();
        expect(goi.find((g) => g.method === 'POST')?.body).toEqual({ done: [true, false], language: 1 });
        unmount();

        mo1(SAN_SANG);
        expect(await screen.findByRole('button', { name: 'Bắt đầu nói' })).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Tự chấm (không dùng lượt AI)' }));
        expect(await screen.findByRole('region', { name: 'Tự chấm' })).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Bắt đầu nói' })).toBeNull();
    });
});
