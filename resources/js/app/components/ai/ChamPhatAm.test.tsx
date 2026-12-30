import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TrangThaiAi, TrangThaiPhatAm } from '../../lib/ai';
import { batDauGhi, coMicro, LoiGhiAm, sangWav16k } from '../../lib/ghiAm';
import { coNhanGiong, nhanGiong, type KetQuaNhanGiong } from '../../lib/nhanGiong';
import type { KetQuaPhatAm } from '../../lib/phatAm';
import { StoreProvider, initialState } from '../../state/store';
import { TaiKhoanProvider } from '../../state/taiKhoan';
import { SAN_SANG } from '../../../test/aiGia';
import { giaApi, toiMau, type LanGoi, type Tuyen } from '../../../test/fakeApi';
import { NutPhatAm } from './ChamPhatAm';

// Mục tự kiểm 13 và 14 (giao diện): nút chấm phát âm, kết quả từng từ, các lỗi micro và lượt, bản dự phòng; micro luôn tắt.

vi.mock('../../lib/ghiAm', async (goc) => ({ ...(await goc<typeof import('../../lib/ghiAm')>()), coMicro: vi.fn(), batDauGhi: vi.fn(), sangWav16k: vi.fn() }));
vi.mock('../../lib/nhanGiong', () => ({ coNhanGiong: vi.fn(), nhanGiong: vi.fn() }));

const PRON: TrangThaiPhatAm = { mode: 'azure', limit: 20, used: 2, reset_at: 1764262800, max_seconds: 15 };
const san = (pron: Partial<TrangThaiPhatAm> = {}): TrangThaiAi => ({ ...SAN_SANG, state: 'ready', consent_version: '2026-11', pron: { ...PRON, ...pron } }) as TrangThaiAi;

const KQ: KetQuaPhatAm = {
    status: 'ok',
    reason: null,
    overall: 84,
    accuracy: 80,
    fluency: 92,
    completeness: 75,
    reference: 'Ich möchte zwei Brötchen',
    words: [
        { word: 'Ich', score: 95, error: 'none' },
        { word: 'möchte', score: 40, error: 'mispronounced', phonemes: [{ p: 'm', score: 90 }, { p: 'ø', score: 20 }] },
        { word: 'zwei', score: 0, error: 'omitted' },
        { word: 'bitte', score: 60, error: 'inserted' },
    ],
};
const META = { limit: 20, used: 3, remaining: 17, reset_at: 1764262800, mode: 'azure' };

let ketXuat: ReturnType<typeof render>;

type PhienGia = { dung: ReturnType<typeof vi.fn>; huy: ReturnType<typeof vi.fn>; tuDung: () => void; giay: (g: number) => void };
let phien: PhienGia;

function giaGhi() {
    vi.mocked(coMicro).mockReturnValue(true);
    vi.mocked(batDauGhi).mockImplementation(async ({ onGiay, onTuDung }) => {
        phien = { dung: vi.fn(async () => new Blob(['ghi'])), huy: vi.fn(), tuDung: () => onTuDung?.(), giay: (g) => onGiay?.(g) };
        return { dung: phien.dung as () => Promise<Blob>, huy: phien.huy as () => void };
    });
    vi.mocked(sangWav16k).mockResolvedValue(new Uint8Array([77, 97, 110]));
}

function mo(ai: TrangThaiAi | { state: 'hidden' }, tuyen: Record<string, Tuyen> = {}, props: Partial<Parameters<typeof NutPhatAm>[0]> = { cardId: 7 }): LanGoi[] {
    const goi = giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai: ai as TrangThaiAi }) } }), ...tuyen });
    ketXuat = render(
        <StoreProvider initial={initialState()}>
            <TaiKhoanProvider>
                <NutPhatAm chu="Ich möchte zwei Brötchen" {...props} />
                <p>tải xong</p>
            </TaiKhoanProvider>
        </StoreProvider>,
    );
    return goi;
}
const daGui = (goi: LanGoi[], duong: string) => goi.filter((g) => g.method === 'POST' && g.url === `/api/v1${duong}`);
const nut = () => screen.findByRole('button', { name: 'Đọc và chấm phát âm' });

beforeEach(() => {
    giaGhi();
    vi.mocked(coNhanGiong).mockReturnValue(false);
});
afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
});

describe('khi nào có nút', () => {
    it.each([
        ['AI ẩn', { state: 'hidden' } as const],
        ['chưa đồng ý', { state: 'need_consent', min_age: 16, consent_version: '2026-11' } as TrangThaiAi],
        ['phát âm tắt', san({ mode: 'off' })],
        ['sẵn sàng nhưng thiếu khối pron', SAN_SANG],
    ])('%s: không có nút', async (_ten, ai) => {
        const goi = mo(ai);
        await waitFor(() => expect(goi.some((g) => g.url === '/api/v1/toi')).toBe(true));
        await screen.findByText('tải xong');
        await new Promise((r) => setTimeout(r, 20));
        expect(screen.queryByRole('button', { name: 'Đọc và chấm phát âm' })).toBeNull();
    });
});

describe('chấm bằng Azure', () => {
    it('ghi rồi Dừng: gửi đúng thân (card_id, WAV base64), hiện bốn điểm và nhãn chữ ở từ sai, bỏ sót, đọc thừa; micro đã tắt', async () => {
        const goi = mo(san(), { 'POST /api/v1/ai/phat-am': () => ({ json: { data: KQ, meta: META } }) });
        fireEvent.click(await nut());
        await waitFor(() => expect(batDauGhi).toHaveBeenCalledWith(expect.objectContaining({ toiDaGiay: 15 })));
        act(() => phien.giay(3));
        expect(screen.getByRole('status').textContent).toBe('Đang ghi 3/15 giây');
        fireEvent.click(screen.getByRole('button', { name: 'Dừng' }));

        expect(await screen.findByText('Điểm phát âm')).toBeTruthy();
        expect(daGui(goi, '/ai/phat-am')[0].body).toEqual({ card_id: 7, audio: 'TWFu' });
        expect(phien.dung).toHaveBeenCalledTimes(1);
        expect(screen.getByText('84')).toBeTruthy();
        expect(screen.getByText('Chính xác').nextSibling?.textContent).toBe('80');
        expect(screen.getByText('Trôi chảy').nextSibling?.textContent).toBe('92');
        expect(screen.getByText('Đầy đủ').nextSibling?.textContent).toBe('75');
        expect(screen.getByText('(đọc chưa đúng)')).toBeTruthy();
        expect(screen.getByText('(bỏ sót)')).toBeTruthy();
        expect(screen.getByText('(đọc thừa)')).toBeTruthy();
        expect(screen.getByText('Còn 17 lượt chấm phát âm hôm nay.')).toBeTruthy();
        // Đợt 27f: nghe bản mình và bài mẫu bằng hai nút ngắn cạnh nhau
        expect((await screen.findByRole('button', { name: 'Bạn: Nghe lại bài vừa ghi' })).textContent).toBe('Bạn');
        expect(screen.getByRole('button', { name: 'Mẫu' })).toBeTruthy();

        const am = screen.getByRole('button', { name: 'Điểm từng âm của “möchte”' });
        expect(am.getAttribute('aria-expanded')).toBe('false');
        fireEvent.click(am);
        expect(am.getAttribute('aria-expanded')).toBe('true');
        expect(screen.getByText('ø 20')).toBeTruthy();
    });

    it('đợt 27f: mỗi lúc mở điểm từng âm của một từ; bấm lại thì đóng; âm yếu có màu', async () => {
        const kq = { ...KQ, words: [{ word: 'Ich', score: 95, error: 'none' as const, phonemes: [{ p: 'ɪ', score: 97 }] }, KQ.words[1]] };
        mo(san(), { 'POST /api/v1/ai/phat-am': () => ({ json: { data: kq, meta: META } }) });
        fireEvent.click(await nut());
        await waitFor(() => expect(batDauGhi).toHaveBeenCalled());
        await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Dừng' })));
        const ich = await screen.findByRole('button', { name: 'Điểm từng âm của “Ich”' });
        const moechte = screen.getByRole('button', { name: 'Điểm từng âm của “möchte”' });
        fireEvent.click(ich);
        expect(screen.getByText('ɪ 97').className).not.toContain('danger');
        fireEvent.click(moechte);
        expect(ich.getAttribute('aria-expanded')).toBe('false');
        expect(screen.queryByText('ɪ 97')).toBeNull();
        expect(screen.getByText('ø 20').className).toContain('danger');
        expect(screen.getByText('m 90').className).not.toContain('danger');
        fireEvent.click(moechte);
        expect(screen.queryByText('ø 20')).toBeNull();
    });

    it('câu ví dụ gửi example_id; tự dừng khi đủ giây thì gửi ngay; Đọc lại bắt đầu lượt mới', async () => {
        const goi = mo(san({ max_seconds: 10 }), { 'POST /api/v1/ai/phat-am': () => ({ json: { data: KQ, meta: META } }) }, { exampleId: 31, nhan: 'Đọc câu này và chấm phát âm' });
        fireEvent.click(await screen.findByRole('button', { name: 'Đọc câu này và chấm phát âm' }));
        await waitFor(() => expect(batDauGhi).toHaveBeenCalledWith(expect.objectContaining({ toiDaGiay: 10 })));
        act(() => phien.tuDung());
        expect(await screen.findByText('Điểm phát âm')).toBeTruthy();
        expect(daGui(goi, '/ai/phat-am')[0].body).toEqual({ example_id: 31, audio: 'TWFu' });

        fireEvent.click(screen.getByRole('button', { name: 'Đọc lại' }));
        await waitFor(() => expect(batDauGhi).toHaveBeenCalledTimes(2));
        expect(screen.getByRole('button', { name: 'Dừng' })).toBeTruthy();
    });

    it.each([
        ['silence', 'Chưa nghe thấy tiếng. Bạn đọc to hơn và lại gần micro hơn nhé.'],
        ['noise', 'Xung quanh ồn quá nên chưa nghe rõ. Bạn thử lại ở nơi yên tĩnh hơn nhé.'],
    ])('kết quả rỗng (%s) hiện đúng câu', async (lyDo, cau) => {
        mo(san(), { 'POST /api/v1/ai/phat-am': () => ({ json: { data: { ...KQ, status: 'empty', reason: lyDo, overall: null, words: [] }, meta: META } }) });
        fireEvent.click(await nut());
        await waitFor(() => expect(batDauGhi).toHaveBeenCalled());
        fireEvent.click(screen.getByRole('button', { name: 'Dừng' }));
        expect((await screen.findByRole('alert')).textContent).toBe(cau);
        expect(screen.queryByText('Điểm phát âm')).toBeNull();
    });

    it.each([
        ['tu-choi', 'Trình duyệt chưa được phép dùng micro. Bạn hãy cho phép trong cài đặt của trình duyệt.'],
        ['khong-co', 'Máy này không có micro.'],
    ] as const)('micro báo %s: hiện câu, không gửi gì', async (loai, cau) => {
        vi.mocked(batDauGhi).mockRejectedValue(new LoiGhiAm(loai));
        const goi = mo(san());
        fireEvent.click(await nut());
        expect((await screen.findByRole('alert')).textContent).toBe(cau);
        expect(daGui(goi, '/ai/phat-am')).toHaveLength(0);
    });

    it('trình duyệt không có micro: báo ngay, không xin quyền', async () => {
        vi.mocked(coMicro).mockReturnValue(false);
        mo(san());
        fireEvent.click(await nut());
        expect((await screen.findByRole('alert')).textContent).toBe('Máy này không có micro.');
        expect(batDauGhi).not.toHaveBeenCalled();
    });

    it('429 hết lượt: hiện câu của máy chủ và giờ có lượt mới', async () => {
        mo(san(), {
            'POST /api/v1/ai/phat-am': () => ({ status: 429, json: { code: 'phat_am_het_luot', message: 'Bạn đã dùng hết lượt chấm phát âm hôm nay.', reset_at: 1764262800 } }),
        });
        fireEvent.click(await nut());
        await waitFor(() => expect(batDauGhi).toHaveBeenCalled());
        fireEvent.click(screen.getByRole('button', { name: 'Dừng' }));
        const loi = await screen.findByRole('alert');
        expect(loi.textContent).toContain('Bạn đã dùng hết lượt chấm phát âm hôm nay.');
        expect(loi.textContent).toMatch(/Sẽ có lượt mới lúc \d{2}:\d{2}/);
    });

    it('409 đổi cách chấm: tải lại hồ sơ', async () => {
        const goi = mo(san(), { 'POST /api/v1/ai/phat-am': () => ({ status: 409, json: { code: 'phat_am_doi_che_do', message: 'Cách chấm phát âm vừa đổi. Hãy đọc lại.' } }) });
        fireEvent.click(await nut());
        await waitFor(() => expect(batDauGhi).toHaveBeenCalled());
        fireEvent.click(screen.getByRole('button', { name: 'Dừng' }));
        expect((await screen.findByRole('alert')).textContent).toContain('Cách chấm phát âm vừa đổi.');
        await waitFor(() => expect(goi.filter((g) => g.method === 'GET' && g.url === '/api/v1/toi')).toHaveLength(2));
    });

    it('rời trang khi đang ghi: huỷ phiên ghi (micro tắt), không gửi gì', async () => {
        const goi = mo(san());
        fireEvent.click(await nut());
        await waitFor(() => expect(batDauGhi).toHaveBeenCalled());
        await waitFor(() => expect(screen.getByRole('button', { name: 'Dừng' })).toBeTruthy());
        ketXuat.unmount();
        expect(phien.huy).toHaveBeenCalledTimes(1);
        expect(daGui(goi, '/ai/phat-am')).toHaveLength(0);
    });
});

describe('ghiAm (bản thật, micro và MediaRecorder giả)', () => {
    type MayGia = { state: string; mimeType: string; ondataavailable: ((e: { data: Blob }) => void) | null; onstop: (() => void) | null; onerror: (() => void) | null; start(): void; stop(): void };
    let rang: { stop: ReturnType<typeof vi.fn> };
    let may: MayGia;

    beforeEach(() => {
        vi.useFakeTimers();
        rang = { stop: vi.fn() };
        vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: vi.fn(async () => ({ getTracks: () => [rang] })) } });
        vi.stubGlobal(
            'MediaRecorder',
            class {
                state = 'inactive';
                mimeType = 'audio/webm';
                ondataavailable: MayGia['ondataavailable'] = null;
                onstop: MayGia['onstop'] = null;
                onerror: MayGia['onerror'] = null;
                constructor() {
                    may = this as unknown as MayGia;
                }
                start() {
                    this.state = 'recording';
                }
                stop() {
                    this.state = 'inactive';
                    this.ondataavailable?.({ data: new Blob(['a']) });
                    this.onstop?.();
                }
            },
        );
    });
    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    const that = async () => vi.importActual<typeof import('../../lib/ghiAm')>('../../lib/ghiAm');

    it('tự dừng khi đủ giây, báo từng giây, trả bản ghi và tắt micro', async () => {
        const { batDauGhi: ghi } = await that();
        const giay: number[] = [];
        const tuDung = vi.fn();
        const p = await ghi({ toiDaGiay: 3, onGiay: (g) => giay.push(g), onTuDung: tuDung });
        expect(may.state).toBe('recording');
        await vi.advanceTimersByTimeAsync(3000);
        expect(giay).toEqual([1, 2, 3]);
        expect(tuDung).toHaveBeenCalledTimes(1);
        expect(rang.stop).toHaveBeenCalled();
        expect((await p.dung()).size).toBe(1);
    });

    it('dừng tay và huỷ đều tắt micro; từ chối quyền ném tu-choi', async () => {
        const { batDauGhi: ghi, LoiGhiAm: Loi } = await that();
        const p = await ghi({ toiDaGiay: 15 });
        await p.dung();
        expect(rang.stop).toHaveBeenCalledTimes(1);

        const q = await ghi({ toiDaGiay: 15 });
        q.huy();
        expect(rang.stop).toHaveBeenCalledTimes(2);
        expect(may.state).toBe('inactive');

        vi.mocked(navigator.mediaDevices.getUserMedia).mockRejectedValueOnce(Object.assign(new Error('x'), { name: 'NotAllowedError' }));
        await expect(ghi({ toiDaGiay: 15 })).rejects.toEqual(new Loi('tu-choi'));
        vi.mocked(navigator.mediaDevices.getUserMedia).mockRejectedValueOnce(Object.assign(new Error('x'), { name: 'NotFoundError' }));
        await expect(ghi({ toiDaGiay: 15 })).rejects.toMatchObject({ loai: 'khong-co' });
    });

    it('MediaRecorder báo lỗi giữa chừng: micro vẫn tắt, dung() ném lỗi', async () => {
        const { batDauGhi: ghi } = await that();
        const p = await ghi({ toiDaGiay: 15 });
        may.onerror?.();
        expect(rang.stop).toHaveBeenCalledTimes(1);
        await expect(p.dung()).rejects.toMatchObject({ loai: 'loi' });
    });
});

describe('bản dự phòng (trình duyệt nhận giọng)', () => {
    it('có nhận giọng: gửi chữ nghe được tới du-phong, hiện chữ đó và nhãn "chưa nghe ra", không có điểm', async () => {
        vi.mocked(coNhanGiong).mockReturnValue(true);
        vi.mocked(nhanGiong).mockReturnValue({ ketQua: Promise.resolve<KetQuaNhanGiong>({ text: 'ich möchte brötchen' }), dung: vi.fn(), huy: vi.fn() });
        const goi = mo(san({ mode: 'browser' }), {
            'POST /api/v1/ai/phat-am/du-phong': () => ({
                json: { data: { status: 'ok', reference: 'Ich möchte zwei Brötchen', words: [{ word: 'Ich', heard: true }, { word: 'möchte', heard: true }, { word: 'zwei', heard: false }, { word: 'Brötchen', heard: true }] }, meta: { mode: 'browser' } },
            }),
        });
        fireEvent.click(await nut());
        expect(await screen.findByText('Trình duyệt nghe được:')).toBeTruthy();
        expect(daGui(goi, '/ai/phat-am/du-phong')[0].body).toEqual({ card_id: 7, heard: 'ich möchte brötchen' });
        expect(screen.getByText('ich möchte brötchen')).toBeTruthy();
        expect(screen.getAllByText('(chưa nghe ra)')).toHaveLength(1);
        expect(screen.getByText('Trình duyệt nhận giọng thay nên không có điểm số.')).toBeTruthy();
        expect(screen.queryByText('Điểm phát âm')).toBeNull();
        expect(batDauGhi).not.toHaveBeenCalled();
        expect(daGui(goi, '/ai/phat-am')).toHaveLength(0);
    });

    it('nhận giọng không nghe được gì: hiện câu im lặng, không gửi', async () => {
        vi.mocked(coNhanGiong).mockReturnValue(true);
        vi.mocked(nhanGiong).mockReturnValue({ ketQua: Promise.resolve<KetQuaNhanGiong>({ loi: 'khong-nghe' }), dung: vi.fn(), huy: vi.fn() });
        const goi = mo(san({ mode: 'browser' }));
        fireEvent.click(await nut());
        expect((await screen.findByRole('alert')).textContent).toBe('Chưa nghe thấy tiếng. Bạn đọc to hơn và lại gần micro hơn nhé.');
        expect(daGui(goi, '/ai/phat-am/du-phong')).toHaveLength(0);
    });

    it('không có nhận giọng: báo tự so và có nút nghe mẫu, không có nút ghi', async () => {
        mo(san({ mode: 'browser' }));
        expect(await screen.findByText('Trình duyệt này không nhận được giọng nói. Bạn nghe mẫu rồi tự so nhé.')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Nghe' })).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Đọc và chấm phát âm' })).toBeNull();
    });
});
