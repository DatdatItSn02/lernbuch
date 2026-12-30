// Đề thi thử đợt 26 (mục 4b): khối ghi âm của chế độ thi: sẵn sàng → đang ghi (dải sóng, chữ app nghe được) → đã ghi.
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { batDauGhi, coMicro, LoiGhiAm } from '../../lib/ghiAm';
import { giaApi, type LanGoi } from '../../../test/fakeApi';
import { renderWith } from '../../../test/render';
import { KhoiGhiAm, type LuotGhi, type VuaGhi } from './KhoiGhiAm';

vi.mock('../../lib/ghiAm', async (goc) => ({ ...(await goc<typeof import('../../lib/ghiAm')>()), coMicro: vi.fn(), batDauGhi: vi.fn() }));

type Tuy = Parameters<typeof batDauGhi>[0];
let tuy: Tuy;
let phien: { dung: ReturnType<typeof vi.fn>; huy: ReturnType<typeof vi.fn> };
const BLOB = new Blob(['ghi']);
const WAV = new Uint8Array([77, 97, 110]);
const CHU: Record<number, string> = { 0: 'Guten Tag,', 1: 'ich heiße Linh.' };

beforeEach(() => {
    vi.mocked(coMicro).mockReturnValue(true);
    vi.mocked(batDauGhi).mockImplementation(async (t) => {
        tuy = t;
        phien = { dung: vi.fn(async () => BLOB), huy: vi.fn() };
        return { dung: phien.dung as () => Promise<Blob>, huy: phien.huy as () => void };
    });
});

function mo(doi: Partial<Parameters<typeof KhoiGhiAm>[0]> = {}, tuyen: Parameters<typeof giaApi>[0] = {}) {
    const goi: LanGoi[] = giaApi({ 'POST /api/v1/noi/16/nghe-tam': (body) => ({ json: { data: { seq: (body as { seq: number }).seq, text: CHU[(body as { seq: number }).seq] ?? '' } } }), ...tuyen });
    const onXong = vi.fn<(kq: VuaGhi) => void>();
    const onDangGhi = vi.fn();
    const onKhongMicro = vi.fn();
    const ra = renderWith(<KhoiGhiAm toiDaGiay={30} deNoi={16} da={null} url={null} ghiChu={{ san: 'Chỉ ghi một lần.', xong: 'AI chấm sau.' }} onXong={onXong} onDangGhi={onDangGhi} onKhongMicro={onKhongMicro} {...doi} />);
    return { goi, onXong, onDangGhi, onKhongMicro, ...ra };
}
const khoi = () => document.querySelector('[data-khoi-ghi]') as HTMLElement;
const batDau = async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Ghi âm' }));
    return screen.findByRole('button', { name: 'Dừng' });
};
const DA: LuotGhi = { giay: 17, chu: 'Guten Tag, ich heiße Linh.', song: [0.2, 0.8], im: false };

describe('KhoiGhiAm', () => {
    it('sẵn sàng: đồng hồ 0:00 trên số giây tối đa, dải sóng phẳng, một nút Ghi âm, dòng ghi chú', () => {
        mo();
        expect(khoi().dataset.o).toBe('san');
        expect(khoi().textContent).toContain('0:00 / 0:30');
        const cot = [...khoi().querySelectorAll<HTMLElement>('[data-song-tinh] i')];
        expect(cot).toHaveLength(44);
        expect(new Set(cot.map((c) => c.style.height))).toEqual(new Set(['7%']));
        expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Ghi âm']);
        expect(screen.getByText('Chỉ ghi một lần.')).toBeTruthy();
        expect(document.querySelector('[data-nghe-duoc]')).toBeNull();
    });

    it('đang ghi: đồng hồ đếm lên, dải sóng theo mức âm, tiêu điểm ở nút Dừng; ô "App nghe được" cao cố định, chữ hiện theo từng đoạn', async () => {
        const { goi, onDangGhi } = mo();
        const dung = await batDau();
        await waitFor(() => expect(document.activeElement).toBe(dung));
        expect(khoi().dataset.o).toBe('ghi');
        expect(onDangGhi).toHaveBeenLastCalledWith(true);
        expect(tuy.toiDaGiay).toBe(30);

        act(() => tuy.onGiay?.(8));
        expect(khoi().textContent).toContain('0:08 / 0:30');
        expect(screen.getByText('Đang ghi 8/30 giây').getAttribute('role')).toBe('status');
        act(() => {
            tuy.onMuc?.(0.5);
            tuy.onMuc?.(1);
        });
        const cot = [...khoi().querySelectorAll<HTMLElement>('[data-song] i')].map((c) => c.style.height);
        expect(cot).toHaveLength(44);
        expect(cot.slice(-2)).toEqual(['50%', '100%']);

        const o = document.querySelector('[data-nghe-duoc] p') as HTMLElement;
        expect(o.textContent).toBe('Đang nghe…');
        expect(o.getAttribute('aria-live')).toBe('polite');
        expect(o.className).toContain('h-[4.78rem]');
        expect(o.className).toContain('overflow-hidden');
        act(() => tuy.onDoan?.(WAV, 0));
        expect(await screen.findByText('Guten Tag,')).toBeTruthy();
        expect(o.getAttribute('lang')).toBe('de');
        act(() => tuy.onDoan?.(WAV, 1));
        expect(await screen.findByText('Guten Tag, ich heiße Linh.')).toBeTruthy();
        expect(goi.map((g) => g.body)).toEqual([{ audio: 'TWFu', seq: 0 }, { audio: 'TWFu', seq: 1 }]);
        // Nút Dừng đứng ngay dưới dải sóng, trên ô chữ: chữ dài ra không đẩy nút đi
        expect(dung.compareDocumentPosition(o) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('bấm Dừng: báo bản ghi, số giây, chữ đã nghe đủ, dải sóng 44 cột; hết ghi thì báo onDangGhi(false)', async () => {
        const { onXong, onDangGhi } = mo();
        const dung = await batDau();
        act(() => {
            tuy.onGiay?.(12);
            tuy.onMuc?.(0.25);
            tuy.onMuc?.(0.75);
            tuy.onDoan?.(WAV, 0);
        });
        await screen.findByText('Guten Tag,');
        fireEvent.click(dung);
        await waitFor(() => expect(onXong).toHaveBeenCalledTimes(1));
        const kq = onXong.mock.calls[0][0];
        expect(kq).toMatchObject({ blob: BLOB, giay: 12, chu: 'Guten Tag,', du: true, im: false });
        expect(kq.song).toHaveLength(44);
        expect(new Set(kq.song)).toEqual(new Set([0.25, 0.75]));
        expect(phien.dung).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(onDangGhi).toHaveBeenLastCalledWith(false));
        expect(khoi().dataset.o).toBe('san');
    });

    it('hết số giây tối đa thì tự dừng; hết giờ của phần thi (buocDung) cũng khép bản ghi lại', async () => {
        const a = mo();
        await batDau();
        await act(async () => tuy.onTuDung?.());
        await waitFor(() => expect(a.onXong).toHaveBeenCalledTimes(1));
        a.unmount();

        giaApi({});
        const onXong = vi.fn<(kq: VuaGhi) => void>();
        function PhongThi() {
            const [hetGio, setHetGio] = useState(false);
            return (
                <>
                    <button type="button" onClick={() => setHetGio(true)}>
                        hết giờ
                    </button>
                    <KhoiGhiAm toiDaGiay={30} deNoi={null} da={null} url={null} ghiChu={{ san: '', xong: '' }} onXong={onXong} buocDung={hetGio} />
                </>
            );
        }
        renderWith(<PhongThi />);
        await batDau();
        act(() => tuy.onGiay?.(5));
        fireEvent.click(screen.getByRole('button', { name: 'hết giờ' }));
        await waitFor(() => expect(onXong).toHaveBeenCalledTimes(1));
        expect(onXong.mock.calls[0][0].giay).toBe(5);
    });

    it('máy chủ không nhận chữ được nữa: báo ngay trong ô, vẫn ghi âm; bản ghi vẫn được báo, chữ thiếu thì du là false', async () => {
        const { onXong } = mo({}, { 'POST /api/v1/noi/16/nghe-tam': () => ({ status: 429, json: { code: 'nghe_tam_tam_tat', message: '' } }) });
        const dung = await batDau();
        act(() => {
            tuy.onMuc?.(0.4);
            tuy.onDoan?.(WAV, 0);
        });
        expect(await screen.findByText('Chưa hiện được phần chữ, nhưng app vẫn đang ghi âm.')).toBeTruthy();
        expect(khoi().dataset.o).toBe('ghi');
        fireEvent.click(dung);
        await waitFor(() => expect(onXong).toHaveBeenCalledTimes(1));
        // Không có chữ vì máy chủ từ chối, không phải vì im lặng: lượt chấm vẫn được gửi
        expect(onXong.mock.calls[0][0]).toMatchObject({ chu: '', du: false, im: false });
    });

    it('im lặng: máy đo chạy mà micro không lên mức âm nào, hoặc mọi đoạn có tiếng đều không ra chữ, thì báo im để được ghi lại', async () => {
        const a = mo();
        const dungA = await batDau();
        act(() => {
            for (let k = 0; k < 6; k++) tuy.onMuc?.(k % 2 ? 0.01 : 0);
        });
        fireEvent.click(dungA);
        await waitFor(() => expect(a.onXong).toHaveBeenCalledTimes(1));
        expect(a.onXong.mock.calls[0][0]).toMatchObject({ chu: '', du: true, im: true });
        a.unmount();

        // Máy đo không chạy (không có số đo nào, không cắt được đoạn nào): không kết luận là im, bản ghi vẫn được tính
        const d = mo();
        fireEvent.click(await batDau());
        await waitFor(() => expect(d.onXong).toHaveBeenCalledTimes(1));
        expect(d.onXong.mock.calls[0][0]).toMatchObject({ chu: '', du: true, im: false });
        d.unmount();

        const b = mo();
        const dung = await batDau();
        act(() => {
            tuy.onMuc?.(0.6);
            tuy.onDoan?.(WAV, 7);
        });
        await waitFor(() => expect(b.goi).toHaveLength(1));
        fireEvent.click(dung);
        await waitFor(() => expect(b.onXong).toHaveBeenCalledTimes(1));
        expect(b.onXong.mock.calls[0][0]).toMatchObject({ chu: '', du: true, im: true });
        b.unmount();

        // Máy không cắt được đoạn nào nhưng micro có tiếng: không coi là im
        const c = mo();
        const dungC = await batDau();
        act(() => tuy.onMuc?.(0.6));
        fireEvent.click(dungC);
        await waitFor(() => expect(c.onXong).toHaveBeenCalledTimes(1));
        expect(c.onXong.mock.calls[0][0]).toMatchObject({ chu: '', du: true, im: false });
    });

    it('tài khoản không dùng được AI (deNoi null): chỉ có dải sóng, không có ô chữ, không gọi máy chủ; bài nói dài hiện mốc tối thiểu', async () => {
        const { goi, onXong } = mo({ deNoi: null, toiThieuGiay: 150, toiDaGiay: 210 });
        const dung = await batDau();
        expect(tuy.onDoan).toBeUndefined();
        expect(document.querySelector('[data-nghe-duoc]')).toBeNull();
        expect(khoi().querySelector('[data-song]')).toBeTruthy();
        expect(screen.getByText('Nói ít nhất 2:30.')).toBeTruthy();
        act(() => {
            tuy.onGiay?.(150);
            tuy.onMuc?.(0.5);
        });
        expect(screen.queryByText('Nói ít nhất 2:30.')).toBeNull();
        fireEvent.click(dung);
        await waitFor(() => expect(onXong).toHaveBeenCalledTimes(1));
        expect(onXong.mock.calls[0][0]).toMatchObject({ chu: '', du: false, im: false, giay: 150 });
        expect(goi).toEqual([]);
    });

    it('tài khoản không dùng được AI mà bản ghi im lặng: câu báo micro và nút Ghi lại', () => {
        mo({ deNoi: null, da: { giay: 8, chu: '', song: [], im: true } });
        expect(screen.getByText('Micro chưa thu được tiếng nào. Kiểm tra micro rồi ghi lại.')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Ghi lại' })).toBeTruthy();
        expect(document.querySelector('[data-nghe-duoc]')).toBeNull();
    });

    it('đã ghi: số giây, nút nghe lại khi bản ghi còn trong bộ nhớ, đủ chữ app nghe được, dòng ghi chú; không còn nút ghi', () => {
        mo({ da: DA, url: 'blob:ban-ghi' });
        expect(khoi().dataset.o).toBe('xong');
        expect(screen.getByText('Đã ghi 0:17')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Nghe lại bản ghi của bạn' })).toBeTruthy();
        expect(document.querySelector('audio')?.getAttribute('src')).toBe('blob:ban-ghi');
        expect(screen.getByText('Guten Tag, ich heiße Linh.').getAttribute('lang')).toBe('de');
        expect(khoi().querySelectorAll('[data-song-tinh] i')).toHaveLength(44);
        expect(screen.getByText('AI chấm sau.')).toBeTruthy();
        expect(screen.queryByRole('button', { name: /Ghi/ })).toBeNull();
    });

    it('đã ghi mà bản ghi không còn (tải lại trang): không có nút nghe lại', () => {
        mo({ da: DA, url: null });
        expect(screen.queryByRole('button', { name: 'Nghe lại bản ghi của bạn' })).toBeNull();
        expect(screen.getByText('Đã ghi 0:17')).toBeTruthy();
    });

    it('app không nghe được chữ nào, hoặc ghi dưới 3 giây: câu báo và nút Ghi lại (ghi lại được)', async () => {
        const a = mo({ da: { giay: 6, chu: '', song: [], im: true } });
        expect(screen.getByText('Chưa nghe được chữ nào. Kiểm tra micro rồi ghi lại.')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Ghi lại' }));
        expect(await screen.findByRole('button', { name: 'Dừng' })).toBeTruthy();
        a.unmount();

        mo({ da: { giay: 2, chu: 'Hallo.', song: [0.5], im: false } });
        expect(screen.getByRole('button', { name: 'Ghi lại' })).toBeTruthy();
        expect(screen.queryByText('AI chấm sau.')).toBeNull();
    });

    it('micro bị từ chối: câu báo, Thử lại, và "Tôi đã nói xong" để vẫn tự chấm được; máy không có micro cũng vậy', async () => {
        vi.mocked(batDauGhi).mockRejectedValueOnce(new LoiGhiAm('tu-choi'));
        const a = mo();
        fireEvent.click(screen.getByRole('button', { name: 'Ghi âm' }));
        expect((await screen.findByText('Trình duyệt chưa được phép dùng micro. Bạn hãy cho phép trong cài đặt của trình duyệt.')).getAttribute('role')).toBe('alert');
        expect(khoi().dataset.o).toBe('loi');
        fireEvent.click(screen.getByRole('button', { name: 'Tôi đã nói xong' }));
        expect(a.onKhongMicro).toHaveBeenCalledTimes(1);
        fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
        expect(await screen.findByRole('button', { name: 'Dừng' })).toBeTruthy();
        a.unmount();

        vi.mocked(coMicro).mockReturnValue(false);
        const b = mo();
        expect(screen.getByText('Máy này không có micro.')).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Ghi âm' })).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Tôi đã nói xong' }));
        expect(b.onKhongMicro).toHaveBeenCalledTimes(1);
    });

    it('rời màn khi đang ghi: tắt micro, không báo bản ghi', async () => {
        const { onXong, unmount } = mo();
        await batDau();
        unmount();
        expect(phien.huy).toHaveBeenCalledTimes(1);
        expect(onXong).not.toHaveBeenCalled();
    });
});
