import { fireEvent } from '@testing-library/react';
import { expect } from 'vitest';

/** Đợt 18a: ô gõ tiếng Đức đủ thuộc tính (thanh nhập nhận ra), hàng phím ngay dưới ô chèn được chữ ß. Trả ô về trống. */
export function kiemOGoDuc(o: HTMLElement) {
    const x = o as HTMLInputElement;
    expect(x.dataset.goDuc).toBe('');
    expect(x.lang).toBe('de');
    expect(x.getAttribute('autocapitalize')).toBe('off');
    const hang = [...document.querySelectorAll('[data-hang-phim]')].find((h) => x.compareDocumentPosition(h) & Node.DOCUMENT_POSITION_FOLLOWING);
    fireEvent.click(hang!.querySelector('[aria-label="Gõ ß"]')!);
    expect(x.value).toBe('ß');
    fireEvent.change(x, { target: { value: '' } });
}
