import { describe, expect, it } from 'vitest';
import { maHoaWav, sangBase64, TAN_SO } from './wav';

const chu = (b: Uint8Array, o: number, n: number) => String.fromCharCode(...b.subarray(o, o + n));

describe('maHoaWav', () => {
    it('đầu file đúng từng trường: 16.000 Hz, một kênh, 16 bit, độ dài', () => {
        const b = maHoaWav(new Float32Array(TAN_SO)); // 1 giây
        const v = new DataView(b.buffer);
        expect(b.length).toBe(44 + TAN_SO * 2);
        expect(chu(b, 0, 4)).toBe('RIFF');
        expect(v.getUint32(4, true)).toBe(36 + TAN_SO * 2);
        expect(chu(b, 8, 8)).toBe('WAVEfmt ');
        expect(v.getUint32(16, true)).toBe(16);
        expect(v.getUint16(20, true)).toBe(1);
        expect(v.getUint16(22, true)).toBe(1);
        expect(v.getUint32(24, true)).toBe(16000);
        expect(v.getUint32(28, true)).toBe(32000);
        expect(v.getUint16(32, true)).toBe(2);
        expect(v.getUint16(34, true)).toBe(16);
        expect(chu(b, 36, 4)).toBe('data');
        expect(v.getUint32(40, true)).toBe(TAN_SO * 2);
    });

    it('mẫu ngoài khoảng −1 đến 1 bị kẹp; NaN thành 0', () => {
        const v = new DataView(maHoaWav(new Float32Array([2, -3, 1, -1, 0.5, Number.NaN])).buffer);
        expect([0, 1, 2, 3, 4, 5].map((i) => v.getInt16(44 + i * 2, true))).toEqual([32767, -32768, 32767, -32768, 16384, 0]);
    });

    it('mảng rỗng ra file 44 byte, dữ liệu dài 0', () => {
        const b = maHoaWav(new Float32Array(0));
        expect(b.length).toBe(44);
        expect(new DataView(b.buffer).getUint32(40, true)).toBe(0);
    });
});

describe('sangBase64', () => {
    it('đúng với 1, 2, 3 byte và với mảng lớn hơn một đoạn', () => {
        expect(sangBase64(new Uint8Array([77]))).toBe('TQ==');
        expect(sangBase64(new Uint8Array([77, 97]))).toBe('TWE=');
        expect(sangBase64(new Uint8Array([77, 97, 110]))).toBe('TWFu');
        expect(sangBase64(new Uint8Array(0))).toBe('');
        const lon = new Uint8Array(0x8000 * 2 + 3).fill(65);
        expect(atob(sangBase64(lon))).toBe('A'.repeat(lon.length));
    });
});
