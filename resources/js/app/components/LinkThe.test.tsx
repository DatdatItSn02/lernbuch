import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { giaNoiDung, tuyenThe } from '../../test/noiDungGia';
import { renderApp, renderWith } from '../../test/render';
import { LinkThe } from './LinkThe';

// Đợt 27f: thẻ từ mở từ đâu thì nút quay lại về đúng chỗ đó (trước đây luôn về chủ đề của từ).
const viTri = () => within(screen.getByRole('navigation', { name: 'Vị trí' })).getByRole('link');

describe('LinkThe', () => {
    it('dẫn tới thẻ, giữ lớp và thuộc tính khác', () => {
        renderWith(
            <LinkThe id={5} className="font-bold" lang="de">
                süß
            </LinkThe>,
        );
        const link = screen.getByRole('link', { name: 'süß' });
        expect(link.getAttribute('href')).toBe('/tu/5');
        expect(link.getAttribute('lang')).toBe('de');
        expect(link.className).toBe('font-bold');
    });

    it('mở thẻ từ Tra từ: nút quay lại về đúng kết quả đang tra; sang thẻ sau rồi vẫn về đó', async () => {
        giaNoiDung({ ...tuyenThe(1), ...tuyenThe(2) });
        renderApp('/tra-tu?q=brot');
        fireEvent.click(await screen.findByRole('link', { name: 'das Brötchen' }));
        await screen.findByRole('heading', { level: 1, name: 'das Brötchen' });
        expect(viTri().textContent).toBe('Quay lại');
        expect(viTri().getAttribute('href')).toBe('/tra-tu?q=brot');
        fireEvent.click(screen.getByRole('link', { name: 'Từ sau: das Brot' }));
        await screen.findByRole('heading', { level: 1, name: 'das Brot' });
        fireEvent.click(viTri());
        expect(screen.getByTestId('duong-dan').textContent).toBe('/tra-tu?q=brot');
    });

    it('mở thẳng một thẻ (không từ màn nào): về chủ đề của từ', async () => {
        giaNoiDung(tuyenThe(1));
        renderApp('/tu/1');
        await screen.findByRole('heading', { level: 1 });
        expect(viTri().textContent).toBe('Bánh mì · bánh ngọt');
        expect(viTri().getAttribute('href')).toBe('/chu-de/banh-mi-tu-vung');
    });
});
