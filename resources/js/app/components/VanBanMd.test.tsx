import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { VanBanMd } from './VanBanMd';

describe('VanBanMd', () => {
    it('ra đúng thẻ: bảng có thead và khung cuộn ngang, danh sách, trích dẫn, đậm, nghiêng', () => {
        const { container } = render(<VanBanMd chu={'| A | B |\n|---|---|\n| *x* | **y** |\n\n- eins\n1. zwei\n\n> Zitat'} lang="de" />);
        expect(container.firstElementChild?.getAttribute('lang')).toBe('de');
        expect(container.querySelector('.overflow-x-auto > table > thead th')?.textContent).toBe('A');
        expect(container.querySelector('td em')?.textContent).toBe('x');
        expect(container.querySelector('td strong')?.textContent).toBe('y');
        expect(container.querySelector('ul > li')?.textContent).toBe('eins');
        expect(container.querySelector('ol > li')?.textContent).toBe('zwei');
        expect(container.querySelector('blockquote p')?.textContent).toBe('Zitat');
    });

    it('chữ có thẻ HTML hiện thành chữ, không thành phần tử', () => {
        const { container } = render(<VanBanMd chu={'<script>alert(1)</script> <b>x</b>'} />);
        expect(container.querySelector('script, b')).toBeNull();
        expect(container.textContent).toBe('<script>alert(1)</script> <b>x</b>');
    });
});
