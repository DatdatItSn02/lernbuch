import 'fake-indexeddb/auto';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { toiBeta, toiFree } from '../../test/goiGia';
import { tuyenChuDe } from '../../test/noiDungGia';
import { giaApi } from '../../test/fakeApi';
import { renderAppCoTaiKhoan } from '../../test/render';
import { duongHocChuDe, ghiCheDo } from '../lib/cheDoGanNhat';
import type { Toi } from '../state/taiKhoan';

// Giao diện L, đợt 5b (docs/viec-giao-dien-l-dot-5b.md 1.3): trang chủ đề, nút học mở chế độ gần nhất, bảy ô sau "Đổi chế độ".
const SLUG = 'banh-mi-tu-vung';
const mo = async (toi: Toi = toiBeta()) => {
    giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toi } }), ...tuyenChuDe(SLUG) });
    renderAppCoTaiKhoan(`/chu-de/${SLUG}`);
    return screen.findByRole('link', { name: /Học chủ đề|Ôn chủ đề/ });
};

afterEach(() => {
    delete document.documentElement.dataset.skin;
    localStorage.clear();
});

describe('Đổi chế độ ở trang chủ đề', () => {
    it('L: bảy ô ẩn sau nút; bấm mở 7 link; Esc đóng, tiêu điểm về nút', async () => {
        document.documentElement.dataset.skin = 'l';
        await mo();
        expect(screen.queryByRole('navigation', { name: 'Chế độ học' })).toBeNull();
        const nut = screen.getByRole('button', { name: 'Đổi chế độ' });
        fireEvent.click(nut);
        expect(nut.getAttribute('aria-expanded')).toBe('true');
        const ds = screen.getByRole('navigation', { name: 'Chế độ học' });
        expect(within(ds).getAllByRole('link')).toHaveLength(7);
        fireEvent.keyDown(within(ds).getAllByRole('link')[0], { key: 'Escape' });
        expect(screen.queryByRole('navigation', { name: 'Chế độ học' })).toBeNull();
        expect(document.activeElement).toBe(nut);
    });

    it('L: nút học theo chế độ gần nhất; ngoài gói thì Flashcard', async () => {
        document.documentElement.dataset.skin = 'l';
        expect((await mo()).getAttribute('href')).toBe(`/hoc?chu-de=${SLUG}`);
    });

    it('L: đã ghi quiz thì nút học mở quiz', async () => {
        document.documentElement.dataset.skin = 'l';
        ghiCheDo('quiz');
        expect((await mo()).getAttribute('href')).toBe(`/hoc?chu-de=${SLUG}&che-do=quiz`);
    });

    it('giao diện cũ: bảy ô hiện sẵn, không có nút Đổi chế độ, link học không theo chế độ gần nhất', async () => {
        ghiCheDo('quiz');
        const hoc = await mo();
        expect(hoc.getAttribute('href')).toBe(`/hoc?chu-de=${SLUG}`);
        expect(within(screen.getByRole('navigation', { name: 'Chế độ học' })).getAllByRole('link')).toHaveLength(7);
        expect(screen.queryByRole('button', { name: 'Đổi chế độ' })).toBeNull();
    });

    it('duongHocChuDe', () => {
        expect(duongHocChuDe(toiBeta(), 'x')).toBe('/hoc?chu-de=x');
        ghiCheDo('quiz');
        expect(duongHocChuDe(toiBeta(), 'x')).toBe('/hoc?chu-de=x&che-do=quiz');
        ghiCheDo('listening');
        expect(duongHocChuDe(toiFree(), 'x')).toBe('/hoc?chu-de=x');
    });
});
