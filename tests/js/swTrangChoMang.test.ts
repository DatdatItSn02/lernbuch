import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// Giao diện L, đợt 7: trang "Chưa mở được Lernbuch" của service worker (lần đầu mở app khi mất mạng) theo màu giao diện L.
const SW = readFileSync(resolve(__dirname, '../../resources/sw/sw.js'), 'utf8');
const trang = SW.slice(SW.indexOf('function trangCanMang()'), SW.indexOf('// ---------------------------------------------------------------- file tĩnh'));

describe('trang chờ mạng của service worker', () => {
    it('dùng màu giao diện L: nền ngà, chữ xanh mực, nút xanh mực chữ ngà', () => {
        expect(trang).toContain('background:#faf6f1;color:#161a25');
        expect(trang).toContain('background:#1d253d;color:#faf6f1');
    });

    it('không còn màu của giao diện cũ', () => {
        expect(trang.length).toBeGreaterThan(200);
        for (const mau of ['#2d2364', '#f8f9fe', '#1c1a33']) expect(SW).not.toContain(mau);
    });

    it('vẫn trả mã 503, không lưu, có nút thử lại', () => {
        expect(trang).toContain('status: 503');
        expect(trang).toContain("'Cache-Control': 'no-store'");
        expect(trang).toContain('location.reload()');
    });
});
