// Đề thi thử đợt 26 (mục 4b): gửi lần lượt từng đoạn ghi âm lên máy chủ nhận chữ, ghép chữ theo thứ tự.
import { describe, expect, it, vi } from 'vitest';
import { giaApi, type LanGoi } from '../../test/fakeApi';
import { DOAN_TOI_DA, taoNgheTam } from './ngheTam';

const WAV = new Uint8Array([77, 97, 110]);
const DUONG = 'POST /api/v1/noi/16/nghe-tam';
const seq = (goi: LanGoi[]) => goi.map((g) => (g.body as { seq: number }).seq);
/** Chờ lượt gọi đang bay (máy chủ giả trả lời ngay) được xử lý xong. */
const lang = () => new Promise((xong) => setTimeout(xong, 30));

function may(chu: Record<number, string | number>, doi: { giuHet?: boolean } = {}) {
    const goi = giaApi({
        [DUONG]: (body) => {
            const k = (body as { seq: number }).seq;
            const c = chu[k];
            return typeof c === 'number' ? { status: c, json: { code: 'loi', message: '' } } : { json: { data: { seq: k, text: c ?? '' } } };
        },
    });
    const onChu = vi.fn();
    const onLoi = vi.fn();
    return { goi, onChu, onLoi, n: taoNgheTam(16, { onChu, onLoi, ...doi }) };
}

describe('taoNgheTam', () => {
    it('gửi từng đoạn (base64, kèm thứ tự), ghép chữ theo thứ tự, bỏ đoạn rỗng; ket trả đủ chữ và du', async () => {
        const { goi, onChu, onLoi, n } = may({ 0: ' Guten Tag, ', 1: '', 2: 'ich heiße Linh.' });
        n.nhan(WAV, 0);
        n.nhan(WAV, 1);
        n.nhan(WAV, 2);
        expect(await n.ket()).toEqual({ chu: 'Guten Tag, ich heiße Linh.', du: true, soDoan: 3 });
        expect(goi.map((g) => g.body)).toEqual([{ audio: 'TWFu', seq: 0 }, { audio: 'TWFu', seq: 1 }, { audio: 'TWFu', seq: 2 }]);
        expect(onChu.mock.calls.map((c) => c[0])).toEqual(['Guten Tag,', 'Guten Tag,', 'Guten Tag, ich heiße Linh.']);
        expect(onLoi).not.toHaveBeenCalled();
    });

    it('mỗi lúc chỉ một lượt gọi; đoạn tới sau khi đã dừng ghi vẫn được gửi và ket chờ nó', async () => {
        const { goi, n } = may({ 0: 'eins', 1: 'zwei' });
        n.nhan(WAV, 0);
        expect(goi).toHaveLength(1);
        n.nhan(WAV, 1);
        expect(goi).toHaveLength(1);
        const kq = n.ket();
        expect(await kq).toEqual({ chu: 'eins zwei', du: true, soDoan: 2 });
        expect(seq(goi)).toEqual([0, 1]);
    });

    it('máy chủ từ chối hay lỗi: báo một lần, thôi gửi tới hết lượt ghi; chữ đã có vẫn giữ, du là false', async () => {
        const { goi, onChu, onLoi, n } = may({ 0: 'eins', 1: 429, 2: 'drei' });
        n.nhan(WAV, 0);
        n.nhan(WAV, 1);
        n.nhan(WAV, 2);
        await vi.waitFor(() => expect(onLoi).toHaveBeenCalledTimes(1));
        n.nhan(WAV, 3);
        expect(await n.ket()).toEqual({ chu: 'eins', du: false, soDoan: 4 });
        expect(seq(goi)).toEqual([0, 1]);
        expect(onChu).toHaveBeenCalledTimes(1);
    });

    it('mất mạng cũng là lỗi: không ném ra ngoài, lượt ghi không hỏng', async () => {
        vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('mất mạng'))));
        const onLoi = vi.fn();
        const n = taoNgheTam(16, { onChu: vi.fn(), onLoi });
        n.nhan(WAV, 0);
        expect(await n.ket()).toEqual({ chu: '', du: false, soDoan: 1 });
        expect(onLoi).toHaveBeenCalledTimes(1);
    });

    it('hàng chờ quá ba đoạn: bỏ đoạn cũ nhất chưa gửi (chữ chỉ để người nói thấy app đang nghe), du là false', async () => {
        const { goi, n } = may({ 0: 'a', 1: 'b', 2: 'c', 3: 'd', 4: 'e' });
        for (const k of [0, 1, 2, 3, 4]) n.nhan(WAV, k);
        expect(await n.ket()).toEqual({ chu: 'a c d e', du: false, soDoan: 5 });
        expect(seq(goi)).toEqual([0, 2, 3, 4]);
    });

    it('giuHet (bài nói dài dùng chữ làm lời chép): không bỏ đoạn nào', async () => {
        const { goi, n } = may({ 0: 'a', 1: 'b', 2: 'c', 3: 'd', 4: 'e' }, { giuHet: true });
        for (const k of [0, 1, 2, 3, 4]) n.nhan(WAV, k);
        expect(await n.ket()).toEqual({ chu: 'a b c d e', du: true, soDoan: 5 });
        expect(seq(goi)).toEqual([0, 1, 2, 3, 4]);
    });

    it('đoạn vượt số máy chủ nhận thì không gửi, du là false', async () => {
        const { goi, n } = may({ 0: 'a' }, { giuHet: true });
        n.nhan(WAV, 0);
        n.nhan(WAV, DOAN_TOI_DA);
        expect(await n.ket()).toEqual({ chu: 'a', du: false, soDoan: 2 });
        expect(seq(goi)).toEqual([0]);
    });

    it('huy: không gửi gì nữa, không báo gì nữa, ket trả ngay', async () => {
        const { goi, onChu, onLoi, n } = may({ 0: 'a', 1: 'b' });
        n.nhan(WAV, 0);
        n.nhan(WAV, 1);
        n.huy();
        n.nhan(WAV, 2);
        expect(await n.ket()).toEqual({ chu: '', du: true, soDoan: 2 });
        await lang();
        expect(seq(goi)).toEqual([0]);
        expect(onChu).not.toHaveBeenCalled();
        expect(onLoi).not.toHaveBeenCalled();
    });

    it('chưa có đoạn nào: ket trả chữ rỗng', async () => {
        expect(await may({}).n.ket()).toEqual({ chu: '', du: true, soDoan: 0 });
    });
});
