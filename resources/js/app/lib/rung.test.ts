import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { batDauCamGiac, batRung, coRung, datRung, rung } from './rung';

const rungMay = vi.fn();
const datMay = (kieu: 'co' | 'khong', daCham: boolean | null = true) => {
    Object.defineProperty(navigator, 'vibrate', { value: kieu === 'co' ? rungMay : undefined, configurable: true });
    Object.defineProperty(navigator, 'userActivation', { value: daCham === null ? undefined : { hasBeenActive: daCham }, configurable: true });
};

/** Bước qua một lần chạm khác (rung nhẹ nhường chỗ cho rung khác trong cùng lần chạm). */
const lanKhac = () => vi.advanceTimersByTime(200);
// Đồng hồ giả bắt đầu từ 0 ở mỗi test, còn rung.ts nhớ lần rung trước: mỗi test bắt đầu muộn hơn test trước
let batDau = 0;

beforeEach(() => {
    vi.useFakeTimers({ toFake: ['performance'] });
    vi.advanceTimersByTime((batDau += 60_000));
    rungMay.mockReset();
});
afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
    Reflect.deleteProperty(navigator, 'vibrate');
    Reflect.deleteProperty(navigator, 'userActivation');
});

describe('rung', () => {
    it('mỗi việc một mẫu rung', () => {
        datMay('co');
        for (const kieu of ['cham', 'chon', 'mo', 'dung', 'sai', 'xong', 'xongLon'] as const) {
            rung(kieu);
            lanKhac();
        }
        expect(rungMay.mock.calls.map((c) => c[0])).toEqual([8, 12, [6, 30, 10], [10, 40, 12], 30, [12, 60, 24], [12, 60, 12, 60, 24]]);
    });

    it('cùng một lần chạm: kiểu nhẹ nhường kiểu đã rung trước, kiểu mạnh thì vẫn rung', () => {
        datMay('co');
        rung('dung');
        rung('chon');
        rung('cham');
        expect(rungMay).toHaveBeenCalledTimes(1);
        lanKhac();
        rung('chon');
        rung('sai');
        expect(rungMay.mock.calls.slice(1).map((c) => c[0])).toEqual([12, 30]);
    });

    it('máy không có hàm rung (iPhone) thì không làm gì, không lỗi', () => {
        datMay('khong');
        expect(coRung()).toBe(false);
        expect(() => rung('xong')).not.toThrow();
        expect(rungMay).not.toHaveBeenCalled();
    });

    it('chưa có thao tác nào trên trang thì không gọi; trình duyệt không có userActivation thì vẫn rung', () => {
        datMay('co', false);
        rung('cham');
        expect(rungMay).not.toHaveBeenCalled();
        datMay('co', null);
        rung('cham');
        expect(rungMay).toHaveBeenCalledTimes(1);
    });

    it('tắt trong Cài đặt thì thôi rung, bật lại thì rung; hàm rung ném lỗi cũng không vỡ', () => {
        datMay('co');
        datRung(false);
        expect(batRung()).toBe(false);
        rung('dung');
        expect(rungMay).not.toHaveBeenCalled();
        datRung(true);
        expect(batRung()).toBe(true);
        let lan = 0;
        const hong = () => {
            lan++;
            throw new Error('không cho rung');
        };
        Object.defineProperty(navigator, 'vibrate', { value: hong, configurable: true });
        expect(() => rung('dung')).not.toThrow();
        expect(lan).toBe(1);
    });

    it('trình duyệt chặn lưu: coi như đang bật, đổi công tắc không ném lỗi', () => {
        datMay('co');
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new DOMException('chặn', 'SecurityError');
        });
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new DOMException('chặn', 'SecurityError');
        });
        expect(batRung()).toBe(true);
        expect(() => datRung(false)).not.toThrow();
    });
});

describe('batDauCamGiac', () => {
    it('bấm tab, ô chọn, công tắc, nút bật tắt thì rung; nút thường và link thì không; gỡ rồi thì thôi', () => {
        datMay('co');
        document.body.innerHTML = `
            <button role="tab"><i>Tab</i></button><label><input type="radio"></label><button role="switch"></button><button aria-pressed="false"></button>
            <button class="thuong"></button><a href="#x">link</a>`;
        const go = batDauCamGiac();
        const bam = (chon: string) => {
            lanKhac();
            document.querySelector<HTMLElement>(chon)!.click();
        };
        bam('[role="tab"] i');
        bam('label'); // nhãn bấm hộ ô chọn: chỉ một lần rung
        bam('[role="switch"]');
        bam('button[aria-pressed]');
        expect(rungMay).toHaveBeenCalledTimes(4);
        bam('.thuong');
        bam('a');
        expect(rungMay).toHaveBeenCalledTimes(4);
        go();
        bam('[role="switch"]');
        expect(rungMay).toHaveBeenCalledTimes(4);
    });
});
