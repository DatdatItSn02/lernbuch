// @vitest-environment node
// Giao diện L, đợt 8: logo là dấu "L." (public/logo/dau.svg) đứng trước chữ lb-logo, chỉ ở giao diện L.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const doc = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

describe('logo giao diện L', () => {
    it('app.css gắn dấu trước lb-logo, chỉ dưới [data-skin="l"]', () => {
        const css = doc('resources/css/app.css');
        expect(css).toContain('[data-skin="l"] .lb-logo::before {');
        expect(css).toContain("url('/logo/dau.svg')");
        const dong = css.split('\n').filter((d) => d.includes('.lb-logo') && !d.trim().startsWith('/*'));
        for (const d of dong) expect(d.trim().startsWith('[data-skin="l"]'), d).toBe(true);
    });

    it('public/logo/dau.svg là SVG hợp lệ cùng bản trong design/logo, màu giao diện L', () => {
        const svg = doc('public/logo/dau.svg');
        expect(svg).toBe(doc('design/logo/dau.svg'));
        expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
        for (const mau of ['#161a25', '#faf6f1', '#f5ac69']) expect(svg).toContain(mau);
    });

    it('bốn đầu trang đều có lb-logo (dấu hiện ở cả bốn)', () => {
        for (const p of [
            'resources/js/app/components/ShellL.tsx',
            'resources/views/layouts/tai-khoan.blade.php',
            'resources/views/layouts/cong-khai.blade.php',
            'resources/views/trang-chu-l.blade.php',
        ])
            expect(doc(p), p).toContain('lb-logo');
    });
});
