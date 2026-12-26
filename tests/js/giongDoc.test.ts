// @vitest-environment node
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { chuanHoaChu, datThuMucGiong, diaChiGiong, maGiong, sha1, type Giong } from '../../resources/js/app/lib/giongDoc';

// Tên file giọng đọc tính ở trình duyệt phải trùng tên máy chủ và công cụ tạo file tính bằng thư viện chuẩn.
describe('sha1 của giongDoc.ts so với Node', () => {
    const chuan = (chu: string) => createHash('sha1').update(chu, 'utf8').digest('hex');

    it('mọi độ dài từ 0 tới 200 byte (qua ranh giới các khối 64 byte), chữ hai byte, ba byte, bốn byte', () => {
        for (let n = 0; n <= 200; n++) {
            const chu = 'ä'.repeat(Math.floor(n / 2)) + 'x'.repeat(n % 2);
            expect(sha1(chu), `${n} byte`).toBe(chuan(chu));
        }
        for (const chu of ['st3-f4|normal|Grüße aus Köln!', '„Schön“, sagte sie … – 20 €', '🙂 ß 桌子']) expect(sha1(chu)).toBe(chuan(chu));
    });
});

it('tên file khớp ca thử chung với máy chủ (AmThanhTest) và công cụ Python', () => {
    const { ca } = JSON.parse(readFileSync(new URL('../chung/audio-hash.json', import.meta.url), 'utf8')) as { ca: { ten: string; giong: string; chu: string; chu_chuan: string; hash: string; path: string }[] };
    datThuMucGiong('/audio');
    for (const c of ca) {
        const giong = c.giong as Giong;
        expect(chuanHoaChu(c.chu), c.ten).toBe(c.chu_chuan);
        expect(maGiong(c.chu, giong), c.ten).toBe(c.hash);
        expect(diaChiGiong(c.chu, giong), c.ten).toBe(`/audio/${c.path}`);
    }
    datThuMucGiong(undefined);
    expect(ca.filter((c) => c.giong.startsWith('st3-'))).toHaveLength(2);
});
