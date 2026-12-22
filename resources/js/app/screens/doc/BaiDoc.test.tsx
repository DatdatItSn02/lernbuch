// G5 tuần 5, mục tự kiểm 10: màn đọc một bài, đã đọc, câu hỏi đọc hiểu.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { kiemOGoDuc } from '../../../test/goDuc';
import { describe, expect, it } from 'vitest';
import { toiMau, type Tuyen } from '../../../test/fakeApi';
import { giaNoiDung } from '../../../test/noiDungGia';
import { renderApp, renderAppCoTaiKhoan } from '../../../test/render';

const CAU = [
    { id: 11, kind: 'main', question: 'Was kauft Anna?', options: ['Brot', 'Milch', 'Äpfel'] },
    { id: 12, kind: 'detail', question: 'Was findet Anna nicht?', options: ['das Brot', 'die Milch'] },
];
const baiMau = (doi = {}) => ({
    id: 5,
    title: 'Im Supermarkt',
    kind: 'story',
    level: 'A1',
    words: 68,
    intro: 'Anna kauft ein.',
    paragraphs: ['Anna geht in den Supermarkt.', 'Anna kauft ein Brötchen.'],
    source: { name: 'Tự soạn', license: 'CC BY 4.0', attribution: 'Bản soạn của nhóm', url: null },
    source_url: null,
    questions: CAU,
    read: false,
    quiz: null,
    ...doi,
});
const tuyenBai = (doi = {}): Tuyen => () => ({ json: { data: baiMau(doi) } });
const ketQua: Tuyen = () => ({
    json: {
        data: {
            correct: 1,
            total: 2,
            saved: true,
            results: [
                { question_id: 11, correct: true, answer: 'Brot', evidence: null },
                { question_id: 12, correct: false, answer: 'die Milch', evidence: 'Die Milch findet Anna nicht.' },
            ],
        },
    },
});

async function mo(doi: Record<string, Tuyen> = {}, bai = {}) {
    const goi = giaNoiDung({ 'GET /api/v1/doc/5': tuyenBai(bai), ...doi });
    renderApp('/doc/5');
    await screen.findByRole('heading', { level: 1, name: 'Im Supermarkt' });
    return goi;
}
const chonDu = () => {
    fireEvent.click(screen.getByRole('radio', { name: 'Brot' }));
    fireEvent.click(screen.getByRole('radio', { name: 'das Brot' }));
};

describe('Bài đọc: một bài', () => {
    it('đầu bài, các đoạn bấm được chữ để tra, nguồn; truyện không có link bài gốc', async () => {
        await mo();
        expect(screen.getByRole('heading', { level: 1 }).getAttribute('lang')).toBe('de');
        expect(screen.getByText('A1 · Truyện · 68 từ')).toBeTruthy();
        expect(screen.getByText('Anna kauft ein.')).toBeTruthy();
        expect(screen.getByText('Bấm một chữ để tra nghĩa.')).toBeTruthy();
        const doan = screen.getAllByRole('group', { name: 'Bấm một chữ trong câu để tra nghĩa.' });
        expect(doan).toHaveLength(2);
        fireEvent.click(within(doan[1]).getByRole('button', { name: 'Brötchen' }));
        expect(await screen.findByRole('region', { name: 'Nghĩa của “Brötchen”' })).toBeTruthy();
        expect(screen.getByText('Nguồn: Tự soạn · CC BY 4.0')).toBeTruthy();
        expect(screen.getByText('Bản soạn của nhóm')).toBeTruthy();
        expect(screen.queryByRole('link', { name: /bài gốc/ })).toBeNull();
        expect(screen.getByRole('link', { name: 'Về danh sách bài đọc' }).getAttribute('href')).toBe('/doc');
    });

    it('tin có link bài gốc mở trang khác, đủ thuộc tính', async () => {
        await mo({}, { kind: 'news', source_url: 'https://example.org/fahrradwege' });
        const a = screen.getByRole('link', { name: 'Viết lại từ bài gốc (mở trang khác)' });
        expect(a.getAttribute('href')).toBe('https://example.org/fahrradwege');
        expect(a.getAttribute('target')).toBe('_blank');
        expect(a.getAttribute('rel')).toBe('noopener noreferrer');
    });

    it('nút đã đọc đổi trạng thái và gọi PUT; lỗi thì trả lại', async () => {
        let loi = false;
        const goi = await mo({ 'PUT /api/v1/doc/5/da-doc': (b) => (loi ? { status: 500, json: { message: 'x' } } : { json: { data: { read: (b as { read: boolean }).read } } }) });
        fireEvent.click(screen.getByRole('button', { name: 'Đánh dấu đã đọc' }));
        const nut = await screen.findByRole('button', { name: 'Đã đọc (bấm để bỏ)' });
        expect(nut.getAttribute('aria-pressed')).toBe('true');
        expect(goi.find((g) => g.method === 'PUT')).toMatchObject({ url: '/api/v1/doc/5/da-doc', body: { read: true } });
        await waitFor(() => expect((nut as HTMLButtonElement).disabled).toBe(false));
        loi = true;
        fireEvent.click(nut);
        await waitFor(() => expect(goi.filter((g) => g.method === 'PUT')).toHaveLength(2));
        await waitFor(() => expect(screen.getByRole('button', { name: 'Đã đọc (bấm để bỏ)' }).getAttribute('aria-pressed')).toBe('true'));
    });

    it('khách xem thử: không có nút đã đọc, không có nút sao trong bảng tra', async () => {
        const goi = giaNoiDung({ 'GET /api/v1/toi': () => ({ json: { data: toiMau({ guest: true }) } }), 'GET /api/v1/doc/5': tuyenBai() });
        renderAppCoTaiKhoan('/doc/5');
        await screen.findByRole('heading', { level: 1, name: 'Im Supermarkt' });
        await waitFor(() => expect(goi.some((g) => g.url === '/api/v1/toi')).toBe(true));
        expect(screen.queryByRole('button', { name: 'Đánh dấu đã đọc' })).toBeNull();
        const doan = screen.getAllByRole('group', { name: 'Bấm một chữ trong câu để tra nghĩa.' });
        fireEvent.click(within(doan[1]).getByRole('button', { name: 'Brötchen' }));
        const bang = await screen.findByRole('region', { name: 'Nghĩa của “Brötchen”' });
        await waitFor(() => expect(within(bang).getByRole('link')).toBeTruthy());
        expect(within(bang).queryByRole('button', { name: /sao/ })).toBeNull();
    });

    it('Nộp tắt tới khi chọn đủ; nộp xong hiện Đúng/Chưa đúng bằng chữ, đáp án, câu trong bài, dòng tổng, radio khoá; Làm lại', async () => {
        const goi = await mo({ 'POST /api/v1/doc/5/tra-loi': ketQua });
        const nop = screen.getByRole('button', { name: 'Nộp bài' }) as HTMLButtonElement;
        expect(nop.disabled).toBe(true);
        fireEvent.click(screen.getByRole('radio', { name: 'Brot' }));
        expect(nop.disabled).toBe(true);
        fireEvent.click(screen.getByRole('radio', { name: 'das Brot' }));
        expect(nop.disabled).toBe(false);
        fireEvent.click(nop);

        expect((await screen.findByText('Bạn đúng 1/2 câu.')).getAttribute('role')).toBe('status');
        expect(goi.find((g) => g.method === 'POST')?.body).toEqual({
            answers: [
                { question_id: 11, choice: 'Brot' },
                { question_id: 12, choice: 'das Brot' },
            ],
        });
        const [q1, q2] = screen.getAllByRole('group').filter((g) => g.tagName === 'FIELDSET');
        expect(within(q1).getByText('Đúng')).toBeTruthy();
        expect(within(q2).getByText('Chưa đúng')).toBeTruthy();
        expect(within(q2).getByText(/^Đáp án:/).textContent).toBe('Đáp án: die Milch');
        expect(within(q2).getByText('Trong bài:')).toBeTruthy();
        expect(within(q2).getByRole('group', { name: 'Bấm một chữ trong câu để tra nghĩa.' })).toBeTruthy();
        expect(screen.getAllByRole('radio').every((r) => (r as HTMLInputElement).disabled)).toBe(true);
        expect(screen.getByRole('button', { name: 'Đã đọc (bấm để bỏ)' })).toBeTruthy();

        fireEvent.click(screen.getByRole('button', { name: 'Làm lại' }));
        expect(screen.getAllByRole('radio').some((r) => (r as HTMLInputElement).checked)).toBe(false);
        expect(screen.queryByText('Đúng')).toBeNull();
        expect((screen.getByRole('button', { name: 'Nộp bài' }) as HTMLButtonElement).disabled).toBe(true);
    });

    it('nộp lỗi 422: báo và giữ lựa chọn', async () => {
        await mo({ 'POST /api/v1/doc/5/tra-loi': () => ({ status: 422, json: { message: 'x', errors: { answers: ['x'] } } }) });
        chonDu();
        fireEvent.click(screen.getByRole('button', { name: 'Nộp bài' }));
        expect((await screen.findByRole('alert')).textContent).toBe('Chưa nộp được, thử lại.');
        expect((screen.getByRole('radio', { name: 'Brot' }) as HTMLInputElement).checked).toBe(true);
        expect((screen.getByRole('radio', { name: 'Brot' }) as HTMLInputElement).disabled).toBe(false);
    });

    it('nộp nhận 404 (bài vừa bị gỡ): thay thân bằng câu báo và link về danh sách', async () => {
        await mo({ 'POST /api/v1/doc/5/tra-loi': () => ({ status: 404, json: { code: 'khong_thay' } }) });
        chonDu();
        fireEvent.click(screen.getByRole('button', { name: 'Nộp bài' }));
        expect((await screen.findByRole('alert')).textContent).toContain('Bài này vừa được gỡ khỏi thư viện.');
        expect(screen.queryByRole('radio')).toBeNull();
        expect(screen.queryByText('Anna geht in den Supermarkt.')).toBeNull();
    });

    it('đã có điểm thì hiện Lần trước; bài không có câu hỏi thì không có mục Câu hỏi', async () => {
        const { unmount } = await (async () => {
            giaNoiDung({ 'GET /api/v1/doc/5': tuyenBai({ quiz: { correct: 2, total: 2 }, read: true }) });
            const r = renderApp('/doc/5');
            await screen.findByRole('heading', { level: 1 });
            return r;
        })();
        expect(screen.getByText('Lần trước: 2/2 câu.')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Đã đọc (bấm để bỏ)' })).toBeTruthy();
        unmount();

        await mo({}, { questions: [] });
        expect(screen.queryByRole('heading', { name: 'Câu hỏi' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Nộp bài' })).toBeNull();
    });

    it('bài không có (404) hay mã sai: trang không thấy', async () => {
        giaNoiDung();
        const { unmount } = renderApp('/doc/9');
        expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy();
        expect(screen.queryByText('Bấm một chữ để tra nghĩa.')).toBeNull();
        unmount();
        renderApp('/doc/abc');
        expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy();
    });

    it('G5 tuần 8: mở từ đề luyện thì có dải đề, lượt nộp mang tham số đề; recorded true, false đổi câu', async () => {
        let ghi = true;
        const goi = giaNoiDung({
            'GET /api/v1/doc/5': tuyenBai(),
            'POST /api/v1/doc/5/tra-loi': () => ({ json: { data: { ...(ketQua(null, new URL('http://x')).json as { data: object }).data, exam: { recorded: ghi } } } }),
        });
        renderApp('/doc/5?de=3&luot=40&phan=7');
        await screen.findByRole('heading', { level: 1, name: 'Im Supermarkt' });
        expect(screen.getByText(/Bạn đang làm một đề luyện/)).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Quay lại đề' }).getAttribute('href')).toBe('/de-luyen/3');
        chonDu();
        fireEvent.click(screen.getByRole('button', { name: 'Nộp bài' }));
        expect(await screen.findByText('Đã ghi kết quả phần này vào đề.')).toBeTruthy();
        expect(goi.find((g) => g.method === 'POST')?.body).toMatchObject({ exam_attempt: 40, exam_part: 7 });

        ghi = false;
        fireEvent.click(screen.getByRole('button', { name: 'Làm lại' }));
        chonDu();
        fireEvent.click(screen.getByRole('button', { name: 'Nộp bài' }));
        expect((await screen.findByText(/Kết quả này không được ghi vào đề/)).getAttribute('role')).toBe('status');
    });

    it('G5 tuần 8: không có tham số đề (hay tham số sai) thì không có dải, thân gửi đi như cũ', async () => {
        const goi = giaNoiDung({ 'GET /api/v1/doc/5': tuyenBai(), 'POST /api/v1/doc/5/tra-loi': ketQua });
        renderApp('/doc/5?de=3&luot=abc&phan=7');
        await screen.findByRole('heading', { level: 1, name: 'Im Supermarkt' });
        expect(screen.queryByText(/Bạn đang làm một đề luyện/)).toBeNull();
        chonDu();
        fireEvent.click(screen.getByRole('button', { name: 'Nộp bài' }));
        await screen.findByText('Bạn đúng 1/2 câu.');
        expect(Object.keys(goi.find((g) => g.method === 'POST')?.body as object)).toEqual(['answers']);
    });

    // Việc từ, nghe, đọc B6: ba loại câu hỏi mới
    describe('bốn loại câu hỏi', () => {
        const BON = [
            { id: 21, kind: 'detail', question: 'Was kauft Anna?', options: ['Brot', 'Milch'] },
            { id: 22, kind: 'detail', type: 'tfn', question: 'Anna kauft Milch.', options: ['richtig', 'falsch', 'nicht'] },
            { id: 23, kind: 'main', type: 'order', question: 'Ordnen Sie.', options: ['Sie bezahlt.', 'Anna geht los.', 'Sie kauft Brot.'] },
            { id: 24, kind: 'detail', type: 'gap', question: 'Anna geht in den ___ .', options: [] },
        ];
        const ketQuaBon: Tuyen = () => ({
            json: {
                data: {
                    correct: 3,
                    total: 4,
                    saved: true,
                    results: [
                        { question_id: 21, correct: true, answer: 'Brot', evidence: null },
                        { question_id: 22, correct: false, answer: 'falsch', evidence: null, type: 'tfn' },
                        { question_id: 23, correct: true, answer: '', evidence: null, type: 'order', items: ['Anna geht los.', 'Sie kauft Brot.', 'Sie bezahlt.'] },
                        { question_id: 24, correct: true, answer: 'Supermarkt', evidence: null, type: 'gap' },
                    ],
                },
            },
        });

        it('vẽ đúng từng loại; nút lên xuống đổi thứ tự, đầu cuối khoá; chưa điền từ thì Nộp khoá; nộp gửi đúng thân; kết quả; Làm lại', async () => {
            const goi = await mo({ 'POST /api/v1/doc/5/tra-loi': ketQuaBon }, { questions: BON });
            // tfn: nhãn tiếng Việt, gửi mã
            expect(screen.getByRole('radio', { name: 'Đúng' })).toBeTruthy();
            expect(screen.getByRole('radio', { name: 'Không có trong bài' })).toBeTruthy();
            // order
            const len = (cau: string) => screen.getByRole('button', { name: `Đưa lên: ${cau}` }) as HTMLButtonElement;
            const xuong = (cau: string) => screen.getByRole('button', { name: `Đưa xuống: ${cau}` }) as HTMLButtonElement;
            expect(len('Sie bezahlt.').disabled).toBe(true);
            expect(xuong('Sie kauft Brot.').disabled).toBe(true);
            fireEvent.click(xuong('Sie bezahlt.'));
            fireEvent.click(xuong('Sie bezahlt.'));
            // gap
            const o = screen.getByLabelText('Từ cần điền') as HTMLInputElement;
            kiemOGoDuc(o);
            expect(o.getAttribute('lang')).toBe('de');

            fireEvent.click(screen.getByRole('radio', { name: 'Brot' }));
            fireEvent.click(screen.getByRole('radio', { name: 'Sai' }));
            const nop = screen.getByRole('button', { name: 'Nộp bài' }) as HTMLButtonElement;
            expect(nop.disabled).toBe(true);
            fireEvent.change(o, { target: { value: '   ' } });
            expect(nop.disabled).toBe(true);
            fireEvent.change(o, { target: { value: 'supermarkt' } });
            fireEvent.click(nop);
            expect(await screen.findByText('Bạn đúng 3/4 câu.')).toBeTruthy();
            expect(goi.find((g) => g.method === 'POST')?.body).toEqual({
                answers: [
                    { question_id: 21, choice: 'Brot' },
                    { question_id: 22, choice: 'falsch' },
                    { question_id: 23, order: ['Anna geht los.', 'Sie kauft Brot.', 'Sie bezahlt.'] },
                    { question_id: 24, choice: 'supermarkt' },
                ],
            });
            expect(screen.getByText('Thứ tự đúng:')).toBeTruthy();
            expect(o.readOnly).toBe(true);
            expect(len('Sie kauft Brot.').disabled).toBe(true);
            // Đáp án tfn hiện nhãn, không hiện mã
            expect(screen.queryByText('falsch')).toBeNull();

            fireEvent.click(screen.getByRole('button', { name: 'Làm lại' }));
            expect((screen.getByLabelText('Từ cần điền') as HTMLInputElement).value).toBe('');
            expect(len('Sie bezahlt.').disabled).toBe(true);
        });
    });
});
