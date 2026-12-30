import 'fake-indexeddb/auto';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { giaApi } from '../../test/fakeApi';
import { giaCaches } from '../../test/fakeCaches';
import { theHoc } from '../../test/noiDungGia';
import { renderWith } from '../../test/render';
import { datLaiChoTest } from '../lib/hangCho';
import { KHO_AUDIO, datLaiOfflineChoTest, goiCua } from '../lib/offline';
import { StoreProvider } from '../state/store';
import { TaiKhoanProvider } from '../state/taiKhoan';
import { toiFree, toiPremium } from '../../test/goiGia';
import { TaiChuong } from './TaiChuong';
import { TaiVeMay } from './TaiVeMay';

const GOI = {
    topic: { slug: 'so-dem-tu-vung', name: 'Số đếm', collection: 'vocab' },
    timezone: 'Asia/Ho_Chi_Minh',
    new_per_session: 10,
    saved_at: 1795744800,
    cards: [{ ...theHoc(8), audio: '/audio/zahlen.mp3' }, theHoc(9), theHoc(10)],
};

const mo = () => renderWith(<TaiVeMay slug="so-dem-tu-vung" bo="vocab" soThe={3} />);

beforeEach(async () => {
    datLaiOfflineChoTest();
    await datLaiChoTest();
});

afterEach(async () => {
    await datLaiChoTest();
});

describe('Tải chủ đề về máy để học khi không có mạng', () => {
    it('bấm tải: báo đang tải, xong thì ghi đã tải lúc nào; audio vào kho audio; xoá khỏi máy thì tải lại được', async () => {
        const kho = giaCaches();
        const goi = giaApi({ 'GET /api/v1/hoc/tai/so-dem-tu-vung': () => ({ json: { data: GOI } }), 'GET /audio/zahlen.mp3': () => ({ json: 'mp3' }) });
        mo();

        expect(await screen.findByText('3 từ, kèm âm thanh. Học được cả khi mất mạng.')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Tải để học khi không có mạng' }));
        expect(screen.getByRole('button', { name: 'Tải để học khi không có mạng' }).hasAttribute('disabled')).toBe(true);

        expect(await screen.findByText(/^Đã tải 3 từ về máy lúc .+\. Học được cả khi mất mạng\.$/)).toBeTruthy();
        expect(goi.filter((g) => g.url === '/api/v1/hoc/tai/so-dem-tu-vung')).toHaveLength(1);
        expect((await goiCua('so-dem-tu-vung'))?.cards).toHaveLength(3);
        expect(kho.get(KHO_AUDIO)?.size).toBe(1);

        fireEvent.click(screen.getByRole('button', { name: 'Xoá khỏi máy' }));
        expect(await screen.findByText('Đã xoá chủ đề khỏi máy.')).toBeTruthy();
        expect(await goiCua('so-dem-tu-vung')).toBeNull();
        expect(kho.get(KHO_AUDIO)?.size).toBe(0);
        expect(screen.getByRole('button', { name: 'Tải để học khi không có mạng' })).toBeTruthy();
    });

    it('đã tải từ trước thì mở trang là thấy ngay; tải lại bản mới thì xin máy chủ lần nữa', async () => {
        giaCaches();
        const goi = giaApi({ 'GET /api/v1/hoc/tai/so-dem-tu-vung': () => ({ json: { data: GOI } }) });
        const dau = mo();
        fireEvent.click(await screen.findByRole('button', { name: 'Tải để học khi không có mạng' }));
        await screen.findByText(/^Đã tải .+ về máy/);
        dau.unmount();

        mo();
        expect(await screen.findByText(/^Đã tải 3 từ về máy/)).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Tải lại bản mới' }));
        await screen.findByText(/^Đã tải .+ về máy/);
        expect(goi.filter((g) => g.url === '/api/v1/hoc/tai/so-dem-tu-vung')).toHaveLength(2);
    });

    it('không tải được (mất mạng, máy chủ lỗi) thì báo, bấm lại được', async () => {
        giaApi({ 'GET /api/v1/hoc/tai/so-dem-tu-vung': () => ({ status: 503, json: { code: 'loi', message: '' } }) });
        mo();
        fireEvent.click(await screen.findByRole('button', { name: 'Tải để học khi không có mạng' }));
        expect(await screen.findByText('Không tải được. Kiểm tra mạng rồi thử lại.')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Tải để học khi không có mạng' }).hasAttribute('disabled')).toBe(false);
        expect(await goiCua('so-dem-tu-vung')).toBeNull();
    });
});

describe('Tải về máy theo gói (G4 tuần 2)', () => {
    const moVoi = async (toi: ReturnType<typeof toiFree>) => {
        giaCaches();
        giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toi } }), 'GET /api/v1/hoc/tai/so-dem-tu-vung': () => ({ json: { data: GOI } }) });
        render(
            <StoreProvider>
                <TaiKhoanProvider>
                    <MemoryRouter>
                        <TaiVeMay slug="so-dem-tu-vung" bo="vocab" soThe={3} />
                    </MemoryRouter>
                </TaiKhoanProvider>
            </StoreProvider>,
        );
    };

    it('Free: không có nút tải, thay bằng dòng "thuộc gói Premium" có link tới màn Gói', async () => {
        await moVoi(toiFree());
        expect(await screen.findByText('Tính năng tải về máy thuộc gói Premium.')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Xem gói Premium' }).getAttribute('href')).toBe('/goi?vi=offline');
        expect(screen.queryByRole('button', { name: 'Tải để học khi không có mạng' })).toBeNull();
    });

    it('lỗi: Premium vẫn có nút tải, không có dòng mời', async () => {
        await moVoi(toiPremium());
        expect(await screen.findByRole('button', { name: 'Tải để học khi không có mạng' })).toBeTruthy();
        expect(screen.queryByText('Tính năng tải về máy thuộc gói Premium.')).toBeNull();
    });
});

// Giao diện L, đợt 10 (docs/viec-giao-dien-l-dot-10.md mục 2.3): cách vẽ gọn ở trang một chủ đề.
describe('Tải về máy, cách vẽ gọn', () => {
    const TEN = 'Tải về máy: 3 từ, kèm âm thanh. Học được cả khi mất mạng.';
    const moGon = () => renderWith(<TaiVeMay slug="so-dem-tu-vung" bo="vocab" soThe={3} gon />);

    it('chỉ có biểu tượng, câu mô tả là tên cho trình đọc; dòng chữ chỉ có khi đang tải; xong thì nút đã tải mở Tải lại, Xoá', async () => {
        giaCaches();
        giaApi({ 'GET /api/v1/hoc/tai/so-dem-tu-vung': () => ({ json: { data: GOI } }) });
        moGon();
        const nut = await screen.findByRole('button', { name: TEN });
        expect(nut.textContent).toBe('');
        expect(screen.getByTestId('dong-tai').textContent).toBe('');
        fireEvent.click(nut);
        expect(screen.getByTestId('dong-tai').textContent).toBe('Đang tải thẻ…');
        expect(screen.getByRole('button', { name: TEN }).hasAttribute('disabled')).toBe(true);

        const daTai = await screen.findByRole('button', { name: /^Đã tải 3 từ về máy lúc / });
        expect(daTai.getAttribute('aria-expanded')).toBe('false');
        expect(screen.getByTestId('dong-tai').textContent).toBe('');
        fireEvent.click(daTai);
        expect(daTai.getAttribute('aria-expanded')).toBe('true');
        fireEvent.click(screen.getByRole('button', { name: 'Xoá khỏi máy' }));
        expect(await screen.findByText('Đã xoá chủ đề khỏi máy.')).toBeTruthy();
        expect(await goiCua('so-dem-tu-vung')).toBeNull();
        expect(screen.getByRole('button', { name: TEN })).toBeTruthy();
    });

    it('lỗi thì báo ở dòng chữ, bấm lại được', async () => {
        giaApi({ 'GET /api/v1/hoc/tai/so-dem-tu-vung': () => ({ status: 503, json: { code: 'loi', message: '' } }) });
        moGon();
        fireEvent.click(await screen.findByRole('button', { name: TEN }));
        expect(await screen.findByText('Không tải được. Kiểm tra mạng rồi thử lại.')).toBeTruthy();
        expect(screen.getByRole('button', { name: TEN }).hasAttribute('disabled')).toBe(false);
    });

    it('Free: biểu tượng khoá là link tới màn Gói, không có nút tải', async () => {
        giaCaches();
        giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiFree() } }) });
        render(
            <StoreProvider>
                <TaiKhoanProvider>
                    <MemoryRouter>
                        <TaiVeMay slug="so-dem-tu-vung" bo="vocab" soThe={3} gon />
                    </MemoryRouter>
                </TaiKhoanProvider>
            </StoreProvider>,
        );
        const link = await screen.findByRole('link', { name: 'Tính năng tải về máy thuộc gói Premium. Xem gói Premium' });
        expect(link.getAttribute('href')).toBe('/goi?vi=offline');
        expect(screen.queryByRole('button', { name: TEN })).toBeNull();
    });
});

describe('Web tắt tải về máy (người dùng 31/12)', () => {
    it.each([
        ['Premium', toiPremium],
        ['Free', toiFree],
    ])('%s: không có nút tải, không có ổ khoá mời mua gói', async (_ten, toi) => {
        giaCaches();
        const goi = giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toi({ no_downloads: true }) } }) });
        const { container } = render(
            <StoreProvider>
                <TaiKhoanProvider>
                    <MemoryRouter>
                        <TaiVeMay slug="so-dem-tu-vung" bo="vocab" soThe={3} gon />
                        <TaiVeMay slugs={['so-dem-tu-vung', 'mau-sac']} gon />
                        <TaiChuong code="K01" />
                    </MemoryRouter>
                </TaiKhoanProvider>
            </StoreProvider>,
        );
        await waitFor(() => expect(goi.some((g) => g.url === '/api/v1/toi')).toBe(true));
        await waitFor(() => expect(container.querySelectorAll('a, button')).toHaveLength(0));
    });
});
