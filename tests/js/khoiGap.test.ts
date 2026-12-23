// @vitest-environment node
// Giao diện L, đợt 5e: mũi tên của khối gập chỉ có ở giao diện L, gắn đúng sáu summary.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const doc = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const dem = (s: string) => s.split('lb-gap').length - 1;

describe('khối gập lb-gap', () => {
    it('app.css có mũi tên cho khối gập; từ đợt 9 không còn tiền tố [data-skin="l"]', () => {
        const css = doc('resources/css/app.css');
        expect(css).toContain('summary.lb-gap::before {');
        expect(css).not.toContain('data-skin');
    });

    it('đúng sáu summary trong năm file có lb-gap', () => {
        expect(
            [
                'resources/js/app/screens/viet/BaiViet.tsx',
                'resources/js/app/components/nghe/BangPhimTat.tsx',
                'resources/js/app/screens/nghe/Nghe.tsx',
                'resources/js/app/screens/caiDat/AppDuLieu.tsx',
                'resources/js/app/screens/hoTro/TroGiup.tsx',
            ].map((p) => dem(doc(p))),
        ).toEqual([2, 1, 1, 1, 1]);
    });
});
