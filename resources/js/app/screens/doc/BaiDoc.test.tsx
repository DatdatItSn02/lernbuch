// G5 tuần 5, mục tự kiểm 10: màn đọc một bài, đã đọc, câu hỏi đọc hiểu.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { kiemOGoDuc } from '../../../test/goDuc';
import { describe, expect, it } from 'vitest';
import { toiMau, type Tuyen } from '../../../test/fakeApi';
import { fakeSpeech } from '../../../test/fakeSpeech';
import { giaNoiDung } from '../../../test/noiDungGia';
import { renderApp, renderAppCoTaiKhoan } from '../../../test/render';
import { chonO, kiemTheo, lamCau, nutKiem } from '../../../test/tungCau';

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
/** Mở bài và trả lại kết quả render (để gỡ ra, mở bài khác trong cùng một test). */
async function moLai(bai = {}) {
    giaNoiDung({ 'GET /api/v1/doc/5': tuyenBai(bai) });
    const kq = renderApp('/doc/5');
    await screen.findByRole('heading', { level: 1, name: 'Im Supermarkt' });
    return kq;
}
/** 30/12: câu hỏi là một chặng riêng, bấm mới mở. */
const vaoHoi = () => fireEvent.click(screen.getByRole('button', { name: /^Câu hỏi · / }));
const KIEM = { 'POST /api/v1/doc/5/kiem-cau': kiemTheo(ketQua) };
const nopDuoc = (goi: { method: string; url: string; body: unknown }[]) => goi.filter((g) => g.url.endsWith('/tra-loi')).map((g) => g.body);
const lamHet = async () => {
    await lamCau(chonO('Brot'));
    await lamCau(chonO('das Brot'));
};

describe('Bài đọc: một bài', () => {
    it('đầu bài, các đoạn bấm được chữ để tra; không có dòng Nguồn, chỉ còn lời ghi công giấy phép đòi; truyện không có link bài gốc', async () => {
        await mo();
        expect(screen.getByRole('heading', { level: 1 }).getAttribute('lang')).toBe('de');
        // Người dùng 30/12 19:01: bỏ dòng "A1 · Truyện · 68 từ"
        expect(screen.queryByText(/68 từ/)).toBeNull();
        expect(screen.getByText('Anna kauft ein.')).toBeTruthy();
        // Người dùng 30/12 14:29: bỏ dòng dặn, chữ trong bài vẫn bấm được
        expect(screen.queryByText('Bấm vào một từ để tra nghĩa.')).toBeNull();
        const doan = await screen.findAllByRole('group', { name: 'Bấm vào một từ trong câu để tra nghĩa.' });
        expect(doan).toHaveLength(2);
        fireEvent.click(within(doan[1]).getByRole('button', { name: 'Brötchen' }));
        expect(await screen.findByRole('region', { name: 'Nghĩa của “Brötchen”' })).toBeTruthy();
        // Người dùng 25/12: bỏ dòng "Nguồn: tên · giấy phép" ở bài học
        expect(screen.queryByText(/Nguồn:/)).toBeNull();
        expect(document.body.textContent).not.toContain('CC BY 4.0');
        expect(screen.getByRole('contentinfo').textContent).toBe('Bản soạn của nhóm');
        expect(screen.queryByRole('link', { name: /bài gốc/ })).toBeNull();
        expect(screen.getByRole('link', { name: 'Về danh sách bài đọc' }).getAttribute('href')).toBe('/doc');
    });

    it('tin có link bài gốc mở trang khác, đủ thuộc tính', async () => {
        await mo({}, { kind: 'news', source_url: 'https://example.org/fahrradwege' });
        const a = screen.getByRole('link', { name: 'Xem bài gốc (mở trang mới)' });
        expect(a.getAttribute('href')).toBe('https://example.org/fahrradwege');
        expect(a.getAttribute('target')).toBe('_blank');
        expect(a.getAttribute('rel')).toBe('noopener noreferrer');
    });

    it('bài tự soạn (nguồn không đòi ghi công) hay bài không có nguồn: không có chân bài nào; truyện có địa chỉ gốc cũng không hiện link', async () => {
        const tuSoan = { name: 'Lernweb Lesen A1–B2', license: 'tự soạn', attribution: null, url: null };
        for (const bai of [{ source: tuSoan }, { source: { ...tuSoan, attribution: '  ' } }, { source: null }, { source: tuSoan, source_url: 'https://example.org/x' }]) {
            const { unmount } = await moLai(bai);
            expect(screen.queryByRole('contentinfo')).toBeNull();
            expect(document.body.textContent).not.toMatch(/Nguồn:|Lernweb Lesen|tự soạn/);
            expect(screen.queryByRole('link', { name: /bài gốc/ })).toBeNull();
            unmount();
        }
    });

    it('30/12 nghe cả bài: từng câu một, câu đang đọc tô sáng, máy phát ở đáy có lùi, tới, tạm dừng rồi nghe tiếp đúng câu đó', async () => {
        const giong = fakeSpeech();
        await mo({}, { paragraphs: ['## Der Einkauf', 'Anna geht in den Supermarkt. Sie kauft ein Brötchen.'] });
        expect(screen.queryByRole('button', { name: 'Câu sau' })).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Nghe bài đọc' }));
        await waitFor(() => expect(giong.spoken.map((u) => u.text)).toEqual(['Der Einkauf']));
        giong.finish();
        await waitFor(() => expect(giong.spoken.at(-1)?.text).toBe('Anna geht in den Supermarkt.'));
        const sang = () => [...document.querySelectorAll('[data-sang]')].map((x) => x.textContent).join(' ');
        await waitFor(() => expect(sang()).toContain('Supermarkt'));
        expect(sang()).not.toContain('Brötchen');

        fireEvent.click(screen.getAllByRole('button', { name: 'Tạm dừng' })[0]);
        fireEvent.click(await screen.findByRole('button', { name: 'Nghe bài đọc' }));
        await waitFor(() => expect(giong.spoken).toHaveLength(3));
        expect(giong.spoken.at(-1)?.text).toBe('Anna geht in den Supermarkt.');
        fireEvent.click(screen.getByRole('button', { name: 'Câu sau' }));
        await waitFor(() => expect(giong.spoken.at(-1)?.text).toBe('Sie kauft ein Brötchen.'));
        await waitFor(() => expect(sang()).toContain('Brötchen'));
    });

    it('30/12 nghe cả bài: máy không có giọng tiếng Đức thì báo, không hiện máy phát', async () => {
        fakeSpeech([]);
        await mo();
        fireEvent.click(screen.getByRole('button', { name: 'Nghe bài đọc' }));
        expect((await screen.findByRole('alert')).textContent).toContain('chưa có giọng tiếng Đức');
        expect(screen.queryByRole('button', { name: 'Câu sau' })).toBeNull();
    });

    it('nút đã đọc đổi trạng thái và gọi PUT; lỗi thì trả lại', async () => {
        let loi = false;
        const goi = await mo({ 'PUT /api/v1/doc/5/da-doc': (b) => (loi ? { status: 500, json: { message: 'x' } } : { json: { data: { read: (b as { read: boolean }).read } } }) });
        fireEvent.click(screen.getByRole('button', { name: 'Đánh dấu đã đọc' }));
        const nut = await screen.findByRole('button', { name: 'Đã đọc (bấm để bỏ đánh dấu)' });
        expect(nut.getAttribute('aria-pressed')).toBe('true');
        expect(goi.find((g) => g.method === 'PUT')).toMatchObject({ url: '/api/v1/doc/5/da-doc', body: { read: true } });
        await waitFor(() => expect((nut as HTMLButtonElement).disabled).toBe(false));
        loi = true;
        fireEvent.click(nut);
        await waitFor(() => expect(goi.filter((g) => g.method === 'PUT')).toHaveLength(2));
        await waitFor(() => expect(screen.getByRole('button', { name: 'Đã đọc (bấm để bỏ đánh dấu)' }).getAttribute('aria-pressed')).toBe('true'));
    });

    it('khách xem thử: không có nút đã đọc, không có nút sao trong bảng tra', async () => {
        const goi = giaNoiDung({ 'GET /api/v1/toi': () => ({ json: { data: toiMau({ guest: true }) } }), 'GET /api/v1/doc/5': tuyenBai() });
        renderAppCoTaiKhoan('/doc/5');
        await screen.findByRole('heading', { level: 1, name: 'Im Supermarkt' });
        await waitFor(() => expect(goi.some((g) => g.url === '/api/v1/toi')).toBe(true));
        expect(screen.queryByRole('button', { name: 'Đánh dấu đã đọc' })).toBeNull();
        const doan = await screen.findAllByRole('group', { name: 'Bấm vào một từ trong câu để tra nghĩa.' });
        fireEvent.click(within(doan[1]).getByRole('button', { name: 'Brötchen' }));
        const bang = await screen.findByRole('region', { name: 'Nghĩa của “Brötchen”' });
        await waitFor(() => expect(within(bang).getByRole('link')).toBeTruthy());
        expect(within(bang).queryByRole('button', { name: /sao/ })).toBeNull();
    });

    it('từng câu: chưa chọn thì nút tắt; chấm xong tô đúng sai, khoá lựa chọn; hết câu mới gửi đủ một lần; kết quả, câu sai, Làm lại', async () => {
        const goi = await mo({ ...KIEM, 'POST /api/v1/doc/5/tra-loi': ketQua });
        vaoHoi();
        expect(nutKiem().disabled).toBe(true);
        expect(screen.queryByText('Was findet Anna nicht?')).toBeNull();
        await lamCau(chonO('Brot'), false);
        expect(goi.filter((g) => g.method === 'POST').at(-1)).toMatchObject({ url: '/api/v1/doc/5/kiem-cau', body: { question_id: 11, choice: 'Brot' } });
        expect(within(screen.getByRole('region', { name: 'Câu hỏi' })).getByRole('status').textContent).toBe('Đúng');
        await waitFor(() => expect(document.activeElement?.textContent).toBe('Câu tiếp'));
        expect(screen.getAllByRole('radio').every((r) => (r as HTMLInputElement).disabled)).toBe(true);
        fireEvent.click(screen.getByRole('button', { name: 'Câu tiếp' }));

        expect(screen.getByRole('heading', { name: 'Was findet Anna nicht?' })).toBeTruthy();
        expect([...document.querySelectorAll('[data-vach]')[0].children].map((x) => (x as HTMLElement).dataset.o)).toEqual(['dung', 'nay']);
        await lamCau(chonO('das Brot'), false);
        expect(within(screen.getByRole('region', { name: 'Câu hỏi' })).getByRole('status').textContent).toBe('Chưa đúng');
        expect([...document.querySelectorAll<HTMLElement>('[data-lc]')].map((x) => x.dataset.lc)).toEqual(['sai', 'dung']);
        expect(await within(screen.getByRole('region', { name: 'Câu hỏi' })).findByRole('group', { name: 'Bấm vào một từ trong câu để tra nghĩa.' })).toBeTruthy();
        expect(nopDuoc(goi)).toEqual([]);
        fireEvent.click(screen.getByRole('button', { name: 'Xem kết quả' }));

        expect(await screen.findByRole('heading', { name: '1/2 câu đúng' })).toBeTruthy();
        expect(nopDuoc(goi)).toEqual([
            {
                answers: [
                    { question_id: 11, choice: 'Brot' },
                    { question_id: 12, choice: 'das Brot' },
                ],
            },
        ]);
        expect(screen.getByText(/^Đáp án:/).textContent).toBe('Đáp án: die Milch');
        expect(screen.queryByText('Was kauft Anna?')).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: 'Làm lại' }));
        expect(screen.getByRole('heading', { name: 'Was kauft Anna?' })).toBeTruthy();
        expect(screen.getAllByRole('radio').some((r) => (r as HTMLInputElement).checked)).toBe(false);
        expect(nutKiem().disabled).toBe(true);
    });

    it('điện thoại: ngăn kéo câu hỏi thu sẵn, bấm tay nắm để mở; rời màn thì trả lại thanh điều hướng', async () => {
        giaNoiDung({ 'GET /api/v1/doc/5': tuyenBai() });
        const { unmount } = renderApp('/doc/5?chang=hoi');
        const nut = await screen.findByRole('button', { name: /Mở câu hỏi/ });
        expect(nut.getAttribute('aria-expanded')).toBe('false');
        expect(document.documentElement.dataset.lamBai).toBe('thu');
        fireEvent.click(nut);
        expect(screen.getByRole('button', { name: /Thu gọn câu hỏi/ }).getAttribute('aria-expanded')).toBe('true');
        expect(document.documentElement.dataset.lamBai).toBe('mo');
        unmount();
        expect(document.documentElement.dataset.lamBai).toBeUndefined();
    });

    it('chấm một câu lỗi: báo, giữ lựa chọn, bấm lại được', async () => {
        let loi = true;
        await mo({ 'POST /api/v1/doc/5/kiem-cau': (b, u) => (loi ? { status: 500, json: {} } : kiemTheo(ketQua)(b, u)) });
        vaoHoi();
        chonO('Brot')();
        fireEvent.click(nutKiem());
        expect((await screen.findByRole('alert')).textContent).toBe('Chưa nộp được, bạn thử lại nhé.');
        expect((screen.getByRole('radio', { name: 'Brot' }) as HTMLInputElement).checked).toBe(true);
        loi = false;
        fireEvent.click(nutKiem());
        expect(await screen.findByRole('button', { name: 'Câu tiếp' })).toBeTruthy();
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('gửi kết quả lỗi: giữ câu trả lời, có nút Gửi lại', async () => {
        let loi = true;
        const goi = await mo({ ...KIEM, 'POST /api/v1/doc/5/tra-loi': (b, u) => (loi ? { status: 422, json: { message: 'x', errors: { answers: ['x'] } } } : ketQua(b, u)) });
        vaoHoi();
        await lamHet();
        expect((await screen.findByRole('alert')).textContent).toBe('Chưa nộp được, bạn thử lại nhé.');
        loi = false;
        fireEvent.click(screen.getByRole('button', { name: 'Gửi lại' }));
        expect(await screen.findByRole('heading', { name: '1/2 câu đúng' })).toBeTruthy();
        expect(nopDuoc(goi)[1]).toEqual(nopDuoc(goi)[0]);
    });

    it('chấm nhận 404 (bài vừa bị gỡ): thay thân bằng câu báo và link về danh sách', async () => {
        await mo({ 'POST /api/v1/doc/5/kiem-cau': () => ({ status: 404, json: { code: 'khong_thay' } }) });
        vaoHoi();
        chonO('Brot')();
        fireEvent.click(nutKiem());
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
        expect(screen.getByRole('button', { name: 'Đã đọc (bấm để bỏ đánh dấu)' })).toBeTruthy();
        vaoHoi();
        expect(screen.getByText('Lần trước: 2/2 câu.')).toBeTruthy();
        unmount();

        await mo({}, { questions: [] });
        expect(screen.queryByRole('navigation', { name: 'Các phần của bài' })).toBeNull();
        expect(screen.queryByRole('region', { name: 'Câu hỏi' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Kiểm tra' })).toBeNull();
    });

    it('bài không có (404) hay mã sai: trang không thấy', async () => {
        giaNoiDung();
        const { unmount } = renderApp('/doc/9');
        expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy();
        expect(screen.queryByText('Bấm vào một từ để tra nghĩa.')).toBeNull();
        unmount();
        renderApp('/doc/abc');
        expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy();
    });

    it('đợt 26: đường cũ còn mang tham số của đề (?de=…) mở như một bài luyện thường: không có dải đề, chấm từng câu, lượt nộp không mang tham số đề', async () => {
        const goi = giaNoiDung({ ...KIEM, 'GET /api/v1/doc/5': tuyenBai(), 'POST /api/v1/doc/5/tra-loi': ketQua });
        renderApp('/doc/5?de=3&luot=40&phan=7');
        await screen.findByRole('heading', { level: 1, name: 'Im Supermarkt' });
        expect(screen.queryByText(/Bạn đang làm một đề luyện/)).toBeNull();
        expect(screen.queryByRole('link', { name: 'Quay lại đề' })).toBeNull();
        vaoHoi();
        await lamHet();
        await screen.findByRole('heading', { name: '1/2 câu đúng' });
        expect(goi.some((g) => g.url.endsWith('/kiem-cau'))).toBe(true);
        expect(Object.keys(nopDuoc(goi)[0] as object)).toEqual(['answers']);
        expect(screen.getByRole('link', { name: 'Bài khác' }).getAttribute('href')).toBe('/doc');
        expect(screen.queryByRole('link', { name: 'Về đề thi' })).toBeNull();
        expect(screen.getByRole('button', { name: 'Làm lại' })).toBeTruthy();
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

        it('vẽ đúng từng loại; nút lên xuống đổi thứ tự, đầu cuối khoá; chưa điền từ thì nút khoá; gửi đúng thân; kết quả', async () => {
            const goi = await mo({ 'POST /api/v1/doc/5/kiem-cau': kiemTheo(ketQuaBon), 'POST /api/v1/doc/5/tra-loi': ketQuaBon }, { questions: BON });
            vaoHoi();
            await lamCau(chonO('Brot'));
            // tfn: nhãn tiếng Việt, gửi mã
            expect(screen.getByRole('radio', { name: 'Đúng' })).toBeTruthy();
            expect(screen.getByRole('radio', { name: 'Không có trong bài' })).toBeTruthy();
            await lamCau(chonO('Sai'));
            // order
            const len = (cau: string) => screen.getByRole('button', { name: `Đưa lên: ${cau}` }) as HTMLButtonElement;
            const xuong = (cau: string) => screen.getByRole('button', { name: `Đưa xuống: ${cau}` }) as HTMLButtonElement;
            expect(len('Sie bezahlt.').disabled).toBe(true);
            expect(xuong('Sie kauft Brot.').disabled).toBe(true);
            await lamCau(() => {
                fireEvent.click(xuong('Sie bezahlt.'));
                fireEvent.click(xuong('Sie bezahlt.'));
            }, false);
            expect(screen.getByText('Thứ tự đúng:')).toBeTruthy();
            expect(len('Sie kauft Brot.').disabled).toBe(true);
            fireEvent.click(screen.getByRole('button', { name: 'Câu tiếp' }));
            // gap
            const o = screen.getByRole<HTMLInputElement>('textbox', { name: 'Từ cần điền' });
            kiemOGoDuc(o);
            expect(nutKiem().disabled).toBe(true);
            fireEvent.change(o, { target: { value: '   ' } });
            expect(nutKiem().disabled).toBe(true);
            await lamCau(() => fireEvent.change(o, { target: { value: 'supermarkt' } }), false);
            expect(o.readOnly).toBe(true);
            expect(screen.getByText(/^Đáp án:/).textContent).toBe('Đáp án: Supermarkt');
            fireEvent.click(screen.getByRole('button', { name: 'Xem kết quả' }));

            expect(await screen.findByRole('heading', { name: '3/4 câu đúng' })).toBeTruthy();
            expect(nopDuoc(goi)).toEqual([
                {
                    answers: [
                        { question_id: 21, choice: 'Brot' },
                        { question_id: 22, choice: 'falsch' },
                        { question_id: 23, order: ['Anna geht los.', 'Sie kauft Brot.', 'Sie bezahlt.'] },
                        { question_id: 24, choice: 'supermarkt' },
                    ],
                },
            ]);
            // Đáp án tfn hiện nhãn, không hiện mã
            expect(screen.queryByText('falsch')).toBeNull();
        });
    });
});
