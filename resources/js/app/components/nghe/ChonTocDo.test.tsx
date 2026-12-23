// Giao diện L, đợt 27e: dãy năm mốc tốc độ nghe.
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { TocDo } from '../../lib/tocDo';
import { ChonTocDo } from './ChonTocDo';

function Thu({ dau = 1, giuO, onDoi }: { dau?: TocDo; giuO?: boolean; onDoi?: (x: TocDo) => void }) {
    const [x, datX] = useState<TocDo>(dau);
    return (
        <ChonTocDo
            tocDo={x}
            giuO={giuO}
            onDoi={(moi) => {
                onDoi?.(moi);
                datX(moi);
            }}
        />
    );
}
const o = (ten: string) => screen.getByRole('radio', { name: ten });

describe('ChonTocDo', () => {
    it('dãy có tên, một mốc được chọn, chỉ mốc đó nằm trong thứ tự Tab', () => {
        render(<Thu dau={0.75} />);
        expect(screen.getByRole('radiogroup', { name: 'Tốc độ' })).toBeTruthy();
        const ds = screen.getAllByRole('radio');
        expect(ds.map((x) => x.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false', 'false', 'false']);
        expect(ds.map((x) => x.tabIndex)).toEqual([-1, 0, -1, -1, -1]);
    });

    it('bấm và phím: mũi tên đổi mốc, tới cuối thì vòng lại, Home và End; phím khác không ăn; phím không lọt ra ngoài màn', () => {
        const onDoi = vi.fn();
        const ngoai = vi.fn();
        window.addEventListener('keydown', ngoai);
        render(<Thu onDoi={onDoi} />);
        fireEvent.click(o('1,5×'));
        fireEvent.keyDown(o('1,5×'), { key: 'ArrowRight' });
        expect(document.activeElement).toBe(o('0,5×'));
        fireEvent.keyDown(o('0,5×'), { key: 'ArrowLeft' });
        fireEvent.keyDown(o('1,5×'), { key: 'Home' });
        fireEvent.keyDown(o('0,5×'), { key: 'End' });
        expect(onDoi.mock.calls.map((c) => c[0])).toEqual([1.5, 0.5, 1.5, 0.5, 1.5]);
        expect(ngoai).not.toHaveBeenCalled();
        fireEvent.keyDown(o('1,5×'), { key: 's' });
        expect(onDoi).toHaveBeenCalledTimes(5);
        expect(ngoai).toHaveBeenCalledOnce();
        window.removeEventListener('keydown', ngoai);
    });

    it('giuO: bấm không lấy tiêu điểm khỏi ô đang gõ', () => {
        const { unmount } = render(<Thu giuO />);
        expect(fireEvent.mouseDown(o('0,5×'))).toBe(false);
        unmount();
        render(<Thu />);
        expect(fireEvent.mouseDown(o('0,5×'))).toBe(true);
    });
});
