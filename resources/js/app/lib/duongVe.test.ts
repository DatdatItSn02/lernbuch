// Đợt 27e: đường quay lại chỉ nhận đường trong app; lần ngược được tới bài đang học.
import { describe, expect, it } from 'vitest';
import { baiDangHoc, docVe, duongVe, kemVe } from './duongVe';

const BAI = '/khoa-hoc/K13/S02/hoc?b=3&t=2';

describe('đường quay lại', () => {
    it('chỉ nhận đường trong app', () => {
        for (const x of ['/ngu-phap', BAI, '/chu-de/a?cap=1#x']) expect(docVe(x)).toBe(x);
        for (const x of ['//evil.example', 'https://evil.example', '/\\evil.example', '/\t/evil.example', '/a\\b', 'javascript:alert(1)', 'ngu-phap', '', null, undefined, 5, {}])
            expect(docVe(x)).toBeNull();
        expect(duongVe('//evil.example', '/nghe')).toBe('/nghe');
        expect(duongVe(BAI, '/nghe')).toBe(BAI);
    });

    it('kemVe giữ tham số đang có, đọc lại đúng như cũ', () => {
        expect(kemVe('/nghe/5', null)).toBe('/nghe/5');
        const d = kemVe('/nghe/5?on=1', BAI);
        expect(d.startsWith('/nghe/5?on=1&ve=')).toBe(true);
        expect(new URLSearchParams(d.split('?')[1]).get('ve')).toBe(BAI);
    });

    it('baiDangHoc: thẳng từ bài, hay qua màn chủ đề, màn thẻ đứng giữa; không có bài thì null, không lặp mãi', () => {
        expect(baiDangHoc(BAI)).toBe(BAI);
        const chuDe = kemVe('/chu-de/moebel?cap=1', BAI);
        expect(baiDangHoc(chuDe)).toBe(BAI);
        expect(baiDangHoc(kemVe('/tu/9', chuDe))).toBe(BAI);
        expect(baiDangHoc('/chu-de/moebel')).toBeNull();
        expect(baiDangHoc('/chu-de/moebel?ve=//evil.example')).toBeNull();
        let sau = BAI;
        for (let i = 0; i < 6; i++) sau = kemVe('/chu-de/a', sau);
        expect(baiDangHoc(sau)).toBeNull();
        expect(baiDangHoc(null)).toBeNull();
    });
});
