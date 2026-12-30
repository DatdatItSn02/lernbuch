// Đề thi thử đợt 26: trình thi. Đi hết một đề nhỏ, nộp theo phần thi, mất mạng lúc nộp, hết giờ tự nộp, AI chấm và tự chấm.
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { batDauGhi, coMicro, sangWav16k } from '../../lib/ghiAm';
import type { DeChiTiet, PhanNop } from '../../lib/deLuyen';
import { taiDeThi, quenDeThiChoTest } from '../../lib/thi/taiDe';
import { baiMoi, datBai, layBai, quenHetChoTest, type BaiThi } from '../../lib/thi/trangThai';
import { META, SAN_SANG } from '../../../test/aiGia';
import { BAI_MAU_C2, CAU_VIET_LAI, DE_THI, DE_VIET_C2, mayChuThi } from '../../../test/deThiGia';
import { giaApi, toiMau, type LanGoi, type Tuyen } from '../../../test/fakeApi';
import { fakeSpeech } from '../../../test/fakeSpeech';
import { renderAppCoTaiKhoan } from '../../../test/render';

vi.mock('../../lib/ghiAm', async (goc) => ({ ...(await goc<typeof import('../../lib/ghiAm')>()), coMicro: vi.fn(), batDauGhi: vi.fn(), sangWav16k: vi.fn() }));

const BAI_VIET = 'Sehr geehrte Damen und Herren, ich möchte Volleyball spielen.';
const nopBai = (goi: LanGoi[], de = 9) => goi.filter((g) => g.method === 'POST' && g.url === `/api/v1/de-luyen/${de}/nop-bai`).map((g) => g.body as { attempt: number; final: boolean; parts: PhanNop[] });
const duongDan = () => screen.getByTestId('duong-dan').textContent;
const phut = (n: number) => Date.now() + n * 60_000;
const bam = (ten: string | RegExp) => fireEvent.click(screen.getByRole('button', { name: ten }));
const hoi = (ten: string) => screen.getByRole('dialog', { name: ten });
const chon = (ten: RegExp, thu = 0) => fireEvent.click(screen.getAllByRole('radio', { name: ten })[thu]);

beforeEach(() => {
    quenHetChoTest();
    quenDeThiChoTest();
    vi.mocked(coMicro).mockReturnValue(false);
    vi.mocked(sangWav16k).mockResolvedValue(new Uint8Array([77, 97, 110]));
});

type Mo = { ai?: boolean; tuyen?: Record<string, Tuyen>; may?: ReturnType<typeof mayChuThi>; de?: Partial<DeChiTiet> };

/**
 * Vào phòng thi với một bài đang làm dở, như người học: mở trang bìa (tài khoản đã tải xong), bấm "Làm tiếp". de: sửa đề (cùng
 * thay đổi đã đưa cho mayChuThi).
 */
async function vaoPhong(doi: Partial<BaiThi>, { ai = false, tuyen = {}, may, de = {} }: Mo = {}) {
    const mayChu = may ?? mayChuThi({ doi: de });
    const goi = giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai: ai ? SAN_SANG : { state: 'hidden' } }) } }), ...mayChu.tuyen, ...tuyen });
    const thi = await taiDeThi({ ...DE_THI, ...de });
    datBai({ ...baiMoi(thi, 40), ...doi });
    renderAppCoTaiKhoan('/de-luyen/9');
    expect(await screen.findByText(ai ? 'Viết và Nói do AI chấm sau khi bạn nộp.' : 'Viết và Nói: bạn tự chấm theo bài mẫu.')).toBeTruthy();
    const lamTiep = await screen.findByRole('button', { name: /^Làm tiếp/ });
    await waitFor(() => expect(lamTiep).toHaveProperty('disabled', false));
    fireEvent.click(lamTiep);
    await waitFor(() => expect(duongDan()).toBe('/de-luyen/9/thi'));
    return { goi, may: mayChu };
}

describe('Trình thi: đi hết một đề', () => {
    it('từ trang bìa tới kết quả: bốn phần thi, nộp từng phần, không có AI thì tự chấm Viết và Nói', async () => {
        fakeSpeech();
        const may = mayChuThi();
        const goi = giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau() } }), ...may.tuyen });
        renderAppCoTaiKhoan('/de-luyen/9');
        const batDau = await screen.findByRole('button', { name: /^Bắt đầu thi/ });
        await waitFor(() => expect(batDau).toHaveProperty('disabled', false));
        fireEvent.click(batDau);

        // Phần Nghe: tấm đầu phần thi, đồng hồ chỉ chạy khi bấm bắt đầu
        expect(await screen.findByRole('heading', { level: 1, name: 'Hören' })).toBeTruthy();
        expect(duongDan()).toBe('/de-luyen/9/thi');
        expect(screen.queryByRole('timer')).toBeNull();
        expect(screen.getByText('nghe 2 lần')).toBeTruthy();
        expect(layBai(9)?.het).toEqual({});
        bam(/^Bắt đầu phần Nghe/);
        expect(await screen.findByRole('heading', { level: 2, name: 'Teil 1' })).toBeTruthy();
        expect(screen.getByRole('timer').textContent).toMatch(/^(20:00|19:5\d)$/);
        expect(screen.getByText('2 đoạn')).toBeTruthy();
        expect(screen.getByText('Was ist richtig? Kreuzen Sie an: a, b oder c. Sie hören jeden Text zweimal.')).toBeTruthy();
        chon(/Im zweiten Stock\.$/);
        expect(screen.getByRole('button', { name: 'Phiếu trả lời, đã làm 1/2' })).toBeTruthy();

        // Chưa nghe mà nộp: hỏi trước, rồi mới hỏi nộp; câu hỏi nộp ghi rõ câu còn thiếu
        bam('Nộp phần Nghe');
        expect(within(hoi('Chưa nghe xong phần này')).getByText('Nếu sang phần khác, bạn sẽ không nghe lại Teil 1 được.')).toBeTruthy();
        bam('Vẫn chuyển');
        expect(within(hoi('Nộp phần Nghe?')).getByText('Còn 1 câu chưa trả lời: 2. Nộp rồi thì bạn không quay lại phần này được nữa.')).toBeTruthy();
        bam('Nộp');

        // Phần Đọc
        expect(await screen.findByRole('heading', { level: 1, name: 'Lesen' })).toBeTruthy();
        expect(screen.getByText('Đã nộp phần Nghe')).toBeTruthy();
        expect(nopBai(goi)).toEqual([{ attempt: 40, final: false, parts: [{ part: 1, answers: [{ question_id: 111, choice: 'Im zweiten Stock.' }] }] }]);
        bam(/^Bắt đầu phần Đọc/);
        expect(await screen.findByText('ich wohne jetzt in Hamburg.')).toBeTruthy();
        expect(screen.getByRole('timer').textContent).toMatch(/^(25:00|24:5\d)$/);
        chon(/Richtig$/, 0);
        chon(/Falsch$/, 1);
        bam('Nộp phần Đọc');
        expect(within(hoi('Nộp phần Đọc?')).getByText('Bạn đã làm đủ. Nộp rồi thì bạn không quay lại phần này được nữa.')).toBeTruthy();
        bam('Nộp');

        // Phần Viết: biểu mẫu rồi viết tự do
        expect(await screen.findByRole('heading', { level: 1, name: 'Schreiben' })).toBeTruthy();
        expect(screen.getByText('khoảng 30 từ')).toBeTruthy();
        bam(/^Bắt đầu phần Viết/);
        fireEvent.change(await screen.findByLabelText('Familienname'), { target: { value: 'Rossi' } });
        expect(screen.getByRole('button', { name: /^Trước/ })).toHaveProperty('disabled', true);
        bam(/^Tiếp/);
        const giay = await screen.findByLabelText('Bài viết của bạn');
        expect(screen.getByText('0 từ · cần khoảng 30')).toBeTruthy();
        fireEvent.change(giay, { target: { value: BAI_VIET } });
        expect(screen.getByText('9 từ · cần khoảng 30')).toBeTruthy();
        bam('Nộp phần Viết');
        expect(within(hoi('Nộp phần Viết?')).getByText('Chưa làm xong: Teil 1. Nộp rồi thì bạn không quay lại phần này được nữa.')).toBeTruthy();
        bam('Nộp');

        // Phần Nói: máy không có micro thì vẫn nói và tự chấm
        expect(await screen.findByRole('heading', { level: 1, name: 'Sprechen' })).toBeTruthy();
        expect(screen.getByText('nói 30 giây')).toBeTruthy();
        bam(/^Bắt đầu phần Nói/);
        expect(await screen.findByText('Máy này không có micro.')).toBeTruthy();
        bam('Tôi đã nói xong');
        expect(screen.getByText('Bạn đã nói phần này. Bạn tự chấm sau khi nộp cả đề.')).toBeTruthy();
        bam('Nộp phần Nói');
        bam('Nộp');

        // Tự chấm hai phần, điểm xem trước theo ô đã chọn
        expect(await screen.findByRole('heading', { level: 2, name: 'Schreiben · Teil 2' })).toBeTruthy();
        expect(screen.getByText(BAI_VIET).getAttribute('lang')).toBe('de');
        expect(screen.getByText(/ich bin neu in der Stadt\.$/).className).toContain('bg-gp-meo-nen');
        expect(document.querySelector('[data-diem-xem]')?.textContent).toBe('0/10');
        bam('Warum schreiben Sie?');
        bam('Wann haben Sie Zeit?');
        fireEvent.click(screen.getByRole('radio', { name: 'Gần như đúng' }));
        expect(document.querySelector('[data-diem-xem]')?.textContent).toBe('10/10');
        bam(/^Tiếp/);
        expect(await screen.findByRole('heading', { level: 2, name: 'Sprechen · Teil 1' })).toBeTruthy();
        expect(screen.getByText('Không có bản ghi.')).toBeTruthy();
        bam('Name');
        expect(document.querySelector('[data-diem-xem]')?.textContent).toBe('2/6');
        bam(/^Xem kết quả/);

        expect(await screen.findByRole('heading', { level: 1, name: 'Kết quả' })).toBeTruthy();
        expect(duongDan()).toBe('/de-luyen/9/ket-qua/40');
        const lan = nopBai(goi);
        expect(lan).toHaveLength(4);
        expect(lan[1]).toEqual({ attempt: 40, final: false, parts: [{ part: 2, answers: [{ question_id: 131, choice: 'Richtig' }, { question_id: 132, choice: 'Falsch' }] }] });
        expect(lan[2]).toEqual({ attempt: 40, final: false, parts: [{ part: 3, fields: { name: 'Rossi' } }] });
        expect(lan[3]).toEqual({ attempt: 40, final: true, parts: [{ part: 4, self: { done: [true, true], language: 2 } }, { part: 5, self: { done: [true, false], language: 1 } }] });
        // Bài đang làm đã xoá khỏi máy; kết quả giữ lại để xem lại bài
        expect(layBai(9)).toBeNull();
        expect(JSON.parse(window.localStorage.getItem('lb.thi.kq.9') ?? '{}')).toMatchObject({ luot: { id: 40, status: 'done' }, tl: { 1: { 111: 'Im zweiten Stock.' }, 3: { name: 'Rossi' } } });
        // 3 + 4 + 2 + 10 + 2 = 21 trên 30 điểm thô, quy đổi 70
        expect(document.querySelector('[data-diem-lon]')?.textContent).toBe('70 /100');
    });

    it('vào thẳng đường của trình thi khi chưa bấm Bắt đầu hay Làm tiếp: về trang bìa', async () => {
        giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau() } }), ...mayChuThi().tuyen });
        renderAppCoTaiKhoan('/de-luyen/9/thi');
        await waitFor(() => expect(duongDan()).toBe('/de-luyen/9'));
        expect(await screen.findByRole('button', { name: /^Bắt đầu thi/ })).toBeTruthy();
    });
});

describe('Trình thi: trong một phần thi', () => {
    it('phiếu trả lời: ô đã chọn in ký hiệu, ô trống; bấm một ô thì đóng phiếu; nộp từ phiếu thì hỏi lại', async () => {
        await vaoPhong({ man: 'lam', mo: 1, pi: 1, nop: [0], het: { 1: phut(20) }, tl: { 2: { 131: 'Richtig' } } });
        bam('Phiếu trả lời, đã làm 1/2');
        const phieu = hoi('Phiếu trả lời');
        expect(within(phieu).getByText('Teil 1 · Zwei E-Mails')).toBeTruthy();
        expect(within(phieu).getByRole('button', { name: 'Câu 1, R: Richtig' }).textContent).toBe('1 R');
        const trong = within(phieu).getByRole('button', { name: 'Câu 2: chưa trả lời' });
        expect(trong.textContent).toBe('2 –');
        fireEvent.click(trong);
        expect(screen.queryByRole('dialog')).toBeNull();

        bam('Phiếu trả lời, đã làm 1/2');
        fireEvent.click(within(hoi('Phiếu trả lời')).getByRole('button', { name: 'Nộp phần Đọc' }));
        expect(within(hoi('Nộp phần Đọc?')).getByText(/^Còn 1 câu chưa trả lời: 2\./)).toBeTruthy();
        bam('Xem lại');
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(layBai(9)?.nop).toEqual([0]);
    });

    it('mũi tên đổi lựa chọn trong một câu; chỉ lựa chọn đang chọn (hoặc lựa chọn đầu) nhận Tab', async () => {
        await vaoPhong({ man: 'lam', mo: 1, pi: 1, nop: [0], het: { 1: phut(20) } });
        const nhom = await screen.findByRole('radiogroup', { name: 'Aufgabe 1' });
        const [r, f] = within(nhom).getAllByRole('radio');
        expect([r.tabIndex, f.tabIndex]).toEqual([0, -1]);
        fireEvent.keyDown(r, { key: 'ArrowDown' });
        expect(r.getAttribute('aria-checked')).toBe('true');
        fireEvent.keyDown(r, { key: 'ArrowRight' });
        expect(f.getAttribute('aria-checked')).toBe('true');
        expect(document.activeElement).toBe(f);
        expect([r.tabIndex, f.tabIndex]).toEqual([-1, 0]);
        fireEvent.keyDown(f, { key: 'ArrowRight' });
        expect(r.getAttribute('aria-checked')).toBe('true');
        expect(layBai(9)?.tl[2]).toEqual({ 131: 'Richtig' });
    });

    it('rời phòng thi: hỏi trước; rời thì về trang bìa có "Làm tiếp", bài vẫn còn ở máy', async () => {
        await vaoPhong({ man: 'lam', mo: 1, pi: 1, nop: [0], het: { 1: phut(20) }, tl: { 2: { 131: 'Richtig' } } });
        bam('Rời phòng thi');
        expect(within(hoi('Tạm rời phòng thi?')).getByText('Bài làm được giữ trên máy này. Đồng hồ vẫn chạy.')).toBeTruthy();
        bam('Ở lại');
        expect(duongDan()).toBe('/de-luyen/9/thi');
        bam('Rời phòng thi');
        bam('Rời đi');
        expect(await screen.findByText('Bạn đang làm dở phần Đọc.')).toBeTruthy();
        expect(duongDan()).toBe('/de-luyen/9');
        expect(layBai(9)?.tl[2]).toEqual({ 131: 'Richtig' });
        // Làm tiếp: vào lại đúng Teil đang làm, đồng hồ không đặt lại
        bam(/^Làm tiếp/);
        expect(await screen.findByRole('heading', { level: 2, name: 'Teil 1' })).toBeTruthy();
        expect(screen.getByRole('timer').textContent).toMatch(/^(20:00|19:5\d)$/);
        expect(screen.getAllByRole('radio', { name: /Richtig$/ })[0].getAttribute('aria-checked')).toBe('true');
    });

    it('còn 5 phút: đồng hồ đổi nền kèm dấu cảnh báo, báo một lần', async () => {
        await vaoPhong({ man: 'lam', mo: 1, pi: 1, nop: [0], het: { 1: phut(4.5) } });
        const bao = await screen.findByText('Còn 5 phút');
        expect(bao.getAttribute('role')).toBe('status');
        expect(screen.getByRole('timer').hasAttribute('data-gap')).toBe(true);
        expect(layBai(9)?.bao5).toEqual([1]);
    });

    it('hết giờ: phần thi tự nộp với những gì đã làm, báo, rồi sang phần thi sau', async () => {
        const { goi } = await vaoPhong({ man: 'lam', mo: 1, pi: 1, nop: [0], het: { 1: Date.now() - 1000 }, tl: { 2: { 132: 'Falsch' } } });
        expect(await screen.findByRole('heading', { level: 1, name: 'Schreiben' })).toBeTruthy();
        expect(screen.getByText('Hết giờ, phần này đã được tự động nộp.')).toBeTruthy();
        expect(nopBai(goi)).toEqual([{ attempt: 40, final: false, parts: [{ part: 2, answers: [{ question_id: 132, choice: 'Falsch' }] }] }]);
        expect(layBai(9)).toMatchObject({ nop: [0, 1], mo: 2, man: 'vao', choGui: [] });
    });

    it('đề một đồng hồ hết giờ: mọi phần thi còn lại nộp cùng lúc, rồi sang bước chấm', async () => {
        const { goi } = await vaoPhong(
            { man: 'lam', mo: 1, pi: 1, nop: [0], hetDe: Date.now() - 1000, tl: { 2: { 131: 'Richtig' }, 3: { name: 'Rossi' } }, kq: { 1: { recorded: true, score: 3, points: 6, review: [] } } },
            { de: { format: undefined } },
        );
        expect(await screen.findByRole('heading', { level: 1, name: 'Kết quả' })).toBeTruthy();
        const lan = nopBai(goi);
        expect(lan[0]).toEqual({ attempt: 40, final: false, parts: [{ part: 2, answers: [{ question_id: 131, choice: 'Richtig' }] }, { part: 3, fields: { name: 'Rossi' } }] });
        // Không có bài viết, bài nói nào: lượt nộp cuối ghi 0 điểm cho hai phần đó
        expect(lan[1]).toEqual({ attempt: 40, final: true, parts: [{ part: 4 }, { part: 5 }] });
    });
});

describe('Trình thi: nộp bài gặp trục trặc', () => {
    it('mất mạng lúc nộp một phần thi: giữ bài, báo, không sang phần sau; Thử lại thì nộp được', async () => {
        let hong = true;
        const may = mayChuThi();
        const nopThat = may.tuyen['POST /api/v1/de-luyen/9/nop-bai'];
        const { goi } = await vaoPhong(
            { man: 'lam', mo: 1, pi: 1, nop: [0], het: { 1: phut(20) }, tl: { 2: { 131: 'Richtig' } } },
            {
                may,
                tuyen: {
                    'POST /api/v1/de-luyen/9/nop-bai': (body, url) => {
                        if (hong) throw new TypeError('mất mạng');
                        return nopThat(body, url);
                    },
                },
            },
        );
        bam('Nộp phần Đọc');
        bam('Nộp');
        expect(await screen.findByRole('heading', { name: 'Chưa gửi được bài' })).toBeTruthy();
        expect(screen.getByRole('alert').textContent).toBe('Chưa gửi được, có thể do mất mạng. Bài của bạn vẫn còn trên máy này.');
        expect(layBai(9)).toMatchObject({ nop: [0, 1], choGui: [2], mo: 1 });
        hong = false;
        bam('Thử lại');
        expect(await screen.findByRole('heading', { level: 1, name: 'Schreiben' })).toBeTruthy();
        expect(nopBai(goi)).toHaveLength(2);
        expect(layBai(9)).toMatchObject({ choGui: [], kq: { 2: { score: 2 } } });
    });

    it('"Làm tiếp, gửi sau": sang phần thi sau, phần chưa gửi đi gộp vào lần nộp kế', async () => {
        let hong = true;
        const may = mayChuThi();
        const nopThat = may.tuyen['POST /api/v1/de-luyen/9/nop-bai'];
        const { goi } = await vaoPhong(
            { man: 'lam', mo: 1, pi: 1, nop: [0], het: { 1: phut(20) }, tl: { 2: { 131: 'Richtig' } } },
            {
                may,
                tuyen: {
                    'POST /api/v1/de-luyen/9/nop-bai': (body, url) => {
                        if (hong) throw new TypeError('mất mạng');
                        return nopThat(body, url);
                    },
                },
            },
        );
        bam('Nộp phần Đọc');
        bam('Nộp');
        fireEvent.click(await screen.findByRole('button', { name: 'Làm tiếp, gửi sau' }));
        expect(await screen.findByRole('heading', { level: 1, name: 'Schreiben' })).toBeTruthy();
        expect(layBai(9)?.choGui).toEqual([2]);
        hong = false;
        bam(/^Bắt đầu phần Viết/);
        bam(/^Tiếp/);
        bam('Nộp phần Viết');
        bam('Nộp');
        expect(await screen.findByRole('heading', { level: 1, name: 'Sprechen' })).toBeTruthy();
        expect(nopBai(goi).at(-1)?.parts.map((p) => p.part)).toEqual([2, 3]);
        expect(layBai(9)?.choGui).toEqual([]);
    });

    it('máy chủ từ chối hẳn (lượt không còn): báo lời của máy chủ, chỉ còn đường về trang đề', async () => {
        await vaoPhong(
            { man: 'lam', mo: 1, pi: 1, nop: [0], het: { 1: phut(20) } },
            { tuyen: { 'POST /api/v1/de-luyen/9/nop-bai': () => ({ status: 404, json: { code: 'khong_thay', message: 'Không tìm thấy.' } }) } },
        );
        bam('Nộp phần Đọc');
        bam('Nộp');
        expect((await screen.findByRole('alert')).textContent).toBe('Không tìm thấy.');
        expect(screen.queryByRole('button', { name: 'Thử lại' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Làm tiếp, gửi sau' })).toBeNull();
        bam('Về trang đề');
        await waitFor(() => expect(duongDan()).toBe('/de-luyen/9'));
    });

    it('máy chủ đã chốt lượt (quá hạn) khi nộp một phần thi: hiện luôn kết quả của lượt đó', async () => {
        const may = mayChuThi();
        const nopThat = may.tuyen['POST /api/v1/de-luyen/9/nop-bai'];
        await vaoPhong(
            { man: 'lam', mo: 1, pi: 1, nop: [0], het: { 1: phut(20) }, tl: { 2: { 131: 'Richtig' } } },
            {
                may,
                tuyen: {
                    'POST /api/v1/de-luyen/9/nop-bai': (body, url) => {
                        may.trangThai.xong = true;
                        return nopThat(body, url);
                    },
                },
            },
        );
        bam('Nộp phần Đọc');
        bam('Nộp');
        expect(await screen.findByRole('heading', { level: 1, name: 'Kết quả' })).toBeTruthy();
        expect(layBai(9)).toBeNull();
    });

    it('mở lại bài mà phần thi đang đứng đã nộp (tải lại đúng lúc đang nộp): đi tiếp sang phần sau', async () => {
        await vaoPhong({ man: 'lam', mo: 1, pi: 1, nop: [0, 1], choGui: [2], het: { 1: phut(20) } });
        expect(await screen.findByRole('heading', { level: 1, name: 'Schreiben' })).toBeTruthy();
        expect(layBai(9)).toMatchObject({ mo: 2, man: 'vao', choGui: [2] });
    });
});

describe('Trình thi: AI chấm Viết và Nói', () => {
    const baiNop = { id: 150, attempt: 1, created_at: 1, words: 9, score: 8, max: 10, text: BAI_VIET, criteria: [], errors: [], corrected: '', summary: '', tips: [] };
    const vietOk: Tuyen = () => ({ status: 201, json: { data: baiNop, meta: META, quota: { limit: 10, used: 1, reset_at: 0 }, exam: { recorded: true } } });
    // Kết quả máy chủ đã trả cho các phần thi nộp trước đó (bài thật luôn có: phần đã nộp thì hoặc có kết quả, hoặc còn chờ gửi)
    const KQ_NGHE_DOC = { 1: { recorded: true, score: 3, points: 6, review: [] }, 2: { recorded: true, score: 4, points: 4, review: [] } };
    const cuoiNoi = { man: 'lam' as const, mo: 3, pi: 4, nop: [0, 1, 2], het: { 3: phut(10) }, kq: { ...KQ_NGHE_DOC, 3: { recorded: true, score: 2, points: 4, review: [] } } };

    it('nộp phần Viết thì bài viết tự do được gửi AI chấm kèm tham số của đề; AI chấm xong thì không phải tự chấm', async () => {
        const may = mayChuThi();
        const { goi } = await vaoPhong(
            { man: 'lam', mo: 2, pi: 3, nop: [0, 1], het: { 2: phut(10) }, tl: { 4: { text: BAI_VIET } }, kq: KQ_NGHE_DOC },
            {
                ai: true,
                may,
                tuyen: {
                    'POST /api/v1/viet/15/nop': (body, url) => {
                        may.kq[4] = { score: 8, detail: { submission_id: 150, score: 8, max: 10 } };
                        return vietOk(body, url);
                    },
                },
            },
        );
        bam('Nộp phần Viết');
        bam('Nộp');
        expect(await screen.findByRole('heading', { level: 1, name: 'Sprechen' })).toBeTruthy();
        await waitFor(() => expect(layBai(9)?.ai).toEqual({ 4: 'xong' }));
        expect(goi.find((g) => g.url === '/api/v1/viet/15/nop')?.body).toEqual({ text: BAI_VIET, exam_attempt: 40, exam_part: 4 });

        // Phần Nói không ghi âm: nộp là ra kết quả, không có bước tự chấm
        bam(/^Bắt đầu phần Nói/);
        bam('Nộp phần Nói');
        bam('Nộp');
        expect(await screen.findByRole('heading', { level: 1, name: 'Kết quả' })).toBeTruthy();
        expect(nopBai(goi).at(-1)).toEqual({ attempt: 40, final: true, parts: [{ part: 5 }] });
        // Chỉ bài viết được AI chấm (phần Nói không ghi âm): dòng ghi chú nói đúng như vậy
        expect(screen.getByText(/^Bài viết do AI chấm, để tham khảo\./)).toBeTruthy();
    });

    it('AI không chấm được bài viết: phần đó sang tự chấm, có bài mẫu', async () => {
        const { goi } = await vaoPhong(
            { ...cuoiNoi, tl: { 4: { text: BAI_VIET } }, ai: { 4: 'loi' } },
            { ai: true },
        );
        bam('Nộp phần Nói');
        bam('Nộp');
        expect(await screen.findByRole('heading', { level: 2, name: 'Schreiben · Teil 2' })).toBeTruthy();
        expect(screen.getByText('Bài mẫu')).toBeTruthy();
        bam(/^Xem kết quả/);
        expect(await screen.findByRole('heading', { level: 1, name: 'Kết quả' })).toBeTruthy();
        expect(nopBai(goi).at(-1)).toEqual({ attempt: 40, final: true, parts: [{ part: 4, self: { done: [false, false], language: 1 } }, { part: 5 }] });
    });

    /** Tới màn chờ AI: nộp phần Viết khi lượt gửi AI chấm còn treo, rồi nộp phần Nói (không ghi âm). Trả hàm thả lượt đang treo. */
    async function toiManCho(may: ReturnType<typeof mayChuThi>) {
        const { goi } = await vaoPhong({ man: 'lam', mo: 2, pi: 3, nop: [0, 1], het: { 2: phut(10) }, tl: { 4: { text: BAI_VIET } }, kq: KQ_NGHE_DOC }, { ai: true, may });
        let tha: (r: Response) => void = () => undefined;
        const fetchGoc = globalThis.fetch;
        vi.stubGlobal('fetch', (url: string, init?: RequestInit) => (url === '/api/v1/viet/15/nop' ? new Promise<Response>((r) => (tha = r)) : fetchGoc(url, init)));
        bam('Nộp phần Viết');
        bam('Nộp');
        expect(await screen.findByRole('heading', { level: 1, name: 'Sprechen' })).toBeTruthy();
        expect(layBai(9)?.ai).toEqual({ 4: 'cho' });
        bam(/^Bắt đầu phần Nói/);
        bam('Nộp phần Nói');
        return { goi, tha: (status: number, json: unknown) => tha(new Response(JSON.stringify(json), { status, headers: { 'Content-Type': 'application/json' } })) };
    }

    it('còn phần đang chờ AI: màn "AI đang chấm", chưa nộp lần cuối; AI chấm xong thì tự sang kết quả', async () => {
        const may = mayChuThi();
        const { goi, tha } = await toiManCho(may);
        bam('Nộp');
        expect(await screen.findByRole('heading', { level: 1, name: 'AI đang chấm bài viết' })).toBeTruthy();
        expect(screen.getByText('Nghe và Đọc đã chấm xong.')).toBeTruthy();
        expect(screen.getByText('Mất khoảng nửa phút. Bạn cứ để trang này mở nhé.').getAttribute('role')).toBe('status');
        expect([...document.querySelectorAll<HTMLElement>('[data-tam-giay] li')].map((li) => [li.textContent, li.dataset.o])).toEqual([['Schreiben · Teil 2', 'cho']]);
        expect(nopBai(goi).some((l) => l.final)).toBe(false);
        expect(screen.queryByRole('timer')).toBeNull();

        may.kq[4] = { score: 8, detail: { submission_id: 150, score: 8, max: 10 } };
        await act(async () => tha(201, { data: baiNop, meta: META, quota: { limit: 10, used: 1, reset_at: 0 }, exam: { recorded: true } }));
        expect(await screen.findByRole('heading', { level: 1, name: 'Kết quả' })).toBeTruthy();
        expect(nopBai(goi).at(-1)).toEqual({ attempt: 40, final: true, parts: [{ part: 5 }] });
    });

    it('AI trả lỗi trong lúc chờ: phần đó sang tự chấm ngay', async () => {
        const { tha } = await toiManCho(mayChuThi());
        bam('Nộp');
        await screen.findByRole('heading', { level: 1, name: 'AI đang chấm bài viết' });
        await act(async () => tha(429, { code: 'viet_het_luot', message: 'Hết lượt.' }));
        expect(await screen.findByRole('heading', { level: 2, name: 'Schreiben · Teil 2' })).toBeTruthy();
        expect(layBai(9)?.ai).toEqual({ 4: 'loi' });
    });

    it('chờ AI quá một phút: phần còn chờ sang tự chấm; AI trả về muộn vẫn không làm hỏng bài', async () => {
        const { tha } = await toiManCho(mayChuThi());
        vi.useFakeTimers({ shouldAdvanceTime: true });
        bam('Nộp');
        await screen.findByRole('heading', { level: 1, name: 'AI đang chấm bài viết' });
        act(() => void vi.advanceTimersByTime(59_000));
        expect(screen.queryByRole('heading', { level: 2, name: 'Schreiben · Teil 2' })).toBeNull();
        act(() => void vi.advanceTimersByTime(1_500));
        expect(await screen.findByRole('heading', { level: 2, name: 'Schreiben · Teil 2' })).toBeTruthy();
        expect(layBai(9)?.ai).toEqual({ 4: 'loi' });
        vi.useRealTimers();
        await act(async () => tha(201, { data: baiNop, meta: META, quota: { limit: 10, used: 1, reset_at: 0 }, exam: { recorded: true } }));
        // AI chấm xong muộn: không còn gì phải tự chấm, nộp lần cuối
        expect(await screen.findByRole('heading', { level: 1, name: 'Kết quả' })).toBeTruthy();
    });

    it('mở lại ở màn chờ AI sau khi tải lại trang: hỏi máy chủ phần nào đã có điểm; phần chưa có thì sang tự chấm', async () => {
        const may = mayChuThi();
        may.kq[4] = { score: 8, detail: { submission_id: 150, score: 8, max: 10 } };
        await vaoPhong({ ...cuoiNoi, man: 'ai', nop: [0, 1, 2, 3], tl: { 4: { text: BAI_VIET } }, ghi: { 5: 12 }, ai: { 4: 'cho', 5: 'cho' } }, { ai: true, may });
        expect(await screen.findByRole('heading', { level: 2, name: 'Sprechen · Teil 1' })).toBeTruthy();
        expect(layBai(9)?.ai).toEqual({ 4: 'xong', 5: 'loi' });
        expect(screen.getByText('Bản ghi không còn vì trang đã được tải lại. Bạn chấm theo những gì mình nhớ nhé.')).toBeTruthy();
    });

    it('ghi âm phần Nói: ghi xong thì gửi chấm ngay kèm tham số của đề, nút Tiếp thành việc chính; điểm không hiện ở đây', async () => {
        vi.mocked(coMicro).mockReturnValue(true);
        let tuy: Parameters<typeof batDauGhi>[0] | null = null;
        vi.mocked(batDauGhi).mockImplementation(async (t) => {
            tuy = t;
            return { dung: async () => new Blob(['ghi']), huy: () => undefined };
        });
        vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => undefined }));
        const { goi } = await vaoPhong(
            { ...cuoiNoi },
            {
                ai: true,
                tuyen: {
                    'POST /api/v1/noi/16/nghe-tam': () => ({ json: { data: { seq: 0, text: 'Ich heiße Linh.' } } }),
                    'POST /api/v1/noi/16/nop': () => ({ status: 201, json: { data: { id: 160, scores: { overall: 76 } }, meta: META, quota: { limit: 10, used: 1, reset_at: 0 }, exam: { recorded: true } } }),
                },
            },
        );
        const nutNop = screen.getByRole('button', { name: 'Nộp phần Nói' });
        expect(nutNop.hasAttribute('data-chinh')).toBe(false);
        expect(screen.getByText('Chỉ ghi một lần. Bạn nói đến đâu, phần chữ hiện đến đó.')).toBeTruthy();
        bam('Ghi âm');
        const dung = await screen.findByRole('button', { name: 'Dừng' });
        // Đang ghi thì không chuyển phần, không mở phiếu được
        expect(nutNop).toHaveProperty('disabled', true);
        act(() => {
            tuy?.onGiay?.(9);
            tuy?.onDoan?.(new Uint8Array([1, 2, 3]), 0);
        });
        expect(await screen.findByText('Ich heiße Linh.')).toBeTruthy();
        fireEvent.click(dung);
        expect(await screen.findByText('Đã ghi 0:09')).toBeTruthy();
        expect(screen.getByText('AI chấm sau khi bạn nộp phần Nói.')).toBeTruthy();
        await waitFor(() => expect(layBai(9)?.ai).toEqual({ 5: 'xong' }));
        expect(goi.find((g) => g.url === '/api/v1/noi/16/nop')?.body).toEqual({ audio: 'TWFu', exam_attempt: 40, exam_part: 5 });
        expect(screen.getByRole('button', { name: 'Nộp phần Nói' }).hasAttribute('data-chinh')).toBe(true);
        expect(screen.queryByText(/76/)).toBeNull();
        expect(layBai(9)).toMatchObject({ ghi: { 5: 9 }, chu: { 5: 'Ich heiße Linh.' } });
    });

    it('micro không thu được tiếng nào (máy đo chạy, toàn mức 0): không gửi chấm, cho ghi lại, nút Tiếp chưa phải việc chính', async () => {
        vi.mocked(coMicro).mockReturnValue(true);
        let tuy: Parameters<typeof batDauGhi>[0] | null = null;
        vi.mocked(batDauGhi).mockImplementation(async (t) => {
            tuy = t;
            return { dung: async () => new Blob(['ghi']), huy: () => undefined };
        });
        vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => undefined }));
        const { goi } = await vaoPhong({ ...cuoiNoi }, { ai: true });
        bam('Ghi âm');
        const dung = await screen.findByRole('button', { name: 'Dừng' });
        act(() => {
            tuy?.onGiay?.(6);
            for (let k = 0; k < 8; k++) tuy?.onMuc?.(0);
        });
        fireEvent.click(dung);
        expect(await screen.findByText('Chưa nghe được chữ nào. Kiểm tra micro rồi ghi lại.')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Ghi lại' })).toBeTruthy();
        expect(layBai(9)).toMatchObject({ im: [5], ai: {} });
        expect(goi.some((g) => g.url === '/api/v1/noi/16/nop')).toBe(false);
        expect(screen.getByRole('button', { name: 'Nộp phần Nói' }).hasAttribute('data-chinh')).toBe(false);
    });

    it('máy đo mức âm không chạy và chưa có chữ nào: vẫn gửi bản ghi cho máy chủ chấm; máy chủ không nghe được chữ thì mới cho ghi lại', async () => {
        vi.mocked(coMicro).mockReturnValue(true);
        let tuy: Parameters<typeof batDauGhi>[0] | null = null;
        vi.mocked(batDauGhi).mockImplementation(async (t) => {
            tuy = t;
            return { dung: async () => new Blob(['ghi']), huy: () => undefined };
        });
        vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => undefined }));
        const { goi } = await vaoPhong(
            { ...cuoiNoi },
            { ai: true, tuyen: { 'POST /api/v1/noi/16/nop': () => ({ status: 422, json: { code: 'noi_khong_nghe', message: 'Không nghe được chữ nào.' } }) } },
        );
        bam('Ghi âm');
        const dung = await screen.findByRole('button', { name: 'Dừng' });
        act(() => tuy?.onGiay?.(6));
        fireEvent.click(dung);
        await waitFor(() => expect(goi.some((g) => g.url === '/api/v1/noi/16/nop')).toBe(true));
        // Máy chủ trả "không nghe được": Teil này được ghi lại, không còn chờ AI
        await waitFor(() => expect(layBai(9)).toMatchObject({ im: [5], ai: {} }));
        expect(await screen.findByRole('button', { name: 'Ghi lại' })).toBeTruthy();
    });
});

describe('Trình thi: đề luyện Viết theo chứng chỉ có viết lại câu (đề 12)', () => {
    const CAU_1 = 'Obwohl es regnete, fand das Spiel trotzdem statt.';
    const CAU_2 = 'Der Bericht muss am Freitag fertig sein.';
    const CAU_3 = 'Sie bleibt zu Hause, weil sie keine Zeit hat.';
    const BAI_TU_DO = 'Viele Menschen lesen abends noch E-Mails, weil sie nichts verpassen wollen.';
    const baiNop = { id: 150, attempt: 1, created_at: 1, words: 11, score: 60, max: 80, text: BAI_TU_DO, criteria: [], errors: [], corrected: '', summary: '', tips: [] };

    /** Từ trang bìa của đề 12 vào Teil viết lại câu. */
    async function vaoDe12(ai: boolean, tuyen: Record<string, Tuyen> = {}) {
        const may = mayChuThi({ de: DE_VIET_C2 });
        const goi = giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai: ai ? SAN_SANG : { state: 'hidden' } }) } }), ...may.tuyen, ...tuyen });
        renderAppCoTaiKhoan('/de-luyen/12');
        // Đề chỉ có phần Viết: dòng luật không nhắc tới Nói
        expect(await screen.findByText(ai ? 'Bài viết do AI chấm sau khi bạn nộp.' : 'Bài viết: bạn tự chấm theo bài mẫu.')).toBeTruthy();
        const batDau = await screen.findByRole('button', { name: /^Bắt đầu thi/ });
        await waitFor(() => expect(batDau).toHaveProperty('disabled', false));
        fireEvent.click(batDau);
        expect(await screen.findByRole('heading', { level: 1, name: 'Schreiben' })).toBeTruthy();
        return { goi, may };
    }

    it('từ trang bìa tới kết quả: mỗi câu một ô viết, không báo thiếu từ khi đang làm; bài tự do gửi AI, câu viết lại tự kiểm theo câu mẫu rồi mới nộp', async () => {
        const { goi, may } = await vaoDe12(true, {
            'POST /api/v1/viet/32/nop': () => ({ status: 201, json: { data: baiNop, meta: META, quota: { limit: 10, used: 1, reset_at: 0 }, exam: { recorded: true } } }),
            'GET /api/v1/viet/32/bai/150': () => ({ json: { data: baiNop } }),
        });
        // Tấm đầu: một phần thi, đồng hồ của cả đề; mỗi Teil một lời nhắc
        expect(screen.getByText('Viết · 80 phút')).toBeTruthy();
        expect(screen.getByText('viết lại 3 câu')).toBeTruthy();
        expect(screen.getByText('khoảng 350 từ')).toBeTruthy();
        bam(/^Bắt đầu phần Viết/);

        // Teil viết lại câu: câu lệnh một lần, các dòng đánh số của đề gốc không lặp lại; từ bắt buộc đứng dưới từng câu
        expect(await screen.findByRole('heading', { level: 2, name: 'Sätze umformen' })).toBeTruthy();
        expect(screen.getByRole('timer').textContent).toMatch(/^(80:00|79:5\d)$/);
        expect(screen.getByText(/^Formulieren Sie die Sätze so um/).textContent).not.toContain('(Obwohl)');
        expect(document.querySelectorAll('[data-cau-viet-lai]')).toHaveLength(3);
        expect(screen.getByText(CAU_VIET_LAI[0].sentence).getAttribute('lang')).toBe('de');
        expect(within(document.querySelector('[data-cau-viet-lai="2"]') as HTMLElement).getByText('spätestens').tagName).toBe('B');
        expect(screen.queryByText(CAU_VIET_LAI[0].sample)).toBeNull();
        fireEvent.change(screen.getByLabelText('Câu viết lại 1'), { target: { value: CAU_1 } });
        fireEvent.change(screen.getByLabelText('Câu viết lại 2'), { target: { value: CAU_2 } });
        expect(screen.queryByText(/thiếu từ bắt buộc/)).toBeNull();
        expect(layBai(12)?.tl[21]).toEqual({ 1: CAU_1, 2: CAU_2 });

        // Phiếu trả lời: số câu đã viết; chưa đủ ba câu thì Teil chưa tính là xong
        bam('Phiếu trả lời, đã làm 0/2');
        expect(within(hoi('Phiếu trả lời')).getByText('2/3 câu')).toBeTruthy();
        fireEvent.click(within(hoi('Phiếu trả lời')).getByRole('button', { name: /Kommentar zur Arbeitswelt/ }));
        fireEvent.change(await screen.findByLabelText('Bài viết của bạn'), { target: { value: BAI_TU_DO } });
        bam('Nộp phần Viết');
        expect(within(hoi('Nộp phần Viết?')).getByText('Chưa làm xong: 1. Nộp rồi thì bạn không quay lại phần này được nữa.')).toBeTruthy();
        may.kq[22] = { score: 60, detail: { submission_id: 150, score: 60, max: 80 } };
        bam('Nộp');

        // AI chấm bài tự do; đề viết lại câu luôn tự kiểm theo câu mẫu
        expect(await screen.findByRole('heading', { level: 2, name: 'Schreiben · Sätze umformen' })).toBeTruthy();
        expect(goi.find((g) => g.url === '/api/v1/viet/32/nop')?.body).toEqual({ text: BAI_TU_DO, exam_attempt: 40, exam_part: 22 });
        expect(nopBai(goi, 12)).toEqual([]);
        expect(screen.getByText('So từng câu với câu mẫu rồi đánh dấu những điểm câu của bạn đã đạt.')).toBeTruthy();
        const [c1, c2, c3] = [...document.querySelectorAll<HTMLElement>('[data-tam-giay] [data-cau-viet-lai]')];
        // Mỗi câu: câu gốc, câu của mình đặt ngay trên câu mẫu. Câu 1 có từ bắt buộc: hai ô tự kiểm. Câu 2 thiếu từ: báo rõ từ
        // nào, không có ô. Câu 3 bỏ trống.
        expect(within(c1).getByText(CAU_VIET_LAI[0].sentence)).toBeTruthy();
        expect(within(c1).getByText(CAU_1).getAttribute('lang')).toBe('de');
        expect(c1.querySelector('[data-cua-ban]')?.textContent).toBe(`Câu của bạn${CAU_1}`);
        // Lời báo thiếu từ nằm ngay trong ngăn câu của mình
        expect(c2.querySelector('[data-cua-ban] [data-thieu-tu]')?.textContent).toBe('Câu này 0 điểm vì thiếu từ bắt buộc: spätestens');
        expect(c1.querySelector('[data-cau-mau]')?.textContent).toBe(`Câu mẫu${CAU_VIET_LAI[0].sample}`);
        expect(c1.querySelector('[data-cua-ban]')?.hasAttribute('data-o')).toBe(false);
        expect(c2.querySelector<HTMLElement>('[data-cua-ban]')?.dataset.o).toBe('sai');
        expect(within(c1).getAllByRole('button').map((b) => [b.textContent, b.getAttribute('aria-pressed')])).toEqual([['Preserve the original meaning.', 'false'], ['Keep the keyword unchanged.', 'false']]);
        expect(within(c2).getByText(/^Câu này 0 điểm vì thiếu từ bắt buộc:/).textContent).toBe('Câu này 0 điểm vì thiếu từ bắt buộc: spätestens');
        expect(within(c2).queryByRole('button')).toBeNull();
        expect(within(c2).getByText(CAU_VIET_LAI[1].sample)).toBeTruthy();
        expect(within(c3).getByText('(bỏ trống)')).toBeTruthy();
        expect(within(c3).queryByRole('button')).toBeNull();
        expect(document.querySelector('[data-diem-xem]')?.textContent).toBe('0/20');
        fireEvent.click(within(c1).getByRole('button', { name: 'Preserve the original meaning.' }));
        expect(document.querySelector('[data-diem-xem]')?.textContent).toBe('3/20');
        fireEvent.click(within(c1).getByRole('button', { name: 'Keep the keyword unchanged.' }));
        expect(within(c1).getAllByRole('button').map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', 'true']);
        expect(document.querySelector('[data-diem-xem]')?.textContent).toBe('7/20');
        expect(layBai(12)?.vl).toEqual({ 21: { 1: ['meaning', 'form'] } });
        bam(/^Xem kết quả/);

        expect(await screen.findByRole('heading', { level: 1, name: 'Kết quả' })).toBeTruthy();
        expect(duongDan()).toBe('/de-luyen/12/ket-qua/40');
        // Lượt nộp cuối: chỉ đề viết lại câu (bài tự do AI đã ghi điểm); câu bỏ trống không gửi
        expect(nopBai(goi, 12)).toEqual([{ attempt: 40, final: true, parts: [{ part: 21, items: [{ id: '1', answer: CAU_1, checks: ['meaning', 'form'] }, { id: '2', answer: CAU_2, checks: [] }] }] }]);
        // 7 + 60 trên 100
        expect(document.querySelector('[data-diem-lon]')?.textContent).toBe('67 /100');

        // Xem lại: câu gốc, câu của mình, câu mẫu; phần này mang nhãn tự chấm
        bam('Xem lại bài làm');
        const teil = await waitFor(() => {
            const x = document.querySelector<HTMLElement>('[data-xem-teil="21"]');
            if (!x) throw new Error('chưa có');
            return x;
        });
        expect(teil.querySelector('header em')?.textContent).toBe('tự chấm7/20');
        const [x1, x2, x3] = [...teil.querySelectorAll<HTMLElement>('[data-cau-viet-lai]')];
        expect(within(x1).getByText(CAU_1)).toBeTruthy();
        expect(within(x1).getByText('2/2 điểm tự kiểm tra')).toBeTruthy();
        expect(x2.querySelector<HTMLElement>('[data-cua-ban]')?.dataset.o).toBe('sai');
        expect(x1.querySelector('[data-cua-ban]')?.hasAttribute('data-o')).toBe(false);
        expect(within(x2).getByText(/^Câu này 0 điểm vì thiếu từ bắt buộc:/).textContent).toContain('spätestens');
        expect(within(x3).getByText('(bỏ trống)')).toBeTruthy();
        expect([x1, x2, x3].map((x, k) => within(x).getByText(CAU_VIET_LAI[k].sample).getAttribute('lang'))).toEqual(['de', 'de', 'de']);
        expect(await screen.findByText(BAI_MAU_C2)).toBeTruthy();
    });

    it('không viết câu nào: không có bước tự kiểm, phần đó vẫn gửi ở lượt nộp cuối để nhận 0 điểm', async () => {
        const { goi } = await vaoDe12(false);
        bam(/^Bắt đầu phần Viết/);
        expect(await screen.findByRole('heading', { level: 2, name: 'Sätze umformen' })).toBeTruthy();
        bam(/^Tiếp/);
        bam('Nộp phần Viết');
        expect(within(hoi('Nộp phần Viết?')).getByText('Chưa làm xong: 1, 2. Nộp rồi thì bạn không quay lại phần này được nữa.')).toBeTruthy();
        bam('Nộp');
        expect(await screen.findByRole('heading', { level: 1, name: 'Kết quả' })).toBeTruthy();
        expect(nopBai(goi, 12)).toEqual([{ attempt: 40, final: true, parts: [{ part: 21 }, { part: 22 }] }]);
        expect(document.querySelector('[data-diem-lon]')?.textContent).toBe('0 /100');
    });

    it('không có AI: tự kiểm câu viết lại rồi tự chấm bài tự do, hai bước liền nhau; rời đi giữa chừng rồi quay lại vẫn còn ô đã đánh dấu', async () => {
        const { goi } = await vaoDe12(false);
        bam(/^Bắt đầu phần Viết/);
        fireEvent.change(await screen.findByLabelText('Câu viết lại 3'), { target: { value: CAU_3 } });
        bam(/^Tiếp/);
        fireEvent.change(await screen.findByLabelText('Bài viết của bạn'), { target: { value: BAI_TU_DO } });
        bam('Nộp phần Viết');
        bam('Nộp');
        expect(await screen.findByRole('heading', { level: 2, name: 'Schreiben · Sätze umformen' })).toBeTruthy();
        // Dải trên cho biết đang ở bước chấm thứ mấy
        expect(document.querySelector('[data-dai-thi] p')?.textContent).toBe('Tự chấm · 1/2');
        fireEvent.click(screen.getByRole('button', { name: 'Preserve the original meaning.' }));

        // Rời phòng thi ở bước chấm rồi quay lại: ô đã đánh dấu còn nguyên
        bam('Rời phòng thi');
        expect(within(hoi('Để sau?')).getByText('Bài đã nộp. Bạn có thể quay lại chấm tiếp bất cứ lúc nào.')).toBeTruthy();
        bam('Rời đi');
        expect(await screen.findByText('Bạn đã nộp hết các phần, chỉ còn bước chấm.')).toBeTruthy();
        bam(/^Làm tiếp/);
        expect((await screen.findByRole('button', { name: 'Preserve the original meaning.' })).getAttribute('aria-pressed')).toBe('true');
        expect(document.querySelector('[data-diem-xem]')?.textContent).toBe('3/20');
        bam(/^Tiếp/);
        expect(await screen.findByRole('heading', { level: 2, name: 'Schreiben · Kommentar zur Arbeitswelt' })).toBeTruthy();
        bam('These');
        bam(/^Xem kết quả/);
        expect(await screen.findByRole('heading', { level: 1, name: 'Kết quả' })).toBeTruthy();
        expect(nopBai(goi, 12)).toEqual([
            { attempt: 40, final: true, parts: [{ part: 21, items: [{ id: '3', answer: CAU_3, checks: ['meaning'] }] }, { part: 22, self: { done: [true, false, false], language: 1 } }] },
        ]);
    });
});
