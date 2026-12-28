// Dải bìa vuốt ngang trên điện thoại: máy chậm, hai lần báo cuộn cách xa nhau vẫn là một lần vuốt (28/12).
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MucXem } from '../../lib/cayChuDe';
import { DaiChuong } from './DaiChuong';

const RONG = 200;
const ds = [0, 1, 2, 3].map((i) => ({ ma: `m${i}`, nhan: String(i + 1), ten: `Chương ${i + 1}`, bia: null })) as unknown as MucXem[];

let onChon: ReturnType<typeof vi.fn<(k: number) => void>>;
let cuonTo: ReturnType<typeof vi.fn>;

beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => setTimeout(() => f(0), 0));
    vi.stubGlobal('cancelAnimationFrame', (n: number) => clearTimeout(n));
    onChon = vi.fn<(k: number) => void>();
    render(<DaiChuong ds={ds} k={0} onChon={onChon} />);
    const dai = screen.getByRole('group');
    cuonTo = vi.fn();
    Object.defineProperties(dai, { clientWidth: { value: RONG }, scrollLeft: { value: 0, writable: true }, scrollTo: { value: cuonTo } });
    [...dai.children].forEach((o, i) => Object.defineProperties(o, { offsetLeft: { value: i * RONG }, offsetWidth: { value: RONG } }));
});
afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

const cuonToi = (i: number) => {
    const dai = screen.getByRole('group');
    dai.scrollLeft = i * RONG;
    fireEvent.scroll(dai);
    act(() => void vi.advanceTimersByTime(20));
};

describe('dải bìa của chương', () => {
    it('vuốt sang bìa khác thì chọn bìa đó, kể cả khi hai lần báo cuộn cách nhau gần một giây', () => {
        fireEvent.pointerDown(screen.getByRole('group'));
        cuonToi(0);
        act(() => void vi.advanceTimersByTime(900));
        cuonToi(3);
        expect(onChon).toHaveBeenLastCalledWith(3);
        expect(cuonTo).not.toHaveBeenCalled();
    });

    it('dải tự nhảy khi không ai vuốt (dàn trang lại) thì kéo về bìa đang chọn, không đổi chương', () => {
        cuonToi(2);
        expect(onChon).not.toHaveBeenCalled();
        expect(cuonTo).toHaveBeenCalledWith(expect.objectContaining({ left: 0 }));
    });
});
