// G5 tuần 2: bảng ca chung với App\Support\CongKhai\ChuNguPhap (tests/Feature/ChuNguPhapTest.php). Bản TypeScript là bản gốc.
import { describe, expect, it } from 'vitest';
import bang from '../../../../tests/chung/ngu-phap-chu.json';
import { tachTieng, tenBai, tieuDeNho, tieuDePhan } from './nguPhap';

describe('bảng ca chữ ngữ pháp dùng chung với PHP', () => {
    it.each(bang.tachTieng)('tachTieng %#', ({ vao, ra }) => expect(tachTieng(vao)).toEqual(ra));
    it.each(bang.tieuDePhan)('tieuDePhan %#', ({ vao, ra }) => expect(tieuDePhan(vao)).toBe(ra));
    it.each(bang.tieuDeNho)('tieuDeNho %#', ({ vao, ra }) => expect(tieuDeNho(vao)).toBe(ra));
    it.each(bang.tenBai)('tenBai %#', ({ vao, ra }) => expect(tenBai(vao as Parameters<typeof tenBai>[0])).toEqual(ra));

    it('bảng có đủ ca', () => {
        expect(bang.tachTieng.length).toBeGreaterThanOrEqual(10);
        expect(bang.tenBai.length).toBeGreaterThanOrEqual(5);
    });
});
