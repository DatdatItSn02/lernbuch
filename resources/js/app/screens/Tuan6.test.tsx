import 'fake-indexeddb/auto';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SAN_SANG } from '../../test/aiGia';
import { toiMau, type LanGoi, type Tuyen } from '../../test/fakeApi';
import { CAC_THE, giaNoiDung, phienMau, theHoc, trangChuDe, tuyenChuDe, tuyenThe } from '../../test/noiDungGia';
import { renderApp, renderAppCoTaiKhoan } from '../../test/render';
import { datNgonNgu, themBanDich } from '../i18n';
import { en } from '../i18n/en';
import { datLaiChoTest } from '../lib/hangCho';
import type { KetQuaTra, TrangChuDe } from '../lib/noiDung';

// G3 tuần 6, mục tự kiểm 8 đến 10: Tra từ (gợi ý, lọc theo tiến độ, dòng kết quả), trang chủ đề (lọc có số), sắc thái ở trang thẻ và thẻ học.

beforeEach(async () => {
    await datLaiChoTest();
});

afterEach(async () => {
    datNgonNgu('vi');
    themBanDich('en', {});
    await datLaiChoTest();
});

const where = () => screen.getByTestId('duong-dan').textContent;
const oTra = () => screen.getByRole('searchbox', { name: 'Tra từ tiếng Đức, Việt, Anh hoặc Trung' }) as HTMLInputElement;
const kq = (data: KetQuaTra[], them = {}) => ({ json: { data, meta: { total: data.length, limit: 30, ...them } } });
const BACKEN: KetQuaTra = { ...CAC_THE[3], match: 'exact', stems: { er: 'backt', prat: 'backte', perf: 'hat gebacken' }, box: 2 };
const CAU: KetQuaTra = { ...CAC_THE[5], match: 'contains', register: 'formal' };

/** Tra từ giả: brotchn thì gợi ý; backen có dạng động từ và mức; lọc "đã thuộc" thì không còn gì. */
function moTra(duong: string): LanGoi[] {
    const goi = giaNoiDung({
        'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai: SAN_SANG }) } }),
        'GET /api/v1/tra-tu': (_b, u) => {
            const q = u.searchParams.get('q');
            if (q === 'brotchn') return kq([], { suggestions: ['Brötchen'] });
            if (q === 'Brötchen') return kq([{ ...CAC_THE[0], match: 'exact' }]);
            if (q === 'backen') return u.searchParams.get('tien_do') === 'da-thuoc' ? kq([]) : kq([BACKEN, { ...CAC_THE[0], match: 'contains' }]);
            if (q === 'hätte gern') return kq([CAU]);
            return kq([]);
        },
    });
    renderAppCoTaiKhoan(duong);
    return goi;
}

describe('Tra từ mở rộng', () => {
    it('gõ sai: "Có phải bạn muốn tìm" kèm nút; bấm thì tra từ đó, không ghi lịch sử; khối Hỏi AI vẫn ở dưới', async () => {
        const goi = moTra('/tra-tu?q=brotchn');
        expect(await screen.findByText('Có phải bạn muốn tìm:')).toBeTruthy();
        expect(await screen.findByRole('button', { name: 'Hỏi AI về từ này' })).toBeTruthy();
        expect(screen.queryByRole('group', { name: 'Lọc theo tiến độ' })).toBeNull();
        const nut = screen.getByRole('button', { name: 'Brötchen' });
        expect(nut.getAttribute('lang')).toBe('de');
        fireEvent.click(nut);
        await waitFor(() => expect(where()).toBe('/tra-tu?q=Br%C3%B6tchen'));
        expect(oTra().value).toBe('Brötchen');
        await screen.findByRole('link', { name: 'das Brötchen' });
        expect(screen.queryByText('Có phải bạn muốn tìm:')).toBeNull();
        expect(goi.filter((g) => g.method === 'POST')).toHaveLength(0);
    });

    it('dòng kết quả có hình mức, dạng động từ, sắc thái', async () => {
        moTra('/tra-tu?q=backen');
        const link = await screen.findByRole('link', { name: 'backen' });
        const dong = link.closest('li')!;
        expect(dong.textContent).toContain('A2 · er backt · backte · hat gebacken');
        expect(within(dong).getByRole('img', { name: 'Mức thuộc 2 trên 5' })).toBeTruthy();
        fireEvent.change(oTra(), { target: { value: 'hätte gern' } });
        const cau = await screen.findByRole('link', { name: 'Ich hätte gern zwei Brötchen.' });
        expect(within(cau.closest('li')!).getByText('Trang trọng')).toBeTruthy();
        // Đợt 27i: chỉ có một kết quả thì không bày hàng lọc
        expect(screen.queryByRole('group', { name: 'Lọc theo tiến độ' })).toBeNull();
    });

    it('lọc theo tiến độ: đường dẫn và câu hỏi máy chủ có tien_do; rỗng thì báo riêng, không có Hỏi AI; xoá chữ thì bỏ lọc', async () => {
        const goi = moTra('/tra-tu?q=backen');
        await screen.findByRole('link', { name: 'backen' });
        const loc = screen.getByRole('group', { name: 'Lọc theo tiến độ' });
        expect(within(loc).getAllByRole('radio').map((r) => r.closest('label')!.textContent)).toEqual(['Tất cả', 'Chưa học', 'Đang học', 'Đã thuộc', 'Đến hạn']);
        expect((within(loc).getByRole('radio', { name: 'Tất cả' }) as HTMLInputElement).checked).toBe(true);
        fireEvent.click(within(loc).getByRole('radio', { name: 'Đã thuộc' }));
        await waitFor(() => expect(where()).toBe('/tra-tu?q=backen&tien_do=da-thuoc'));
        expect(await screen.findByText('Không có kết quả ở mục này.')).toBeTruthy();
        expect(goi.map((g) => g.url)).toContain('/api/v1/tra-tu?q=backen&tien_do=da-thuoc');
        expect(screen.queryByRole('button', { name: 'Hỏi AI về từ này' })).toBeNull();
        expect(screen.getByRole('group', { name: 'Lọc theo tiến độ' })).toBeTruthy();
        // Gõ chữ khác vẫn giữ lọc; xoá hết chữ thì bỏ
        fireEvent.change(oTra(), { target: { value: 'backe' } });
        await waitFor(() => expect(where()).toBe('/tra-tu?q=backe&tien_do=da-thuoc'));
        fireEvent.change(oTra(), { target: { value: '' } });
        await waitFor(() => expect(where()).toBe('/tra-tu'));
    });
});

/** Trang chủ đề giả có tiến độ: Brot đang học (mức 1, đến hạn), Mehl đã thuộc; lọc theo tien_do. */
const tuyenTienDo = (): Record<string, Tuyen> => ({
    'GET /api/v1/chu-de/banh-mi-tu-vung': (_b, u) => {
        const kqCd = trangChuDe('banh-mi-tu-vung', u) as TrangChuDe;
        const ids: Record<string, number[]> = { 'chua-hoc': [1, 4, 5], 'dang-hoc': [2], 'da-thuoc': [3], 'den-han': [2] };
        const td = u.searchParams.get('tien_do');
        const cards = kqCd.data.cards.filter((c) => !td || ids[td]?.includes(c.id)).map((c) => (c.id === 2 ? { ...c, box: 1 } : c.id === 3 ? { ...c, box: 5 } : c));
        return {
            json: { data: { ...kqCd.data, cards, progress: { due: 1, new: 3, levels: [3, 1, 0, 0, 0, 1] } }, meta: { ...kqCd.meta, total: cards.length } },
        };
    },
});

describe('Trang chủ đề: lọc theo tiến độ', () => {
    it('năm lựa chọn kèm số; chọn Đến hạn thì đường dẫn, câu hỏi máy chủ, dòng khớp bộ lọc đổi theo; bỏ lọc xoá cả tien_do', async () => {
        const goi = giaNoiDung(tuyenTienDo());
        renderApp('/chu-de/banh-mi-tu-vung');
        await screen.findByRole('heading', { level: 1 });
        fireEvent.click(screen.getByRole('button', { name: 'Tìm và lọc' }));
        const loc = screen.getByRole('group', { name: 'Lọc theo tiến độ' });
        expect(within(loc).getAllByRole('radio').map((r) => r.closest('label')!.textContent)).toEqual([
            'Tất cả 5',
            'Chưa học 3',
            'Đang học 1',
            'Đã thuộc 1',
            'Đến hạn 1',
        ]);
        // Ô của thẻ đã học có vạch mức thuộc
        expect(screen.getByRole('img', { name: 'Mức thuộc 5 trên 5' })).toBeTruthy();
        fireEvent.click(within(loc).getByRole('radio', { name: 'Đến hạn 1' }));
        await waitFor(() => expect(where()).toBe('/chu-de/banh-mi-tu-vung?tien_do=den-han'));
        await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: '1/5 từ khớp bộ lọc' })).toBeTruthy());
        expect(goi.map((g) => g.url)).toContain('/api/v1/chu-de/banh-mi-tu-vung?tien_do=den-han');
        const ds = screen.getByRole('list', { name: 'Các từ của chủ đề' });
        expect(within(ds).getAllByRole('link').map((a) => a.textContent)).toEqual(['das Brot']);
        fireEvent.click(screen.getByRole('button', { name: 'Đóng và bỏ lọc' }));
        await waitFor(() => expect(where()).toBe('/chu-de/banh-mi-tu-vung'));
    });

    it('phân trang giữ tien_do', async () => {
        giaNoiDung(tuyenChuDe('so-dem-tu-vung'));
        renderApp('/chu-de/so-dem-tu-vung?tien_do=chua-hoc');
        const sau = await screen.findByRole('link', { name: /Trang sau/ });
        expect(sau.getAttribute('href')).toBe('/chu-de/so-dem-tu-vung?tien_do=chua-hoc&trang=2');
    });
});

describe('Sắc thái ở trang thẻ và thẻ học', () => {
    it('trang thẻ: một nhãn ở đầu thẻ, theo tiếng giao diện; chữ máy chủ chưa nhận ra thì hiện nguyên', async () => {
        giaNoiDung(tuyenThe(7, { register: 'formal', extra: { register: 'Trang trọng' } }));
        const { unmount } = renderApp('/tu/7');
        expect((await screen.findByText('Trang trọng')).closest('header')).toBeTruthy();
        unmount();

        themBanDich('en', en);
        datNgonNgu('en');
        giaNoiDung(tuyenThe(7, { register: 'formal', extra: { register: 'Trang trọng' } }));
        const lan2 = renderApp('/tu/7');
        expect(await screen.findByText('Formal')).toBeTruthy();
        lan2.unmount();
        datNgonNgu('vi');

        giaNoiDung(tuyenThe(7, { extra: { register: 'Khẩu ngữ' } }));
        renderApp('/tu/7');
        expect(await screen.findByText('Khẩu ngữ')).toBeTruthy();
    });

    it('thẻ học: sắc thái ở dòng trên mặt trước', async () => {
        giaNoiDung({
            'POST /api/v1/hoc/phien': () => ({ status: 201, json: { data: phienMau([{ ...theHoc(7), register: 'informal' }]) } }),
            'GET /api/v1/hoc/con-lai': () => ({ json: { data: { review: 0, new: 0 } } }),
        });
        renderApp('/hoc');
        await screen.findByRole('heading', { level: 1, name: 'Ich hätte gern zwei Brötchen.' });
        expect(screen.getByText('Thân mật')).toBeTruthy();
    });
});
