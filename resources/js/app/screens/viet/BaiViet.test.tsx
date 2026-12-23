// G5 tuần 6, mục tự kiểm 10: màn viết theo đề, nộp cho AI chấm, so với lần trước, các lần nộp.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { kiemOGoDuc } from '../../../test/goDuc';
import { afterEach, describe, expect, it } from 'vitest';
import type { TrangThaiAi } from '../../lib/ai';
import { META, SAN_SANG } from '../../../test/aiGia';
import { giaApi, toiMau, type Tuyen } from '../../../test/fakeApi';
import { renderAppCoTaiKhoan } from '../../../test/render';

const TIEU_CHI = [
    { code: 'task', name: 'Đúng yêu cầu đề', max: 5, desc: 'Viết đủ các ý.' },
    { code: 'grammar', name: 'Ngữ pháp', max: 5, desc: '' },
];
const bai = (id: number, lan: number, text: string, diem: [number, number], doi = {}) => ({
    id,
    attempt: lan,
    created_at: 1764900000 + lan,
    words: 12,
    score: diem[0] + diem[1],
    max: 10,
    text,
    criteria: [
        { code: 'task', name: 'Đúng yêu cầu đề', max: 5, score: diem[0], comment: `Nhận xét task ${lan}` },
        { code: 'grammar', name: 'Ngữ pháp', max: 5, score: diem[1], comment: `Nhận xét grammar ${lan}` },
    ],
    errors: [{ wrong: 'ich habe gegangen', right: 'ich bin gegangen', why: 'gehen đi với sein.' }],
    corrected: `Đã sửa ${lan}`,
    summary: `Tóm tắt ${lan}`,
    tips: [`Gợi ý ${lan}`],
    ...doi,
});
const lanTom = (b: ReturnType<typeof bai>) => ({ id: b.id, attempt: b.attempt, created_at: b.created_at, words: b.words, score: b.score, max: b.max });
const DE = {
    id: 5,
    title: 'E-Mail: Einladung',
    level: 'A1',
    prompt: 'Schreiben Sie eine E-Mail.\nAn Lena.',
    note: 'Viết email mời bạn.',
    points: ['Warum?', 'Wann?'],
    min_words: 30,
    criteria: TIEU_CHI,
    max: 10,
    sample: 'Liebe Lena, Beispiel.',
    submissions: [] as ReturnType<typeof lanTom>[],
    latest: null as ReturnType<typeof bai> | null,
    quota: { limit: 10, used: 0, reset_at: 0 },
};
const BAI_1 = bai(21, 1, 'Liebe Lena ich habe gegangen.', [3, 4]);
const BAI_2 = bai(22, 2, 'Liebe Lena ich bin gegangen. Deshalb komme ich.', [4, 4]);

function mo(doi: Record<string, Tuyen> = {}, de: Partial<typeof DE> = {}, ai: TrangThaiAi = SAN_SANG) {
    const goi = giaApi({
        'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai }) } }),
        'GET /api/v1/viet/5': () => ({ json: { data: { ...DE, ...de } } }),
        ...doi,
    });
    renderAppCoTaiKhoan('/viet/5');
    return goi;
}
const o = () => screen.findByLabelText('Bài viết của bạn') as Promise<HTMLTextAreaElement>;

afterEach(() => window.localStorage.clear());

describe('Bài viết: một đề', () => {
    it('đề, các ý, tiêu chí và bài mẫu trong details; đếm từ; nút tắt khi rỗng và khi quá dài', async () => {
        mo();
        expect(await screen.findByRole('heading', { level: 1, name: 'E-Mail: Einladung' })).toBeTruthy();
        expect(screen.getByText(/Schreiben Sie eine E-Mail/).getAttribute('lang')).toBe('de');
        expect(screen.getByText('Viết email mời bạn.')).toBeTruthy();
        expect(screen.getByText('Warum?').closest('ul')?.getAttribute('lang')).toBe('de');
        expect(screen.getByText('Tiêu chí chấm').closest('details')).toBeTruthy();
        expect(screen.getByText('Xem bài mẫu (nên viết xong rồi mới xem)').closest('details')).toBeTruthy();
        kiemOGoDuc(await o());
        const ta = await o();
        const nut = (await screen.findByRole('button', { name: 'Nộp cho AI chấm' })) as HTMLButtonElement;
        expect(nut.disabled).toBe(true);
        expect(screen.getByText(/^0 từ ·/)).toBeTruthy();
        fireEvent.change(ta, { target: { value: 'Liebe Lena, ich komme gern.' } });
        expect(screen.getByText(/^5 từ ·/)).toBeTruthy();
        expect(nut.disabled).toBe(false);
        fireEvent.change(ta, { target: { value: 'a'.repeat(4001) } });
        expect(screen.getByText('Bài dài quá 4000 ký tự.')).toBeTruthy();
        expect(nut.disabled).toBe(true);
        expect(screen.getByText('Hôm nay còn 10 lượt chấm bài viết.')).toBeTruthy();
    });

    it('nộp: gọi đúng API, xoá nháp, hiện bảng điểm, lỗi, bài đã sửa, gợi ý, tiêu điểm tới tiêu đề kết quả', async () => {
        window.localStorage.setItem('viet-nhap:5', 'Liebe Lena ich habe gegangen.');
        const goi = mo({ 'POST /api/v1/viet/5/nop': () => ({ status: 201, json: { data: BAI_1, meta: META, quota: { limit: 10, used: 1, reset_at: 0 } } }) });
        const ta = await o();
        expect(ta.value).toBe('Liebe Lena ich habe gegangen.');
        fireEvent.keyDown(ta, { key: 'Enter', ctrlKey: true });

        const h = await screen.findByRole('heading', { name: 'Kết quả lần 1' });
        await waitFor(() => expect(document.activeElement).toBe(h));
        expect(goi.find((g) => g.method === 'POST')?.body).toEqual({ text: 'Liebe Lena ich habe gegangen.' });
        expect(window.localStorage.getItem('viet-nhap:5')).toBeNull();
        expect(screen.getByText('AI chấm, chỉ để tham khảo')).toBeTruthy();
        expect(screen.getByText('Tổng điểm: 7/10')).toBeTruthy();
        const bang = screen.getByRole('table', { name: 'Điểm từng tiêu chí' });
        expect(within(bang).getByRole('rowheader', { name: 'Đúng yêu cầu đề' })).toBeTruthy();
        expect(within(bang).getByText('3/5')).toBeTruthy();
        expect(within(bang).getByText('Nhận xét task 1')).toBeTruthy();
        expect(screen.getByText('ich bin gegangen')).toBeTruthy();
        expect(screen.getByText('Đã sửa 1').getAttribute('lang')).toBe('de');
        expect(screen.getByText('Gợi ý 1')).toBeTruthy();
        expect(screen.getByText('Hôm nay còn 9 lượt chấm bài viết.')).toBeTruthy();
        // Chưa sửa thì không nộp lại được
        expect((screen.getByRole('button', { name: 'Nộp lại' }) as HTMLButtonElement).disabled).toBe(true);
        expect(screen.getByText('Bài chưa đổi so với lần nộp gần nhất.')).toBeTruthy();
    });

    it('lần hai: bảng so sánh có chữ tăng, giữ nguyên; chữ đã đổi có ins, del kèm chữ ẩn; chuyển lần xem tải đúng bài', async () => {
        const goi = mo(
            { 'GET /api/v1/viet/5/bai/21': () => ({ json: { data: BAI_1 } }) },
            { submissions: [lanTom(BAI_2), lanTom(BAI_1)], latest: BAI_2 },
        );
        expect(await screen.findByRole('heading', { name: 'Kết quả lần 2' })).toBeTruthy();
        expect(await screen.findByRole('heading', { name: 'So với lần 1' })).toBeTruthy();
        const ss = screen.getByRole('heading', { name: 'So với lần 1' }).parentElement!;
        expect(within(ss).getAllByText('tăng 1')).toHaveLength(2);
        expect(within(ss).getAllByText('giữ nguyên')).toHaveLength(1);
        const them = ss.querySelector('ins')!;
        expect(them.textContent).toContain('bin');
        expect(within(them).getByText('(thêm)').className).toContain('sr-only');
        expect(ss.querySelector('del')?.textContent).toContain('habe');
        expect((await o()).value).toBe(BAI_2.text);

        const nutLan1 = screen.getByRole('button', { name: /^Lần 1 · 7\/10/ });
        expect(screen.getByRole('button', { name: /^Lần 2 · 8\/10/ }).getAttribute('aria-current')).toBe('true');
        fireEvent.click(nutLan1);
        expect(await screen.findByRole('heading', { name: 'Kết quả lần 1' })).toBeTruthy();
        expect(screen.getByText('Tổng điểm: 7/10')).toBeTruthy();
        expect(screen.queryByRole('heading', { name: /So với lần/ })).toBeNull();
        expect(goi.filter((g) => g.url === '/api/v1/viet/5/bai/21')).toHaveLength(1);
        expect((await o()).value).toBe(BAI_2.text);
    });

    it('lỗi 422 hiện dưới ô và giữ chữ; hết lượt viết thì không có nút Thử lại', async () => {
        let lan = 0;
        mo({
            'POST /api/v1/viet/5/nop': () =>
                ++lan === 1
                    ? { status: 422, json: { message: 'x', errors: { text: ['Bài cần ít nhất 10 từ.'] } } }
                    : { status: 429, json: { code: 'viet_het_luot', message: 'Hôm nay bạn đã dùng hết 1 lượt chấm bài viết.', limit: 1, reset_at: 0 } },
        });
        const ta = await o();
        fireEvent.change(ta, { target: { value: 'Zu kurz.' } });
        fireEvent.click(await screen.findByRole('button', { name: 'Nộp cho AI chấm' }));
        expect(await screen.findByText('Bài cần ít nhất 10 từ.')).toBeTruthy();
        expect(ta.value).toBe('Zu kurz.');
        expect(ta.getAttribute('aria-invalid')).toBe('true');

        fireEvent.click(screen.getByRole('button', { name: 'Nộp cho AI chấm' }));
        expect(await screen.findByText('Hôm nay bạn đã dùng hết 1 lượt chấm bài viết.')).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Thử lại' })).toBeNull();
    });

    it('nộp nhận 404 (đề vừa bị gỡ): câu báo và link về danh sách', async () => {
        mo({ 'POST /api/v1/viet/5/nop': () => ({ status: 404, json: { code: 'khong_thay', message: '' } }) });
        fireEvent.change(await o(), { target: { value: 'Liebe Lena, ich komme gern zur Party.' } });
        fireEvent.click(await screen.findByRole('button', { name: 'Nộp cho AI chấm' }));
        expect((await screen.findByRole('alert')).textContent).toContain('Đề này vừa được gỡ.');
        expect(screen.queryByLabelText('Bài viết của bạn')).toBeNull();
    });

    it('tài khoản không dùng được AI: câu khongAi, không có nút nộp; nháp vẫn lưu trong máy', async () => {
        mo({}, {}, { state: 'hidden' });
        const ta = await o();
        expect(await screen.findByText('Tài khoản này chưa dùng được AI nên chưa nộp bài để chấm được.')).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Nộp cho AI chấm' })).toBeNull();
        fireEvent.change(ta, { target: { value: 'Mein Entwurf' } });
        await waitFor(() => expect(window.localStorage.getItem('viet-nhap:5')).toBe('Mein Entwurf'));
    });

    it('G5 tuần 8: mở từ đề luyện thì có dải đề, nộp gửi exam_attempt, exam_part; recorded đổi câu', async () => {
        const goi = giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai: SAN_SANG }) } }),
            'GET /api/v1/viet/5': () => ({ json: { data: DE } }),
            'POST /api/v1/viet/5/nop': () => ({ status: 201, json: { data: BAI_1, meta: META, quota: { limit: 10, used: 1, reset_at: 0 }, exam: { recorded: true } } }),
        });
        renderAppCoTaiKhoan('/viet/5?de=3&luot=40&phan=9');
        const ta = await o();
        expect(screen.getByText(/Bạn đang làm một đề luyện/)).toBeTruthy();
        // Đợt 20: đang thi thì chưa có bài mẫu
        expect(screen.queryByText(/bài mẫu/i)).toBeNull();
        fireEvent.change(ta, { target: { value: 'Liebe Lena ich habe gegangen.' } });
        fireEvent.keyDown(ta, { key: 'Enter', ctrlKey: true });
        expect(await screen.findByText('Đã ghi kết quả phần này vào đề.')).toBeTruthy();
        expect(goi.find((g) => g.method === 'POST')?.body).toEqual({ text: 'Liebe Lena ich habe gegangen.', exam_attempt: 40, exam_part: 9 });
    });

    describe('đợt 21: tự chấm trong đề', () => {
        const LUOT = { id: 40, set_id: 3, no: 1, status: 'doing', started_at: 0, deadline_at: 4_000_000_000, finished_at: null, parts: [{ id: 9, skill: 'write', title: 'Schreiben, Teil 2', points: 10, content_id: 5, done: false, score: null, detail: null }], skills: [], score: null, max: null, percent: null, passed: null };
        const moThi = (ai: TrangThaiAi, tuCham: Tuyen) => {
            let daGhi = false;
            const goi = giaApi({
                'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai }) } }),
                'GET /api/v1/viet/5': () => ({ json: { data: DE } }),
                'GET /api/v1/de-luyen/luot/40': () => ({ json: { data: daGhi ? { ...LUOT, parts: [{ ...LUOT.parts[0], done: true, score: 5, detail: { self: 1 } }] } : LUOT } }),
                'POST /api/v1/de-luyen/luot/40/phan/9/tu-cham': (b, u) => {
                    const r = tuCham(b, u);
                    daGhi = !(r instanceof Promise) && !r.status;
                    return r;
                },
            });
            renderAppCoTaiKhoan('/viet/5?de=3&luot=40&phan=9');
            return goi;
        };
        const DU_TU = 'Liebe Lena ich komme gern zu deiner Party am Samstag um acht';

        it('không có AI: đủ 10 từ mới mở được, khoá ô viết, bài mẫu chỉ hiện lúc tự chấm, ghi xong dải đổi câu', async () => {
            const goi = moThi({ state: 'hidden' }, () => ({ json: { data: { recorded: true, score: 5, points: 10 } } }));
            const ta = await o();
            expect(screen.queryByText(/chưa dùng được AI/)).toBeNull();
            const nut = screen.getByRole('button', { name: 'Viết xong, xem bài mẫu và tự chấm' }) as HTMLButtonElement;
            fireEvent.change(ta, { target: { value: 'Liebe Lena' } });
            expect(nut.disabled).toBe(true);
            fireEvent.change(ta, { target: { value: DU_TU } });
            expect(nut.disabled).toBe(false);
            expect(screen.queryByText(DE.sample)).toBeNull();
            fireEvent.click(nut);

            const khoi = await screen.findByRole('region', { name: 'Tự chấm' });
            expect(ta.readOnly).toBe(true);
            expect(within(khoi).getByText(DE.sample)).toBeTruthy();
            fireEvent.click(within(khoi).getByRole('checkbox', { name: 'Warum?' }));
            fireEvent.click(within(khoi).getByRole('radio', { name: /^Dễ hiểu/ }));
            expect(await within(khoi).findByText('5/10')).toBeTruthy();
            fireEvent.click(within(khoi).getByRole('button', { name: 'Ghi điểm vào đề' }));
            expect(await screen.findByText('Đã ghi 5/10 điểm (tự chấm).')).toBeTruthy();
            expect(goi.find((g) => g.method === 'POST')?.body).toEqual({ done: [true, false], language: 2 });
            expect(screen.queryByRole('region', { name: 'Tự chấm' })).toBeNull();
            expect(screen.getByRole('link', { name: 'Xem lại và nộp đề' }).getAttribute('href')).toBe('/de-luyen/3');
        });

        it('có AI: nút nộp cho AI vẫn còn, tự chấm là nút phụ; ngoài đề thì không có nút tự chấm', async () => {
            moThi(SAN_SANG, () => ({ json: { data: { recorded: true, score: 5, points: 10 } } }));
            const ta = await o();
            fireEvent.change(ta, { target: { value: DU_TU } });
            expect(await screen.findByRole('button', { name: 'Nộp cho AI chấm' })).toBeTruthy();
            fireEvent.click(screen.getByRole('button', { name: 'Tự chấm (không dùng lượt AI)' }));
            expect(await screen.findByRole('region', { name: 'Tự chấm' })).toBeTruthy();
            expect(screen.queryByRole('button', { name: 'Nộp cho AI chấm' })).toBeNull();
        });

        it('ngoài đề: không có nút tự chấm', async () => {
            mo({}, {}, { state: 'hidden' });
            await o();
            expect(screen.queryByRole('button', { name: /tự chấm/i })).toBeNull();
        });
    });
});
