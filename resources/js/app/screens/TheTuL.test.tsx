import 'fake-indexeddb/auto';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SAN_SANG } from '../../test/aiGia';
import { toiMau, type Tuyen } from '../../test/fakeApi';
import { fakeSpeech } from '../../test/fakeSpeech';
import { giaNoiDung, tuyenThe } from '../../test/noiDungGia';
import { renderAppCoTaiKhoan } from '../../test/render';
import { batDauGhi, coMicro } from '../lib/ghiAm';

// Giao diện L, đợt 27f (docs/viec-giao-dien-l-dot-27.md mục 6): thẻ từ gọn trong một màn. Đầu thẻ một hàng nút, ghi âm chỉ khi có bài
// mẫu, việc ít dùng trong phiếu ba chấm, sang thẻ khác bằng phím mũi tên.

vi.mock('../lib/ghiAm', async (goc) => ({ ...(await goc<typeof import('../lib/ghiAm')>()), batDauGhi: vi.fn(), coMicro: vi.fn(() => true) }));

const TOI: Record<string, Tuyen> = { 'GET /api/v1/toi': () => ({ json: { data: toiMau() } }) };
const BA_THE = { ...tuyenThe(1), ...tuyenThe(2), ...tuyenThe(3) };

async function mo(id: number, tuyen: Record<string, Tuyen> = BA_THE, toi = TOI) {
    const goi = giaNoiDung({ ...toi, ...tuyen });
    renderAppCoTaiKhoan(`/tu/${id}`);
    await screen.findByRole('heading', { level: 1 });
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Đánh dấu sao' })).toBeTruthy());
    return goi;
}
const tuDangMo = () => screen.getByRole('heading', { level: 1 }).textContent;
const nutGhi = () => screen.queryByRole('button', { name: 'Ghi âm và nghe lại' });
const moThem = async () => {
    fireEvent.click(await screen.findByRole('button', { name: 'Thêm lựa chọn' }));
    return screen.getByRole('dialog');
};

beforeEach(() => {
    document.documentElement.dataset.skin = 'l';
    vi.mocked(coMicro).mockReturnValue(true);
    vi.mocked(batDauGhi).mockReset();
    vi.mocked(batDauGhi).mockResolvedValue({ dung: () => Promise.resolve(new Blob(['x'])), huy: () => {} });
});
afterEach(() => {
    delete document.documentElement.dataset.skin;
});

describe('Đầu thẻ', () => {
    it('một hàng nút: nghe, nghe chậm, sao, thêm lựa chọn; việc ít dùng không còn nằm trên trang', async () => {
        await mo(1);
        await screen.findByRole('button', { name: 'Thêm lựa chọn' });
        const dau = document.querySelector('[data-dau-the]') as HTMLElement;
        expect(within(dau).getAllByRole('button').map((x) => x.getAttribute('aria-label') ?? x.textContent)).toEqual(['Xem ảnh lớn', 'Nghe', 'Nghe chậm', 'Đánh dấu sao', 'Thêm lựa chọn']);
        for (const ten of [/Tạm ngưng thẻ này/, 'Thêm vào bộ', /^Báo lỗi/]) expect(screen.queryByRole('button', { name: ten })).toBeNull();
    });

    it('ảnh nhỏ cạnh từ: bấm thì xem lớn trong phiếu; ảnh hỏng thì ẩn, không để ô trống', async () => {
        await mo(1);
        const anh = screen.getByRole('button', { name: 'Xem ảnh lớn' });
        fireEvent.click(anh);
        const phieu = screen.getByRole('dialog', { name: 'das Brötchen' });
        expect(phieu.querySelector('img')?.getAttribute('src')).toBe('/anh-tu/brot.jpg');
        fireEvent.keyDown(document, { key: 'Escape' });
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(document.activeElement).toBe(anh);
        fireEvent.error(anh.querySelector('img') as HTMLImageElement);
        expect(screen.queryByRole('button', { name: 'Xem ảnh lớn' })).toBeNull();
    });

    it('thẻ câu không có tab Ngữ pháp; thẻ danh từ thì có', async () => {
        await mo(7, tuyenThe(7));
        expect(screen.getAllByRole('tab').map((x) => x.textContent)).toEqual(['Nghĩa và ví dụ', 'Ghi chú']);
    });

    it('nút sao vẫn gửi PUT so-tay và đổi aria-pressed', async () => {
        const goi = await mo(1, { ...BA_THE, 'PUT /api/v1/the/1/so-tay': (b) => ({ json: { data: { starred: (b as { starred: boolean }).starred, note: null } } }) });
        const sao = screen.getByRole('button', { name: 'Đánh dấu sao' });
        fireEvent.click(sao);
        expect(sao.getAttribute('aria-pressed')).toBe('true');
        await waitFor(() => expect(goi.find((g) => g.method === 'PUT')?.url).toBe('/api/v1/the/1/so-tay'));
    });
});

describe('Ghi âm và nghe lại: chỉ khi có bài mẫu', () => {
    it('máy không có giọng tiếng Đức và thẻ không có file âm thanh: không có nút ghi âm', async () => {
        fakeSpeech([{ lang: 'vi-VN', name: 'Linh' }]);
        await mo(1);
        expect(nutGhi()).toBeNull();
    });

    it('giọng của trình duyệt nạp trễ một nhịp: có giọng Đức thì nút hiện ra', async () => {
        const giong = fakeSpeech([]);
        await mo(1);
        expect(nutGhi()).toBeNull();
        act(() => giong.doiGiong([{ lang: 'de-DE', name: 'Anna' }]));
        expect(nutGhi()).toBeTruthy();
    });

    it('không có giọng nhưng thẻ có file âm thanh: có nút', async () => {
        await mo(1, tuyenThe(1, { audio: '/am-thanh/1.mp3' }));
        expect(nutGhi()).toBeTruthy();
    });

    it('trình duyệt không có micro: không có nút', async () => {
        vi.mocked(coMicro).mockReturnValue(false);
        fakeSpeech();
        await mo(1);
        expect(nutGhi()).toBeNull();
    });

    it('bấm micro là ghi luôn trong khung gọn dưới hàng nút; bấm lần nữa thì đóng', async () => {
        fakeSpeech();
        await mo(1);
        const nut = nutGhi() as HTMLElement;
        expect(nut.getAttribute('aria-expanded')).toBe('false');
        await act(async () => void fireEvent.click(nut));
        expect(nut.getAttribute('aria-expanded')).toBe('true');
        expect(document.querySelector('[data-ghi-nghe]')?.getAttribute('data-ghi-nghe')).toBe('ghi');
        expect(vi.mocked(batDauGhi).mock.lastCall?.[0].toiDaGiay).toBe(15);
        expect(screen.getByText('0:00 / 0:15')).toBeTruthy();
        fireEvent.click(nut);
        expect(document.querySelector('[data-ghi-nghe]')).toBeNull();
    });

    describe('máy chấm phát âm đang bật', () => {
        const PRON = { mode: 'azure', limit: 20, used: 2, reset_at: 1764262800, max_seconds: 12 };
        const TOI_CHAM: Record<string, Tuyen> = { 'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai: { ...SAN_SANG, pron: PRON } as never }) } }) };
        const the = tuyenThe(1, { examples: [{ id: 11, sentence: 'Die Brötchen sind frisch.', translations: {} }] });

        it('nút micro của thẻ và của câu ví dụ mở khung chấm và ghi luôn, mỗi lần bấm một lượt', async () => {
            fakeSpeech();
            await mo(1, the, TOI_CHAM);
            await act(async () => void fireEvent.click(await screen.findByRole('button', { name: 'Đọc và chấm phát âm' })));
            expect(batDauGhi).toHaveBeenCalledOnce();
            expect(vi.mocked(batDauGhi).mock.lastCall?.[0].toiDaGiay).toBe(12);
            expect(screen.getByRole('button', { name: 'Dừng' })).toBeTruthy();
            const cau = screen.getByRole('button', { name: 'Đọc câu này và chấm phát âm' });
            await act(async () => void fireEvent.click(cau));
            expect(cau.getAttribute('aria-expanded')).toBe('true');
            expect(batDauGhi).toHaveBeenCalledTimes(2);
        });

        it('không có giọng mẫu: không mời đọc cả từ lẫn câu', async () => {
            fakeSpeech([]);
            await mo(1, the, TOI_CHAM);
            await screen.findByRole('button', { name: /^AI phân tích từ này/ });
            expect(screen.queryByRole('button', { name: /chấm phát âm/ })).toBeNull();
            expect(nutGhi()).toBeNull();
        });
    });
});

describe('Phiếu ba chấm', () => {
    const doiNgung: Tuyen = (b) => ({ json: { data: { suspended: (b as { suspended: boolean }).suspended } } });

    it('tạm ngưng: gửi lên, phiếu đóng, thẻ có dòng Đang tạm ngưng; bấm Học lại thì hết', async () => {
        const goi = await mo(1, { ...BA_THE, 'PUT /api/v1/the/1/tam-ngung': doiNgung });
        const phieu = await moThem();
        expect(within(phieu).getAllByRole('listitem').map((x) => x.querySelector('.font-bold')?.textContent)).toEqual(['Thêm vào bộ', 'Tạm ngưng thẻ này', 'Báo lỗi']);
        fireEvent.click(within(phieu).getByRole('button', { name: /^Tạm ngưng thẻ này/ }));
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        const dong = screen.getByText('Đang tạm ngưng');
        expect(dong.getAttribute('role')).toBe('status');
        fireEvent.click(screen.getByRole('button', { name: 'Học lại' }));
        await waitFor(() => expect(screen.queryByText('Đang tạm ngưng')).toBeNull());
        expect(goi.filter((g) => g.method === 'PUT').map((g) => g.body)).toEqual([{ suspended: true }, { suspended: false }]);
    });

    it('máy chủ lỗi khi tạm ngưng: phiếu ở lại và báo, thẻ không đổi', async () => {
        await mo(1, { ...BA_THE, 'PUT /api/v1/the/1/tam-ngung': () => ({ status: 500, json: null }) });
        const phieu = await moThem();
        fireEvent.click(within(phieu).getByRole('button', { name: /^Tạm ngưng thẻ này/ }));
        expect((await within(phieu).findByRole('alert')).textContent).toBe('Chưa lưu được.');
        expect(screen.queryByText('Đang tạm ngưng')).toBeNull();
    });

    it('thẻ đang ngưng sẵn: dòng hiện từ đầu, phiếu có Học lại thẻ này', async () => {
        await mo(1, { ...tuyenThe(1, { suspended: true }) });
        expect(await screen.findByText('Đang tạm ngưng')).toBeTruthy();
        expect(within(await moThem()).getByRole('button', { name: 'Học lại thẻ này' })).toBeTruthy();
    });
});

describe('Sang thẻ khác', () => {
    it('phím mũi tên phải và trái; thẻ mới vào từ đúng phía; hết thẻ thì đứng yên', async () => {
        await mo(1);
        fireEvent.keyDown(document.body, { key: 'ArrowLeft' });
        expect(tuDangMo()).toBe('das Brötchen');
        fireEvent.keyDown(document.body, { key: 'ArrowRight' });
        await waitFor(() => expect(tuDangMo()).toBe('das Brot'));
        expect(document.querySelector('.lb-vao-phai')).toBeTruthy();
        // Chữ của thẻ mới hiện trước, phím mũi tên của thẻ đó gắn ở nhịp sau
        await act(async () => {});
        fireEvent.keyDown(document.body, { key: 'ArrowLeft' });
        await waitFor(() => expect(tuDangMo()).toBe('das Brötchen'));
        expect(document.querySelector('.lb-vao-trai')).toBeTruthy();
    });

    it('mũi tên ở tab, ở câu ví dụ, trong ô ghi chú, hay khi phiếu đang mở thì không sang thẻ', async () => {
        await mo(1);
        fireEvent.keyDown(screen.getAllByRole('tab')[0], { key: 'ArrowRight' });
        expect(document.activeElement?.textContent).toBe('Ngữ pháp');
        fireEvent.click(screen.getByRole('tab', { name: 'Ghi chú' }));
        fireEvent.keyDown(screen.getByRole('textbox'), { key: 'ArrowRight' });
        fireEvent.keyDown(document.body, { key: 'ArrowRight', altKey: true });
        await moThem();
        fireEvent.keyDown(document.body, { key: 'ArrowRight' });
        await act(async () => {});
        expect(tuDangMo()).toBe('das Brötchen');
        expect(screen.getByTestId('duong-dan').textContent).toBe('/tu/1');
    });

    it('tải sẵn hai thẻ bên cạnh sau một nhịp; sang thẻ thì có ngay, không hiện khung chờ', async () => {
        const goi = await mo(2);
        await waitFor(() => expect(goi.filter((g) => /^\/api\/v1\/the\/[13]$/.test(g.url)).map((g) => g.url)).toEqual(['/api/v1/the/3', '/api/v1/the/1']));
        await act(async () => {});
        fireEvent.keyDown(document.body, { key: 'ArrowRight' });
        expect(tuDangMo()).toBe('das Mehl');
    });
});
