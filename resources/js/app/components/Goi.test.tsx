import 'fake-indexeddb/auto';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { LoiApi } from '../lib/api';
import { chuNoiDungFree, coCheDo, coOffline, khoangCap, laFree, MA_HAN_MUC } from '../lib/goi';
import { StoreProvider } from '../state/store';
import { TaiKhoanProvider, useTaiKhoan } from '../state/taiKhoan';
import { giaApi, toiMau } from '../../test/fakeApi';
import { toiBeta, toiFree, toiPremium } from '../../test/goiGia';
import { CanGoi, DauKhoa, MoiNangCap } from './Goi';
import { LoiTai } from './TaiNoiDung';

const hetLuot = (ma: string, reset?: number) => new LoiApi(429, ma, {}, 'Hết lượt hôm nay.', reset === undefined ? {} : { reset_at: reset });

function DaTai({ children }: { children: ReactNode }) {
    return useTaiKhoan().toi ? <>{children}</> : null;
}

/** Vẽ khi đã có tài khoản (GET toi trả toi đã cho). */
async function moVoi(toi: ReturnType<typeof toiMau>, node: ReactNode) {
    giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toi } }) });
    const r = render(
        <StoreProvider>
            <TaiKhoanProvider>
                <MemoryRouter>
                    <DaTai>
                        <span data-testid="da-tai" />
                        {node}
                    </DaTai>
                </MemoryRouter>
            </TaiKhoanProvider>
        </StoreProvider>,
    );
    await screen.findByTestId('da-tai');
    return r;
}

describe('lib/goi', () => {
    it('thiếu plan (bản lưu cũ) là mở hết; Free bị giới hạn; Premium và công tắc bật mở hết', () => {
        const cu = toiMau();
        expect([laFree(cu), coCheDo(cu, 'listening'), coOffline(cu)]).toEqual([false, true, true]);
        expect(laFree(null)).toBe(false);

        const free = toiFree();
        expect(laFree(free)).toBe(true);
        expect(coCheDo(free, 'quiz')).toBe(true);
        expect(['listening', 'mixed', 'sentence'].map((m) => coCheDo(free, m))).toEqual([false, false, false]);
        expect(coOffline(free)).toBe(false);

        for (const toi of [toiPremium(), toiBeta()]) {
            expect([laFree(toi), coCheDo(toi, 'sentence'), coOffline(toi)]).toEqual([false, true, true]);
        }
    });
});

describe('DauKhoa, CanGoi, LoiTai', () => {
    it('dấu khoá có chữ cho trình đọc màn hình, biểu tượng ẩn', () => {
        const { container } = render(<DauKhoa />);
        expect(screen.getByText('Thuộc gói Premium').className).toContain('sr-only');
        expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    });

    it('CanGoi: đúng câu theo kind và link tới /goi?vi=; kind lạ ra câu chung', () => {
        const { unmount } = render(
            <MemoryRouter>
                <CanGoi kind="read" />
            </MemoryRouter>,
        );
        expect(screen.getByRole('status').textContent).toContain('Bài đọc này thuộc gói Premium.');
        expect(screen.getByRole('link', { name: 'Xem gói Premium' }).getAttribute('href')).toBe('/goi?vi=read');
        unmount();

        render(
            <MemoryRouter>
                <CanGoi kind="la-qua" />
            </MemoryRouter>,
        );
        expect(screen.getByText('Nội dung này thuộc gói Premium.')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Xem gói Premium' }).getAttribute('href')).toBe('/goi?vi=');
    });

    it('khoangCap: các cấp liền nhau thành "A1 đến B2", rời nhau thì kể từng cấp; thiếu hay hỏng thì rỗng, chỉ còn các bài mẫu', () => {
        expect([khoangCap([1]), khoangCap([4, 2, 1, 3, 3]), khoangCap([1, 3]), khoangCap([1, 2, 3, 4, 5, 6])]).toEqual(['A1', 'A1 đến B2', 'A1, B1', 'A1 đến C2']);
        expect([khoangCap([]), khoangCap(undefined), khoangCap('1'), khoangCap([0, 9, '2'])]).toEqual(['', '', '', '']);
        expect([chuNoiDungFree({ levels: [1, 2, 3, 4] }), chuNoiDungFree({})]).toEqual(['Mọi bài trình độ A1 đến B2 và các bài mẫu', 'Các bài mẫu']);
    });

    it('CanGoi: câu về gói Free đi theo cấp gói đang mở; chưa biết thì không ghi câu đó', async () => {
        const { unmount } = render(
            <MemoryRouter>
                <CanGoi kind="read" />
            </MemoryRouter>,
        );
        expect(screen.queryByText(/Gói Free học được/)).toBeNull();
        unmount();
        const free = toiFree();
        await moVoi({ ...free, plan: { ...free.plan!, entitlements: { ...free.plan!.entitlements, levels: [1, 2, 3, 4] } } }, <CanGoi kind="read" />);
        expect(await screen.findByText('Gói Free học được mọi bài trình độ A1 đến B2 và các bài mẫu.')).toBeTruthy();
    });

    it('LoiTai với can_goi vẽ CanGoi, không có nút Thử lại; lỗi khác vẫn có nút', () => {
        const { unmount } = render(
            <MemoryRouter>
                <LoiTai loi={new LoiApi(403, 'can_goi', {}, '', { code: 'can_goi', kind: 'listen', need: 'premium' })} taiLai={() => {}} />
            </MemoryRouter>,
        );
        expect(screen.getByText('Bài nghe này thuộc gói Premium.')).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Thử lại' })).toBeNull();
        expect(screen.queryByRole('alert')).toBeNull();
        unmount();

        render(
            <MemoryRouter>
                <LoiTai loi={new LoiApi(500, null)} taiLai={() => {}} />
            </MemoryRouter>,
        );
        expect(screen.getByRole('alert')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Thử lại' })).toBeTruthy();
    });
});

describe('MoiNangCap', () => {
    it('Free, mã hết lượt: link tới quyền lợi đúng, có giờ khi có reset_at', async () => {
        await moVoi(toiFree(), <MoiNangCap loi={hetLuot('ai_het_luot', 1764262800)} />);
        expect(screen.getByRole('link', { name: 'Gói Premium có nhiều lượt hơn' }).getAttribute('href')).toBe('/goi?vi=ai_daily');
        expect(screen.getByText(/Sẽ có lượt mới lúc/)).toBeTruthy();
    });

    it('hienGio false hay thiếu reset_at thì không có giờ', async () => {
        await moVoi(
            toiFree(),
            <>
                <MoiNangCap loi={hetLuot('noi_het_luot', 1764262800)} hienGio={false} />
                <MoiNangCap loi={hetLuot('bo_du_so')} />
            </>,
        );
        expect(screen.getAllByRole('link', { name: 'Gói Premium có nhiều lượt hơn' }).map((a) => a.getAttribute('href'))).toEqual(['/goi?vi=speaking_daily', '/goi?vi=custom_decks']);
        expect(screen.queryByText(/Sẽ có lượt mới lúc/)).toBeNull();
    });

    it('chín mã lỗi hết lượt đều có dòng mời', async () => {
        const ma = Object.keys(MA_HAN_MUC);
        expect(ma).toHaveLength(9);
        await moVoi(
            toiFree(),
            <>
                {ma.map((m) => (
                    <MoiNangCap key={m} loi={hetLuot(m)} />
                ))}
            </>,
        );
        expect(screen.getAllByRole('link', { name: 'Gói Premium có nhiều lượt hơn' }).map((a) => a.getAttribute('href'))).toEqual(ma.map((m) => `/goi?vi=${MA_HAN_MUC[m]}`));
    });

    it.each([
        ['Premium', toiPremium(), 'ai_het_luot'],
        ['công tắc bật', toiBeta(), 'ai_het_luot'],
        ['thiếu plan', toiMau(), 'ai_het_luot'],
        ['mã khác', toiFree(), 'khong_hop_le'],
    ])('lỗi: %s thì không vẽ gì', async (_ten, toi, ma) => {
        await moVoi(toi, <MoiNangCap loi={hetLuot(ma)} />);
        expect(screen.queryByRole('link')).toBeNull();
    });

    it('lỗi: không có lỗi thì không vẽ gì', async () => {
        await moVoi(toiFree(), <MoiNangCap loi={null} />);
        expect(screen.queryByRole('link')).toBeNull();
    });
});
