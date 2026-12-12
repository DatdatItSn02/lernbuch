import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LOP_CHIP } from '../screens/luyenTap/chung';
import { Choice } from './Choice';

// Giao diện L, đợt 5b (docs/viec-giao-dien-l-dot-5b.md 1.1): ô chọn bo tròn.
afterEach(() => {
    delete document.documentElement.dataset.skin;
});

const ve = () => {
    const doi = vi.fn();
    render(<Choice legend="Cỡ" name="co" value="a" onChange={doi} options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]} />);
    return doi;
};

describe('Ô chọn ở giao diện L', () => {
    it('L: bo tròn, bấm vẫn đổi; LOP_CHIP bo tròn', () => {
        document.documentElement.dataset.skin = 'l';
        const doi = ve();
        const nhan = screen.getByText('B').closest('label')!;
        expect(nhan.className).toContain('rounded-pill');
        expect(nhan.className).not.toContain('rounded-md');
        fireEvent.click(screen.getByRole('radio', { name: 'B' }));
        expect(doi).toHaveBeenCalledWith('b');
        expect(LOP_CHIP(true)).toContain('rounded-pill');
    });

    it('giao diện cũ: góc vuông như cũ', () => {
        ve();
        expect(screen.getByText('A').closest('label')!.className).toContain('rounded-md');
        expect(LOP_CHIP(false)).toContain('rounded-md');
    });
});
