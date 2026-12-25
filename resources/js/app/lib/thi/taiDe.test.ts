// Đề thi thử đợt 26: tải nội dung mọi phần của đề rồi dựng tờ đề, một lần cho mỗi khuôn đề.
import { beforeEach, describe, expect, it } from 'vitest';
import { DE_THI, mayChuThi } from '../../../test/deThiGia';
import { giaApi, type Tuyen } from '../../../test/fakeApi';
import { deThiDaTai, quenDeThiChoTest, taiDeThi } from './taiDe';

const NOI_DUNG = ['/api/v1/nghe/11', '/api/v1/doc/13', '/api/v1/viet/14', '/api/v1/viet/15', '/api/v1/noi/16'];

beforeEach(() => {
    quenDeThiChoTest();
});

describe('taiDeThi', () => {
    it('tải mọi phần một lượt rồi dựng tờ đề; hai nơi gọi cùng lúc dùng chung một lượt tải; lần sau lấy bản đã dựng', async () => {
        const goi = giaApi(mayChuThi().tuyen);
        expect(deThiDaTai(9)).toBeNull();
        const [a, b] = await Promise.all([taiDeThi(DE_THI), taiDeThi(DE_THI)]);
        expect(a).toBe(b);
        expect(a.phan.map((p) => p.id)).toEqual([1, 2, 3, 4, 5]);
        expect(goi.map((g) => g.url).sort()).toEqual([...NOI_DUNG].sort());
        expect(deThiDaTai(9)).toBe(a);
        expect(await taiDeThi(DE_THI)).toBe(a);
        // Cùng khuôn nhưng là đối tượng khác (trang bìa tải lại đề): vẫn không tải lại nội dung
        expect(await taiDeThi({ ...DE_THI, attempts: [{ id: 40, no: 1, finished_at: 1, percent: 70, passed: true }] })).toBe(a);
        expect(goi).toHaveLength(5);
    });

    it('một phần tải hỏng: cả lượt hỏng, không giữ tờ đề dở; gọi lại thì tải lại từ đầu', async () => {
        let hong = true;
        const may = mayChuThi();
        const docThat = may.tuyen['GET /api/v1/doc/13'];
        const doc: Tuyen = (b, u) => (hong ? { status: 500, json: { message: 'lỗi' } } : docThat(b, u));
        const goi = giaApi({ ...may.tuyen, 'GET /api/v1/doc/13': doc });
        await expect(taiDeThi(DE_THI)).rejects.toThrow();
        expect(deThiDaTai(9)).toBeNull();
        hong = false;
        const thi = await taiDeThi(DE_THI);
        expect(thi.phan).toHaveLength(5);
        expect(goi).toHaveLength(10);
    });

    it('đề đổi khuôn ở máy chủ (đổi số phút, bớt phần): dựng lại tờ đề, không dùng bản cũ', async () => {
        const goi = giaApi(mayChuThi().tuyen);
        const cu = await taiDeThi(DE_THI);
        const moi = await taiDeThi({ ...DE_THI, format: undefined });
        expect(moi).not.toBe(cu);
        expect(cu.moDun[0].phut).toBe(20);
        expect(moi.moDun[0].phut).toBeNull();
        expect(deThiDaTai(9)).toBe(moi);
        const bot = await taiDeThi({ ...DE_THI, parts: DE_THI.parts.slice(0, 2), format: undefined });
        expect(bot.phan.map((p) => p.id)).toEqual([1, 2]);
        // Lần dựng lại cuối chỉ tải hai phần còn lại của đề
        expect(goi).toHaveLength(5 + 5 + 2);
    });
});
