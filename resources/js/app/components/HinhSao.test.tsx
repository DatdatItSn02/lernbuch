import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HinhSao } from './HinhSao';

// Đợt 27k (docs/viec-giao-dien-l-dot-27.md mục 14, việc 7).
describe('HinhSao', () => {
    it('mở màn đã có sao thì tô vàng mà không nảy; vừa bật thì nảy; tắt thì hết màu', () => {
        const { container, rerender } = render(<HinhSao bat />);
        const lop = () => container.querySelector('svg')!.getAttribute('class')!;
        expect(lop()).toContain('fill-nhan');
        expect(lop()).not.toContain('lb-nay');
        rerender(<HinhSao bat={false} />);
        expect(lop()).not.toContain('fill-nhan');
        expect(lop()).not.toContain('lb-nay');
        rerender(<HinhSao bat />);
        expect(lop()).toContain('fill-nhan');
        expect(lop()).toContain('lb-nay');
    });
});
