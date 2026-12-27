import { describe, expect, it } from 'vitest';
import type { BaiNguPhapTomTat } from './baiTap';
import type { BaiNgheTomTat } from './nghe';
import { chuBaiNguPhap, docChuong, docMaBai, mucMoSan, mucNghe, mucNguPhap } from './theoChuong';

const nghe = (id: number, title: string, doi: Partial<BaiNgheTomTat> = {}): BaiNgheTomTat => ({ id, title, level: 'A1', kind: 'tts', timed: true, segments: 10, passed: 0, own: false, ...doi });
const CHU = { chuong: (n: string) => `Chương ${n}`, khac: 'Khác' };

describe('mã bài', () => {
    it('đọc mã chương, chữ của bài và tên; tên không có mã thì null', () => {
        expect(docMaBai('K03A · Was ist das? · Dialog')).toEqual({ chuong: 'K03', chu: 'A', ten: 'Was ist das? · Dialog' });
        expect(docMaBai('K03 · Dinge um uns · Hörtext')).toEqual({ chuong: 'K03', chu: '', ten: 'Dinge um uns · Hörtext' });
        expect(docMaBai('Im Café')).toBeNull();
        expect(docMaBai('K3A · Zu kurz')).toBeNull();
    });
});

describe('bài nghe theo chương', () => {
    const ds = mucNghe(
        [
            nghe(1, 'K01A · Guten Tag! · Dialog', { passed: 10 }),
            nghe(2, 'K01B · Woher kommst du? · Dialog', { passed: 4 }),
            nghe(3, 'K01 · Hallo! · Hörtext'),
            nghe(4, 'K02A · Das bin ich · Dialog', { locked: true }),
            nghe(5, 'Im Café', { segments: 3, passed: 9 }),
            nghe(6, 'Am Bahnhof', { level: 'A2' }),
        ],
        CHU,
    );

    it('mỗi chương một mục: tên lấy ở bài nghe chung của chương, đếm câu đã đạt; bài lẻ gom cuối mỗi cấp', () => {
        expect(ds.map((m) => [m.ma, m.nhan, m.ten, m.duc, m.level, `${m.daHoc}/${m.tong}`, m.khoa])).toEqual([
            ['K01', '1', 'Hallo!', true, 'A1', '14/30', false],
            // Chưa có bài nghe chung thì gọi theo số chương
            ['K02', '2', 'Chương 2', false, 'A1', '0/10', true],
            // Đạt nhiều hơn số câu (bài vừa sửa) thì tính là đủ
            ['A1-khac', '+', 'Khác', false, 'A1', '3/3', false],
            ['A2-khac', '+', 'Khác', false, 'A2', '0/10', false],
        ]);
        expect(ds[0].bia?.ten).toBe('ch-01');
        expect(ds[0].bai.map((x) => [x.chu, x.ten])).toEqual([
            ['A', 'Guten Tag!'],
            ['B', 'Woher kommst du?'],
            ['', 'Hallo!'],
        ]);
    });

    it('máy chủ trả bài lẻ trước thì mục bài lẻ vẫn đứng sau các chương của cấp đó', () => {
        const lon = mucNghe([nghe(6, 'Am Bahnhof', { level: 'A2' }), nghe(5, 'Im Café'), nghe(1, 'K01A · Guten Tag! · Dialog'), nghe(7, 'K13A · Neue Nachbarn · Dialog', { level: 'A2' })], CHU);
        expect(lon.map((m) => m.ma)).toEqual(['K13', 'A2-khac', 'K01', 'A1-khac']);
    });

    it('mở sẵn: chương đang học, rồi chương làm dở, rồi chương chưa làm hết, rồi chương đầu', () => {
        expect(mucMoSan(ds, 'K02')).toBe(1);
        expect(mucMoSan(ds, null)).toBe(0);
        expect(mucMoSan(ds, 'K40')).toBe(0);
        const xong = ds.map((m) => ({ ...m, daHoc: m.tong }));
        expect(mucMoSan(xong, null)).toBe(0);
        expect(mucMoSan([xong[0], ds[1]], undefined)).toBe(1);
    });
});

describe('bài ngữ pháp theo chương', () => {
    const bai = (slug: string, title: string, doi: Partial<BaiNguPhapTomTat> = {}): BaiNguPhapTomTat => ({ slug, title, level: 'A1', chapter: null, exercises: 0, ...doi });
    const D = {
        chapters: [
            { code: 'A1-K02', level: 'A1', no: 0, name: 'K02 · Ich und meine Familie · Me and my family' },
            { code: 'A1-3', level: 'A1', no: 3, name: 'Động từ' },
            { code: 'A1-9', level: 'A1', no: 9, name: 'Bổ trợ' },
            { code: 'A2-1', level: 'A2', no: 1, name: 'Chưa có bài' },
        ],
        lessons: [
            bai('a', 'K02A · Numbers · haben', { chapter: 'A1-K02' }),
            bai('b', 'K02B · Possessive words', { chapter: 'A1-K02', locked: true }),
            bai('c', 'Verben', { chapter: 'A1-3' }),
            bai('d', 'Tra nhanh'),
            bai('e', 'Slang', { level: null }),
        ],
    };

    it('tên chương: mã và bản dịch tách riêng; chương thường dùng số của nó, chương bổ trợ là dấu cộng', () => {
        expect(docChuong(D.chapters[0])).toEqual({ chuong: 'K02', nhan: '2', ten: 'Ich und meine Familie', duc: true, phu: 'Me and my family' });
        expect(docChuong(D.chapters[1])).toEqual({ chuong: null, nhan: '3', ten: 'Động từ', duc: false, phu: null });
        expect(docChuong(D.chapters[2]).nhan).toBe('+');
    });

    it('chương không có bài thì bỏ; bài tra cứu và chuyên đề mỗi loại một mục cuối', () => {
        const ds = mucNguPhap(D, new Set(['a', 'c']), { traCuu: 'Tra cứu', chuyenDe: 'Chuyên đề' });
        expect(ds.map((m) => [m.ma, m.ten, m.level, `${m.daHoc}/${m.tong}`])).toEqual([
            ['A1-K02', 'Ich und meine Familie', 'A1', '1/2'],
            ['A1-3', 'Động từ', 'A1', '1/1'],
            ['A1-tra-cuu', 'Tra cứu', 'A1', '0/1'],
            ['x-tra-cuu', 'Chuyên đề', null, '0/1'],
        ]);
    });

    it('bài khoá học: điểm đầu là tên, các điểm còn lại dòng dưới; đang tìm thì điểm khớp lên làm tên', () => {
        const b = bai('a', 'K02A · Numbers · haben · Age', { chapter: 'A1-K02' });
        expect(chuBaiNguPhap(b)).toEqual({ chuong: 'K02', chu: 'A', ten: 'Numbers', duc: false, phu: 'haben · Age' });
        expect(chuBaiNguPhap(b, (x) => x === 'haben')).toMatchObject({ ten: 'haben', phu: 'Numbers · Age' });
        expect(chuBaiNguPhap(b, () => false).ten).toBe('Numbers');
        expect(chuBaiNguPhap(bai('x', 'K02B · Eins')).phu).toBeNull();
        expect(chuBaiNguPhap(bai('y', 'Genus', { title_de: 'Genus: der, die, das', title_local: 'Giống danh từ' }))).toEqual({ chuong: null, chu: '', ten: 'Genus: der, die, das', duc: true, phu: 'Giống danh từ' });
    });
});
