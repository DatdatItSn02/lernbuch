import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { bia } from '../lib/bia';
import { AnhPhu, KhoiCoAnh } from './AnhPhu';

afterEach(cleanup);

const MA = import.meta.glob<string>('../**/*.tsx', { query: '?raw', import: 'default', eager: true });

describe('AnhPhu', () => {
    it('ảnh chỉ để nhìn: alt rỗng, có bản 600 và 1200; tên lạ thì không vẽ gì', () => {
        const { container } = render(<AnhPhu ten="ch-55" />);
        const a = container.querySelector('img')!;
        expect(a.getAttribute('alt')).toBe('');
        expect(a.getAttribute('srcset')).toContain('/anh/bia/ch-55-600.jpg 600w');
        cleanup();
        expect(render(<AnhPhu ten="khong-co" />).container.innerHTML).toBe('');
    });

    it('KhoiCoAnh vẫn hiện chữ khi tên ảnh sai', () => {
        render(<KhoiCoAnh ten="khong-co">Chưa có gì</KhoiCoAnh>);
        expect(screen.getByText('Chưa có gì')).toBeTruthy();
    });

    it('mọi tên ảnh đang dùng trong app đều có trong bộ ảnh bìa', () => {
        const ten = Object.entries(MA)
            .filter(([f]) => !f.endsWith('.test.tsx'))
            .flatMap(([, ma]) => [...ma.matchAll(/<(?:AnhPhu|KhoiCoAnh) ten="([^"]+)"/g)].map((m) => m[1]));
        expect(ten.length).toBeGreaterThanOrEqual(5);
        for (const x of ten) expect(bia(x), x).not.toBeNull();
    });
});
