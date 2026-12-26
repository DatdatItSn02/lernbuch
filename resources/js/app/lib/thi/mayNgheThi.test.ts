// Đề thi thử đợt 26: máy nghe của phần Hören. Phát từng đoạn đúng số lần, nghỉ giữa các lần, dừng đúng chỗ khi giọng lỗi.
import { describe, expect, it, vi } from 'vitest';
import { fakeAudio } from '../../../test/fakeAudio';
import { fakeSpeech } from '../../../test/fakeSpeech';
import { datThuMucGiong, diaChiGiong } from '../giongDoc';
import type { SpeakResult } from '../speech';
import type { CauThoai, DoanNghe } from './deThi';
import { NGHI_GIUA_DOAN, NGHI_GIUA_LAN, nguonGiong, phatTeil, type BaoNghe, type NguonDoc } from './mayNgheThi';

const DOAN: DoanNghe[] = [
    { so: 1, ansage: { chu: 'Nummer 1.', nguoi: 0 }, loi: [{ chu: 'Guten Tag.', nguoi: 1 }, { chu: 'Hallo.', nguoi: 2 }] },
    { so: 2, ansage: { chu: 'Nummer 2.', nguoi: 0 }, loi: [{ chu: 'Tschüs.', nguoi: 2 }] },
];

/** Nguồn đọc giả: ghi lại mọi việc theo thứ tự; kq: kết quả của lần đọc thứ k (mặc định ok). */
function nguonGia(kq: Record<number, SpeakResult> = {}) {
    const viec: string[] = [];
    let lan = 0;
    const nguon: NguonDoc = {
        doc: vi.fn(async (c: CauThoai) => {
            viec.push(`${c.nguoi}:${c.chu}`);
            return kq[lan++] ?? 'ok';
        }),
        nghi: vi.fn(async (ms: number) => {
            viec.push(`nghỉ ${ms}`);
            return true;
        }),
        huy: vi.fn(),
    };
    return { nguon, viec };
}

const chay = (doan: DoanNghe[], lan: number, tu: { i: number; l: number }, nguon: NguonDoc) =>
    new Promise<Parameters<BaoNghe>[0][]>((xong) => {
        const bao: Parameters<BaoNghe>[0][] = [];
        phatTeil(doan, lan, tu, nguon, (s) => {
            bao.push(s);
            if (s.tt !== 'dang') xong(bao);
        });
    });

describe('phatTeil', () => {
    it('mỗi đoạn phát hai lần liền nhau, lần đầu có đọc dòng Ansage; nghỉ ngắn giữa hai lần, nghỉ dài trước đoạn sau; xong thì báo xong', async () => {
        const { nguon, viec } = nguonGia();
        const bao = await chay(DOAN, 2, { i: 0, l: 1 }, nguon);
        expect(viec).toEqual([
            '0:Nummer 1.', '1:Guten Tag.', '2:Hallo.', `nghỉ ${NGHI_GIUA_LAN}`,
            '1:Guten Tag.', '2:Hallo.', `nghỉ ${NGHI_GIUA_DOAN}`,
            '0:Nummer 2.', '2:Tschüs.', `nghỉ ${NGHI_GIUA_LAN}`,
            '2:Tschüs.',
        ]);
        expect(bao.filter((s) => !s.nghi).map((s) => [s.tt, s.i, s.l])).toEqual([['dang', 0, 1], ['dang', 0, 2], ['dang', 1, 1], ['dang', 1, 2], ['xong', 2, 1]]);
        expect(bao.filter((s) => s.nghi).map((s) => [s.i, s.l])).toEqual([[0, 1], [0, 2], [1, 1]]);
    });

    it('nghe một lần: mỗi đoạn một lượt, chỉ có quãng nghỉ dài giữa hai đoạn', async () => {
        const { nguon, viec } = nguonGia();
        const bao = await chay(DOAN, 1, { i: 0, l: 1 }, nguon);
        expect(viec).toEqual(['0:Nummer 1.', '1:Guten Tag.', '2:Hallo.', `nghỉ ${NGHI_GIUA_DOAN}`, '0:Nummer 2.', '2:Tschüs.']);
        expect(bao.at(-1)).toMatchObject({ tt: 'xong', i: 2 });
    });

    it('nghe tiếp từ chỗ dở: đúng đoạn, đúng lần (lần hai không đọc lại Ansage); lần phát vượt số lần thì coi là lần cuối', async () => {
        const a = nguonGia();
        await chay(DOAN, 2, { i: 1, l: 2 }, a.nguon);
        expect(a.viec).toEqual(['2:Tschüs.']);
        const b = nguonGia();
        await chay(DOAN, 2, { i: 0, l: 5 }, b.nguon);
        expect(b.viec.slice(0, 3)).toEqual(['1:Guten Tag.', '2:Hallo.', `nghỉ ${NGHI_GIUA_DOAN}`]);
    });

    it('bài một đoạn không có Ansage (A2 Teil 2): đọc thẳng lời, hai lần', async () => {
        const { nguon, viec } = nguonGia();
        await chay([{ so: null, ansage: null, loi: [{ chu: 'Achtung.', nguoi: 1 }] }], 2, { i: 0, l: 1 }, nguon);
        expect(viec).toEqual(['1:Achtung.', `nghỉ ${NGHI_GIUA_LAN}`, '1:Achtung.']);
    });

    it('giọng lỗi giữa chừng: dừng ở đầu lần phát đó và báo lỗi; lần phát lỗi không tính là đã nghe', async () => {
        const loi = nguonGia({ 4: 'error' });
        const bao = await chay(DOAN, 2, { i: 0, l: 1 }, loi.nguon);
        // Lần đọc thứ 5 là câu "Hallo." của lần phát thứ hai của đoạn 1
        expect(bao.at(-1)).toEqual({ tt: 'cho', i: 0, l: 2, nghi: false, loi: 'error' });
        expect(loi.viec.at(-1)).toBe('2:Hallo.');

        const khongGiong = nguonGia({ 0: 'no-voice' });
        expect((await chay(DOAN, 2, { i: 0, l: 1 }, khongGiong.nguon)).at(-1)).toMatchObject({ tt: 'cho', i: 0, l: 1, loi: 'no-voice' });
        const ngat = nguonGia({ 1: 'interrupted' });
        expect((await chay(DOAN, 2, { i: 0, l: 1 }, ngat.nguon)).at(-1)).toMatchObject({ tt: 'cho', i: 0, l: 1, loi: 'ngat' });
    });

    it('dừng (rời Teil): tắt giọng, không đọc tiếp, không báo gì thêm', async () => {
        const viec: string[] = [];
        let tha: (v: SpeakResult) => void = () => undefined;
        const nguon: NguonDoc = {
            doc: vi.fn((c: CauThoai) => {
                viec.push(c.chu);
                return new Promise<SpeakResult>((r) => (tha = r));
            }),
            nghi: vi.fn(async () => true),
            huy: vi.fn(),
        };
        const bao = vi.fn();
        const dung = phatTeil(DOAN, 2, { i: 0, l: 1 }, nguon, bao);
        await vi.waitFor(() => expect(viec).toEqual(['Nummer 1.']));
        dung();
        expect(nguon.huy).toHaveBeenCalledTimes(1);
        tha('interrupted');
        await new Promise((r) => setTimeout(r, 20));
        expect(viec).toEqual(['Nummer 1.']);
        expect(bao).toHaveBeenCalledTimes(1);
    });

    it('quãng nghỉ bị huỷ thì thôi, không báo xong', async () => {
        const viec: string[] = [];
        const nguon: NguonDoc = { doc: vi.fn(async (c: CauThoai) => (viec.push(c.chu), 'ok' as const)), nghi: vi.fn(async () => false), huy: vi.fn() };
        const bao = vi.fn();
        phatTeil(DOAN, 2, { i: 0, l: 1 }, nguon, bao);
        await vi.waitFor(() => expect(nguon.nghi).toHaveBeenCalledTimes(1));
        await new Promise((r) => setTimeout(r, 20));
        expect(viec).toEqual(['Nummer 1.', 'Guten Tag.', 'Hallo.']);
        expect(bao.mock.calls.map((c) => c[0].tt)).toEqual(['dang', 'dang']);
    });

    it('tải trước các câu còn lại của đoạn và câu mở đầu đoạn sau, mỗi đoạn một lần', async () => {
        const { nguon } = nguonGia();
        const taiTruoc = vi.fn();
        await chay(DOAN, 2, { i: 0, l: 1 }, { ...nguon, taiTruoc });
        expect(taiTruoc.mock.calls.map(([ds]) => (ds as CauThoai[]).map((c) => c.chu))).toEqual([['Guten Tag.', 'Hallo.', 'Nummer 2.'], ['Tschüs.']]);
    });
});

describe('nguonGiong: file giọng Lernbuch rồi giọng của máy', () => {
    const cau: CauThoai = { chu: 'Guten Tag.', nguoi: 1, giong: 'st3-m4' };
    const nhip = () => new Promise((r) => setTimeout(r, 0));

    it('có file: phát đúng giọng của người nói, không cần máy có giọng tiếng Đức', async () => {
        const synth = fakeSpeech([]);
        const am = fakeAudio();
        datThuMucGiong('/audio');
        const kq = nguonGiong().doc(cau);
        expect(am.cacLan).toEqual([{ url: diaChiGiong('Guten Tag.', 'st3-m4'), tocDo: 1 }]);
        am.xong();
        expect(await kq).toBe('ok');
        expect(synth.spoken).toHaveLength(0);
    });

    it('không có file: người nói thứ k dùng giọng thứ k của máy; máy không có giọng thì no-voice', async () => {
        const synth = fakeSpeech([{ lang: 'de-DE', name: 'Anna' }, { lang: 'de-DE', name: 'Markus' }]);
        fakeAudio({ thieu: () => true });
        datThuMucGiong('/audio');
        const kq = nguonGiong().doc(cau);
        await nhip();
        expect(synth.spoken.map((u) => [u.text, (u.voice as { name: string }).name, u.rate])).toEqual([['Guten Tag.', 'Markus', 0.95]]);
        synth.finish();
        expect(await kq).toBe('ok');
        fakeSpeech([{ lang: 'en-US', name: 'Sam' }]);
        expect(await nguonGiong().doc(cau)).toBe('no-voice');
    });

    it('huỷ khi đang phát: im ngay, không đọc tiếp bằng giọng của máy', async () => {
        const synth = fakeSpeech();
        const am = fakeAudio();
        datThuMucGiong('/audio');
        const nguon = nguonGiong();
        const kq = nguon.doc(cau);
        nguon.huy();
        expect(await kq).toBe('interrupted');
        expect(am.the?.paused).toBe(true);
        expect(synth.spoken).toHaveLength(0);
    });

    it('tải trước: hỏi file của từng câu theo giọng của người nói', () => {
        datThuMucGiong('/audio');
        const goi = vi.fn(async () => ({ status: 200 }));
        vi.stubGlobal('fetch', goi);
        nguonGiong().taiTruoc?.([cau, { chu: 'Hallo.', nguoi: 0 }]);
        expect(goi.mock.calls.map((c) => (c as unknown[])[0])).toEqual([diaChiGiong('Guten Tag.', 'st3-m4'), diaChiGiong('Hallo.')]);
    });
});
