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
/** 29/12: bài viết và kết quả là hai mặt; mở đề đã nộp thì ở mặt bài viết. */
const sangKq = async () => fireEvent.click(await screen.findByRole('button', { name: /^Kết quả \d/ }));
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
        expect(screen.getByText('0/30 từ')).toBeTruthy();
        fireEvent.change(ta, { target: { value: 'Liebe Lena, ich komme gern.' } });
        expect(screen.getByText('5/30 từ')).toBeTruthy();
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
        expect(screen.getByLabelText('Tổng điểm: 7/10').textContent).toBe('7/10');
        const bang = screen.getByRole('table', { name: 'Điểm từng tiêu chí' });
        expect(within(bang).getByRole('rowheader', { name: 'Đúng yêu cầu đề' })).toBeTruthy();
        expect(within(bang).getByText('3/5')).toBeTruthy();
        expect(within(bang).getByText('Nhận xét task 1')).toBeTruthy();
        expect(screen.getByText('ich bin gegangen')).toBeTruthy();
        expect(screen.getByText('Đã sửa 1').getAttribute('lang')).toBe('de');
        expect(screen.getByText('Gợi ý 1')).toBeTruthy();
        // Chưa sửa thì không nộp lại được
        fireEvent.click(screen.getByRole('button', { name: 'Bài viết của bạn' }));
        expect((screen.getByRole('button', { name: 'Nộp lại' }) as HTMLButtonElement).disabled).toBe(true);
        expect(screen.getByText('Bài chưa đổi so với lần nộp gần nhất.')).toBeTruthy();
    });

    it('lần hai: bảng so sánh có chữ tăng, giữ nguyên; chữ đã đổi có ins, del kèm chữ ẩn; chuyển lần xem tải đúng bài', async () => {
        const goi = mo(
            { 'GET /api/v1/viet/5/bai/21': () => ({ json: { data: BAI_1 } }) },
            { submissions: [lanTom(BAI_2), lanTom(BAI_1)], latest: BAI_2 },
        );
        expect((await o()).value).toBe(BAI_2.text);
        await sangKq();
        expect(await screen.findByRole('heading', { name: 'Kết quả lần 2' })).toBeTruthy();
        const ss = (await screen.findByText('So với lần 1')).closest('details')!;
        expect(ss.open).toBe(false);
        expect(within(ss).getAllByText('tăng 1')).toHaveLength(2);
        expect(within(ss).getAllByText('giữ nguyên')).toHaveLength(1);
        const them = ss.querySelector('ins')!;
        expect(them.textContent).toContain('bin');
        expect(within(them).getByText('(thêm)').className).toContain('sr-only');
        expect(ss.querySelector('del')?.textContent).toContain('habe');

        const nutLan1 = screen.getByRole('button', { name: /^Lần 1 · 7\/10/ });
        expect(screen.getByRole('button', { name: /^Lần 2 · 8\/10/ }).getAttribute('aria-current')).toBe('true');
        fireEvent.click(nutLan1);
        expect(await screen.findByRole('heading', { name: 'Kết quả lần 1' })).toBeTruthy();
        expect(await screen.findByLabelText('Tổng điểm: 7/10')).toBeTruthy();
        expect(screen.queryByText(/So với lần/)).toBeNull();
        expect(goi.filter((g) => g.url === '/api/v1/viet/5/bai/21')).toHaveLength(1);
        fireEvent.click(screen.getByRole('button', { name: 'Bài viết của bạn' }));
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

    it('đợt 26: đường cũ còn mang tham số của đề (?de=…) mở như một bài luyện thường: không có dải đề, không có nút tự chấm, bài mẫu xem được, lượt nộp không mang tham số đề', async () => {
        const goi = giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai: SAN_SANG }) } }),
            'GET /api/v1/viet/5': () => ({ json: { data: DE } }),
            'POST /api/v1/viet/5/nop': () => ({ status: 201, json: { data: BAI_1, meta: META, quota: { limit: 10, used: 1, reset_at: 0 } } }),
        });
        renderAppCoTaiKhoan('/viet/5?de=3&luot=40&phan=9');
        const ta = await o();
        expect(screen.queryByText(/Bạn đang làm một đề luyện/)).toBeNull();
        expect(screen.queryByRole('button', { name: /tự chấm/i })).toBeNull();
        expect(screen.getByText(DE.sample).closest('details')).not.toBeNull();
        fireEvent.change(ta, { target: { value: 'Liebe Lena ich habe gegangen.' } });
        fireEvent.keyDown(ta, { key: 'Enter', ctrlKey: true });
        await waitFor(() => expect(goi.find((g) => g.method === 'POST')?.body).toEqual({ text: 'Liebe Lena ich habe gegangen.' }));
    });

    it('tài khoản không dùng được AI: không có nút tự chấm (tự chấm chỉ có trong chế độ thi)', async () => {
        mo({}, {}, { state: 'hidden' });
        await o();
        expect(screen.queryByRole('button', { name: /tự chấm/i })).toBeNull();
    });
});
