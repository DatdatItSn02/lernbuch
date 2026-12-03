import { describe, expect, it } from 'vitest';
import { tenFileTai } from './taiKhoanDuLieu';

describe('tenFileTai', () => {
    it('đọc tên file từ Content-Disposition, có hay không có nháy; thiếu thì tên mặc định', () => {
        expect(tenFileTai('attachment; filename=lernbuch-du-lieu-20261204.json')).toBe('lernbuch-du-lieu-20261204.json');
        expect(tenFileTai('attachment; filename="lernbuch-du-lieu-20261204.json"')).toBe('lernbuch-du-lieu-20261204.json');
        expect(tenFileTai("attachment; filename*=UTF-8''du%20lieu.json")).toBe('du lieu.json');
        expect(tenFileTai(null)).toBe('lernbuch-du-lieu.json');
        expect(tenFileTai('inline')).toBe('lernbuch-du-lieu.json');
    });
});
