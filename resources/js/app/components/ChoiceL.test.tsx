import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LOP_CHIP } from '../screens/luyenTap/chung';
import { Choice } from './Choice';

// Giao diện L, đợt 11 (docs/viec-giao-dien-l-dot-11.md 2.1): không còn viên tròn; ô chọn và ô lọc là chữ nhật bo góc.
describe('Ô chọn, ô lọc', () => {
    it('ô chọn bo góc, bấm vẫn đổi; LOP_CHIP bo góc', () => {
        const doi = vi.fn();
        render(<Choice legend="Cỡ" name="co" value="a" onChange={doi} options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]} />);
        const nhan = screen.getByText('B').closest('label')!;
        expect(nhan.className).toContain('rounded-md');
        expect(nhan.className).not.toContain('rounded-pill');
        fireEvent.click(screen.getByRole('radio', { name: 'B' }));
        expect(doi).toHaveBeenCalledWith('b');
        expect(LOP_CHIP(true)).toContain('rounded-md');
        expect(LOP_CHIP(true)).not.toContain('rounded-pill');
    });
});
