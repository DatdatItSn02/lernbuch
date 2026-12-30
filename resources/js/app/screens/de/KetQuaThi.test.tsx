// Đề thi thử đợt 26: kết quả một lượt làm đề ở chế độ thi, và phần xem lại bài làm. Thay các ca kết quả của màn đề luyện cũ
// (G5 tuần 8, Đức–Anh đợt 8: điểm quy đổi, đề không có ngưỡng; đợt 21: nhãn tự chấm, ngưỡng theo nhóm kỹ năng).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import type { DeChiTiet, KetQuaPhanNop, LuotDe } from '../../lib/deLuyen';
import { quenDeThiChoTest } from '../../lib/thi/taiDe';
import { baiMoi, luuKetQua, quenHetChoTest, type BaiThi } from '../../lib/thi/trangThai';
import { quenDaTai } from '../../lib/useApi';
import { BAI_MAU_NOI, BAI_MAU_VIET, CAU_VIET_LAI, DE_THI, DE_VIET_C2, deThiMau, luotThi, mayChuThi } from '../../../test/deThiGia';
import { giaApi, toiMau, type Tuyen } from '../../../test/fakeApi';
import { renderAppCoTaiKhoan } from '../../../test/render';
import type { Toi } from '../../state/taiKhoan';

const duongDan = () => screen.getByTestId('duong-dan').textContent;
const BAI_VIET = 'Sehr geehrte Damen und Herren, ich möchte Volleyball spielen.';

// Lượt đã xong của đề 9: Nghe 3/6, Đọc 4/4, biểu mẫu 2/4, viết tự do tự chấm 7/10, nói tự chấm 2/6: 18/30 thô, quy đổi 60
const DIEM = {
    1: { score: 3, detail: { correct: 1, total: 2 } },
    2: { score: 4, detail: { correct: 2, total: 2 } },
    3: { score: 2, detail: { score: 1, max: 2 } },
    4: { score: 7, detail: { self: 1, done: 2, total: 2, language: 1 } },
    5: { score: 2, detail: { self: 1, done: 1, total: 2, language: 1 } },
};
const XONG = () => luotThi({ status: 'done' }, DIEM);

/** Kết quả từng phần như máy chủ trả lúc nộp (để xem lại): máy đã làm đề giữ lại cùng bài làm. */
const KQ: Record<string, KetQuaPhanNop> = {
    1: { recorded: true, score: 3, points: 6, review: [{ question_id: 111, correct: true, answer: 'Im zweiten Stock.', evidence: 'Im zweiten Stock.' }, { question_id: 112, correct: false, answer: 'Äpfel.', evidence: 'Ein Kilo Äpfel, bitte.', answered: false }] },
    2: { recorded: true, score: 4, points: 4, review: [{ question_id: 131, correct: true, answer: 'Richtig', evidence: null }, { question_id: 132, correct: false, answer: 'Falsch', evidence: 'Die Wohnung ist klein.' }] },
    3: { recorded: true, score: 2, points: 4, review: [{ id: 'name', label: 'Familienname', value: 'Rossi', correct: true, key: 'Rossi' }, { id: 'ort', label: 'Wohnort', value: '', correct: false, key: 'Freiburg' }] },
    4: { recorded: true, score: 7, points: 10, review: null },
    5: { recorded: true, score: 2, points: 6, review: null },
};
const BAI_LAM: Partial<BaiThi> = { kq: KQ, tl: { 1: { 111: 'Im zweiten Stock.' }, 2: { 131: 'Richtig', 132: 'Richtig' }, 3: { name: 'Rossi' }, 4: { text: BAI_VIET } } };

beforeEach(() => {
    quenHetChoTest();
    quenDeThiChoTest();
    quenDaTai();
});

type Mo = { toi?: Partial<Toi>; de?: DeChiTiet; doi?: Partial<DeChiTiet>; luot?: LuotDe; tuyen?: Record<string, Tuyen>; giu?: Partial<BaiThi> | null };

/** Mở trang kết quả của lượt 40. giu: bài làm máy này còn giữ (null: xem ở máy khác). */
function moKetQua({ toi = {}, de = DE_THI, doi = {}, luot = XONG(), tuyen = {}, giu = BAI_LAM }: Mo = {}) {
    const may = mayChuThi({ de, doi });
    if (giu) luuKetQua(de.id, { ...baiMoi(deThiMau(de), luot.id), ...giu }, luot);
    const goi = giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau(toi) } }), ...may.tuyen, 'GET /api/v1/de-luyen/luot/40': () => ({ json: { data: luot } }), ...tuyen });
    return { goi, ...renderAppCoTaiKhoan(`/de-luyen/${de.id}/ket-qua/40`) };
}

const xemLai = async () => {
    fireEvent.click(await screen.findByRole('button', { name: 'Xem lại bài làm' }));
    return waitFor(() => {
        const ds = [...document.querySelectorAll<HTMLElement>('[data-xem-teil]')];
        if (ds.length === 0) throw new Error('chưa có phần xem lại');
        return (id: number) => ds.find((x) => x.dataset.xemTeil === String(id)) as HTMLElement;
    });
};

describe('Kết quả một lượt thi', () => {
    it('dấu đạt in tiếng Đức, điểm quy đổi lớn, thước có vạch ngưỡng, mỗi phần thi một dòng theo thứ tự của đề; hai nút phụ và dòng ghi chú', async () => {
        moKetQua();
        expect(await screen.findByRole('heading', { level: 1, name: 'Kết quả' })).toBeTruthy();
        expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1, name: 'Kết quả' }));
        const dau = document.querySelector<HTMLElement>('[data-dau-kq]');
        expect(dau?.dataset.dauKq).toBe('dat');
        expect(dau?.textContent).toBe('Bestanden(Đạt)');
        expect(document.querySelector('[data-diem-lon]')?.textContent).toBe('60 /100');
        expect(screen.getByRole('img', { name: '60/100 điểm, đạt từ 60' })).toBeTruthy();
        expect(screen.getByText('Đạt từ 60')).toBeTruthy();
        expect([...document.querySelectorAll('[data-kq-phan] li')].map((li) => li.textContent)).toEqual(['Hören3/6', 'Lesen4/4', 'Schreiben9/14', 'Sprechen2/6']);
        // Hai phần do người học tự chấm; đề theo chứng chỉ thì nhắc đây là kết quả luyện tập
        expect(screen.getByText('2 phần do bạn tự chấm. Kết quả luyện tập, không phải điểm thi chính thức.')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Làm lại' }).getAttribute('href')).toBe('/de-luyen/9');
        expect(screen.getByRole('link', { name: 'Đề khác' }).getAttribute('href')).toBe('/de-luyen');
        // Tên trang đặt trong effect, chạy sau khi màn đã hiện
        await waitFor(() => expect(document.title).toContain('Kết quả: Goethe-Format A1 · Übungstest 1'));
    });

    it('chưa đạt: dấu "Nicht bestanden"; đề có ngưỡng theo nhóm kỹ năng mà một nhóm chưa đạt thì liệt kê từng nhóm', async () => {
        const luot = luotThi(
            {
                status: 'done',
                groups: [
                    { skills: ['listen', 'read', 'write'], percent: 54, min: 60, passed: false },
                    { skills: ['speak'], percent: 67, min: 60, passed: true },
                ],
            },
            { ...DIEM, 2: { score: 1, detail: { correct: 1, total: 2 } }, 5: { score: 4, detail: { self: 1, done: 2, total: 2, language: 1 } } },
        );
        moKetQua({ luot });
        await screen.findByRole('heading', { level: 1, name: 'Kết quả' });
        expect(document.querySelector<HTMLElement>('[data-dau-kq]')?.dataset.dauKq).toBe('rot');
        expect(document.querySelector('[data-dau-kq]')?.textContent).toBe('Nicht bestanden(Chưa đạt)');
        expect([...document.querySelectorAll('[data-nhom] li')].map((li) => li.textContent)).toEqual(['Nghe + Đọc + Viết: 54% (cần từ 60%), Chưa đạt', 'Nói: 67% (cần từ 60%), Đạt']);
    });

    it('mọi nhóm đều đạt thì không liệt kê nhóm', async () => {
        moKetQua({ luot: luotThi({ status: 'done', groups: [{ skills: ['listen', 'read'], percent: 70, min: 60, passed: true }] }, DIEM) });
        await screen.findByRole('heading', { level: 1, name: 'Kết quả' });
        expect(document.querySelector('[data-nhom]')).toBeNull();
    });

    it('đề theo chứng chỉ không có ngưỡng đạt: không có dấu đạt hay chưa đạt, thước không có vạch ngưỡng', async () => {
        const luot = { ...XONG(), passed: null, scaled: { score: 15, max: 25, pass_points: null } };
        moKetQua({ luot, doi: { scoring: { raw_max: 30, scaled_max: 25, pass_points: null } } });
        await screen.findByRole('heading', { level: 1, name: 'Kết quả' });
        expect(document.querySelector('[data-dau-kq]')).toBeNull();
        expect(document.querySelector('[data-diem-lon]')?.textContent).toBe('15 /25');
        expect(screen.getByRole('img', { name: '15/25 điểm' })).toBeTruthy();
        expect(screen.queryByText(/^Đạt từ/)).toBeNull();
    });

    it('đề cũ không có thang điểm: điểm là phần trăm, ngưỡng theo phần trăm của đề, không có dòng "kết quả luyện tập"', async () => {
        const { scaled: _bo, ...luot } = XONG();
        void _bo;
        moKetQua({ luot: { ...luot, percent: 57, passed: false }, doi: { scoring: undefined } });
        await screen.findByRole('heading', { level: 1, name: 'Kết quả' });
        expect(document.querySelector('[data-diem-lon]')?.textContent).toBe('57%');
        expect(screen.getByRole('img', { name: '57/100 điểm, đạt từ 60' })).toBeTruthy();
        expect(screen.getByText('2 phần do bạn tự chấm.')).toBeTruthy();
        expect(screen.queryByText(/không phải điểm thi chính thức/)).toBeNull();
    });

    it('làm đề mà bỏ phần Nghe (máy không có giọng Đức): dòng Hören ghi "không làm"', async () => {
        moKetQua({ giu: { ...BAI_LAM, boNghe: true }, luot: luotThi({ status: 'done' }, { ...DIEM, 1: { score: 0, detail: { correct: 0, total: 2 } } }) });
        await screen.findByRole('heading', { level: 1, name: 'Kết quả' });
        expect(document.querySelector('[data-kq-phan] li')?.textContent).toBe('Hörenkhông làm');
    });

    it('các lượt khác của đề: tài khoản thường thấy và mở được; khách dùng chung thì không (là lượt của người xem thử khác)', async () => {
        const doi: Partial<DeChiTiet> = {
            attempts: [
                { id: 40, no: 2, finished_at: 1_800_003_000, percent: 60, passed: true },
                { id: 31, no: 1, finished_at: 1_799_000_000, percent: 45, passed: false },
            ],
        };
        const { unmount } = moKetQua({ doi });
        const ds = await screen.findByRole('heading', { level: 2, name: 'Các lượt đã làm' });
        const dong = within(ds.parentElement as HTMLElement).getAllByRole('link');
        expect(dong).toHaveLength(1);
        expect(dong[0].getAttribute('href')).toBe('/de-luyen/9/ket-qua/31');
        expect(dong[0].textContent).toMatch(/^Lượt 1 · 45% · Chưa đạt · /);
        unmount();

        quenDaTai();
        moKetQua({ doi, toi: { shared: true } });
        await screen.findByRole('heading', { level: 1, name: 'Kết quả' });
        await waitFor(() => expect(screen.getByRole('button', { name: 'Xem lại bài làm' })).toBeTruthy());
        expect(screen.queryByRole('heading', { level: 2, name: 'Các lượt đã làm' })).toBeNull();
    });
});

describe('Kết quả: đường vào không hợp lệ', () => {
    it('lượt còn đang làm: về trang bìa của đề', async () => {
        moKetQua({ luot: luotThi(), giu: null });
        await waitFor(() => expect(duongDan()).toBe('/de-luyen/9'));
    });

    it('lượt của đề khác, lượt không có, mã sai: trang không thấy', async () => {
        const { unmount } = moKetQua({ luot: { ...XONG(), set_id: 12 }, giu: null });
        expect(await screen.findByRole('heading', { name: 'Không tìm thấy trang này' })).toBeTruthy();
        unmount();
        quenDaTai();
        const hai = moKetQua({ giu: null, tuyen: { 'GET /api/v1/de-luyen/luot/40': () => ({ status: 404, json: { code: 'khong_thay', message: '' } }) } });
        expect(await screen.findByRole('heading', { name: 'Không tìm thấy trang này' })).toBeTruthy();
        hai.unmount();
        renderAppCoTaiKhoan('/de-luyen/9/ket-qua/x');
        expect(await screen.findByRole('heading', { name: 'Không tìm thấy trang này' })).toBeTruthy();
    });

    it('mất mạng khi tải: báo lỗi có nút tải lại, tải lại được', async () => {
        let hong = true;
        const luot = XONG();
        moKetQua({ giu: null, tuyen: { 'GET /api/v1/de-luyen/luot/40': () => (hong ? { status: 503, json: { message: 'bận' } } : { json: { data: luot } }) } });
        const nut = await screen.findByRole('button', { name: /Thử lại|Tải lại/ });
        hong = false;
        fireEvent.click(nut);
        expect(await screen.findByRole('heading', { level: 1, name: 'Kết quả' })).toBeTruthy();
    });
});

describe('Kết quả: xem lại bài làm', () => {
    it('máy đã làm đề: Nghe và Đọc hiện đáp án, lựa chọn của mình, câu bỏ trống, câu dẫn chứng; biểu mẫu hiện từng ô; phần tự chấm hiện bài của mình cạnh bài mẫu', async () => {
        moKetQua();
        const teil = await xemLai();
        // Tờ đề tải khi bấm xem lại; nút xem lại biến mất, các phần xếp theo phần thi
        expect(screen.queryByRole('button', { name: 'Xem lại bài làm' })).toBeNull();
        expect([...document.querySelectorAll<HTMLElement>('[data-xem-phan]')].map((x) => x.dataset.xemPhan)).toEqual(['listen', 'read', 'write', 'speak']);
        expect(screen.queryByText(/chỉ giữ ở máy bạn đã làm đề/)).toBeNull();

        // Nghe: câu 1 đúng (lựa chọn của mình là đáp án), câu 2 bỏ trống
        const nghe = teil(1);
        expect(nghe.querySelector('header')?.textContent).toBe('Teil 1 · Kurze Gespräche3/6');
        const [n1, n2] = within(nghe).getAllByRole('listitem');
        expect(n1.querySelector('[data-o="dung"]')?.textContent).toBe('bIm zweiten Stock.Bạn đúng');
        expect(n1.querySelector('[data-o="sai"]')).toBeNull();
        expect(n2.querySelector('[data-o="dung"]')?.textContent).toContain('Đáp án');
        expect(within(n2).getByText('Bạn chưa trả lời câu này.')).toBeTruthy();
        expect(within(n2).getByText('Ein Kilo Äpfel, bitte.').getAttribute('lang')).toBe('de');

        // Đọc: câu 2 chọn sai: lựa chọn của mình đỏ, đáp án xanh, một cột
        const [, d2] = within(teil(2)).getAllByRole('listitem');
        expect(d2.querySelector('[data-o="sai"]')?.textContent).toBe('RRichtigBạn chọn');
        expect(d2.querySelector('[data-o="dung"]')?.textContent).toBe('FFalschĐáp án');

        // Biểu mẫu: ô đúng, ô bỏ trống kèm đáp án
        expect([...teil(3).querySelectorAll<HTMLElement>('[data-o]')].map((o) => [o.dataset.o, o.textContent])).toEqual([['dung', 'FamiliennameRossiĐúng'], ['sai', 'Wohnort(bỏ trống)Freiburg']]);

        // Viết tự do tự chấm: nhãn tự chấm, bài của mình và bài mẫu
        const viet = teil(4);
        expect(viet.querySelector('header em')?.textContent).toBe('tự chấm7/10');
        expect(within(viet).getByText(BAI_VIET).getAttribute('lang')).toBe('de');
        expect(within(viet).getByText(/ich bin neu in der Stadt\.$/).textContent).toBe(BAI_MAU_VIET);
        // Nói tự chấm: không có bản ghi để hiện, chỉ có bài mẫu
        const noi = teil(5);
        expect(within(noi).getByText(BAI_MAU_NOI)).toBeTruthy();
        expect(within(noi).queryByText('Bài của bạn')).toBeNull();
    });

    it('xem ở máy khác (không giữ bài làm): nói rõ, vẫn có điểm từng phần và bài mẫu, không bịa lựa chọn', async () => {
        moKetQua({ giu: null });
        const teil = await xemLai();
        expect(screen.getByText('Bài làm phần Nghe và Đọc chỉ lưu trên máy bạn đã làm đề. Ở đây bạn xem được điểm và phần AI chấm.')).toBeTruthy();
        expect(teil(1).querySelector('header')?.textContent).toBe('Teil 1 · Kurze Gespräche3/6');
        expect(within(teil(1)).queryAllByRole('listitem')).toHaveLength(0);
        expect(teil(3).querySelector('[data-o]')).toBeNull();
        expect(within(teil(4)).getByText(/ich bin neu in der Stadt\.$/).textContent).toBe(BAI_MAU_VIET);
        expect(within(teil(4)).queryByText('Bài của bạn')).toBeNull();
    });

    it('phần AI chấm: tải nhận xét của lượt nộp; bài viết có tiêu chí của đề, bài nói có bốn mức; một chỗ cần sửa; bài mẫu gập lại; đường tới nhận xét đủ', async () => {
        const diem = { ...DIEM, 4: { score: 8, detail: { submission_id: 150, score: 8, max: 10 } }, 5: { score: 5, detail: { attempt_id: 160, overall: 76 } } };
        const baiViet = { id: 150, attempt: 1, created_at: 1, words: 9, score: 8, max: 10, text: BAI_VIET, criteria: [{ code: 'task', name: 'Aufgabe', max: 10, score: 8, comment: '' }], errors: [{ wrong: 'ich möchte Volleyball', right: 'ich möchte bei Ihnen Volleyball', why: '„bei Ihnen“ fehlt.' }], corrected: '', summary: '', tips: [] };
        const luotNoi = { id: 160, attempt: 1, created_at: 1, provider: 'azure', transcript: 'Ich heiße Linh.', scores: { overall: 76, pron: 78, fluency: 72, vocab: null, grammar: 80 }, words: [], vocab_comment: '', grammar_comment: '', content: '', errors: [], corrected: '', versions: null, tips: ['Sprich langsamer.'] };
        moKetQua({
            luot: luotThi({ status: 'done' }, diem),
            giu: null,
            tuyen: { 'GET /api/v1/viet/15/bai/150': () => ({ json: { data: baiViet } }), 'GET /api/v1/noi/16/luot/160': () => ({ json: { data: luotNoi } }) },
        });
        await screen.findByRole('heading', { level: 1, name: 'Kết quả' });
        expect(screen.getByText('Viết và Nói do AI chấm, để tham khảo. Kết quả luyện tập, không phải điểm thi chính thức.')).toBeTruthy();
        const teil = await xemLai();
        const viet = teil(4);
        expect(viet.querySelector('header em')?.textContent).toBe('AI chấm8/10');
        expect(await within(viet).findByText(BAI_VIET)).toBeTruthy();
        expect([...viet.querySelectorAll('[data-xem-ai] ul li')].map((li) => li.textContent)).toEqual(['Aufgabe80']);
        expect(within(viet).getByText('„bei Ihnen“ fehlt.')).toBeTruthy();
        expect(viet.querySelector('s')?.textContent).toBe('ich möchte Volleyball');
        // Bài mẫu gập lại sau một dòng bấm được
        expect(viet.querySelector('details')?.open).toBe(false);
        expect(within(viet).getByRole('link', { name: 'Xem toàn bộ nhận xét' }).getAttribute('href')).toBe('/viet/15');

        const noi = teil(5);
        expect(await within(noi).findByText('Ich heiße Linh.')).toBeTruthy();
        expect(within(noi).getByText('Máy nghe được')).toBeTruthy();
        // Mức nào máy chủ không trả (null) thì không vẽ
        expect([...noi.querySelectorAll('[data-xem-ai] ul li')].map((li) => li.textContent)).toEqual(['Phát âm78', 'Trôi chảy72', 'Ngữ pháp80']);
        expect(within(noi).getByText('Sprich langsamer.')).toBeTruthy();
        expect(within(noi).getByRole('link', { name: 'Xem toàn bộ nhận xét' }).getAttribute('href')).toBe('/noi/16');
    });

    it('chỉ bài viết do AI chấm: dòng ghi chú nói đúng như vậy; nhận xét của AI tải hỏng thì báo, bài mẫu vẫn xem được', async () => {
        moKetQua({ luot: luotThi({ status: 'done' }, { ...DIEM, 4: { score: 8, detail: { submission_id: 150, score: 8, max: 10 } } }), giu: null });
        await screen.findByRole('heading', { level: 1, name: 'Kết quả' });
        expect(screen.getByText('Bài viết do AI chấm, để tham khảo. 1 phần do bạn tự chấm. Kết quả luyện tập, không phải điểm thi chính thức.')).toBeTruthy();
        const teil = await xemLai();
        expect((await within(teil(4)).findByRole('alert')).textContent).toBe('Chưa tải được nhận xét của AI.');
        expect(within(teil(4)).getByText(/ich bin neu in der Stadt\.$/).textContent).toBe(BAI_MAU_VIET);
    });

    it('tờ đề chưa tải được khi bấm xem lại: báo ngay dưới kết quả', async () => {
        moKetQua({ tuyen: { 'GET /api/v1/doc/13': () => ({ status: 500, json: { message: 'lỗi' } }) } });
        fireEvent.click(await screen.findByRole('button', { name: 'Xem lại bài làm' }));
        expect((await screen.findByRole('alert')).textContent).toBe('Chưa tải được đề. Kiểm tra mạng rồi thử lại.');
        // Kết quả vẫn còn nguyên
        expect(document.querySelector('[data-diem-lon]')?.textContent).toBe('60 /100');
    });

    it('đề viết lại câu xem ở máy khác: câu gốc và câu mẫu của từng câu, không có ngăn "Câu của bạn"', async () => {
        const luot = luotThi({ status: 'done' }, { 21: { score: 7, detail: { score: 2, max: 6, self: 1, done: 2, total: 6 } }, 22: { score: 0, detail: { self: 1, done: 0, total: 3, language: 0 } } }, DE_VIET_C2);
        moKetQua({ de: DE_VIET_C2, luot, giu: null });
        const teil = await xemLai();
        const vl = teil(21);
        expect(vl.querySelector('header')?.textContent).toBe('Sätze umformentự chấm7/20');
        const cau = [...vl.querySelectorAll<HTMLElement>('[data-cau-viet-lai]')];
        expect(cau).toHaveLength(3);
        expect(cau.map((c, k) => within(c).getByText(CAU_VIET_LAI[k].sentence).getAttribute('lang'))).toEqual(['de', 'de', 'de']);
        expect(cau.map((c) => c.querySelector('[data-cau-mau]')?.textContent)).toEqual(CAU_VIET_LAI.map((c) => `Câu mẫu${c.sample}`));
        expect(vl.querySelector('[data-cua-ban]')).toBeNull();
        // Phần tự do bỏ trống: không có nhãn tự chấm (0 ý), điểm 0
        expect(teil(22).querySelector('header')?.textContent).toBe('Kommentar zur Arbeitswelt0/80');
    });
});
