// Đức–Anh đợt 4: bài đọc nhập (mục tiêu, tiêu đề phụ, bảng từ), câu ghép, câu từ vựng, câu mở, "Xem trong bài". Dữ liệu tự viết.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { kiemOGoDuc } from '../../../test/goDuc';
import { describe, expect, it } from 'vitest';
import type { Tuyen } from '../../../test/fakeApi';
import { giaNoiDung } from '../../../test/noiDungGia';
import { renderApp } from '../../../test/render';
import { chonO, kiemTheo, lamCau, nutKiem } from '../../../test/tungCau';

const CAU = [
    { id: 21, kind: 'detail', type: 'tfn', question: 'Mia hat eine Schwester.', options: ['richtig', 'falsch', 'nicht'] },
    { id: 22, kind: 'detail', type: 'match', question: 'Was passt?', left: ['Mia', 'Tom'], options: ['hat einen Ball', 'wohnt in der Stadt'] },
    { id: 23, kind: 'vocab', question: 'der See', options: ['sea', 'lake', 'river', 'hill'], opt_lang: 'en' },
    { id: 24, kind: 'detail', type: 'open', question: 'Was machen Sie am Samstag?', options: [], sample: { de: 'Ich fahre Rad.', en: 'I cycle.' }, criteria: ['Aktivität'] },
];
const baiMau = {
    id: 7,
    title: 'Ein Tag am See',
    kind: 'story',
    level: 'A1',
    words: 40,
    intro: null,
    objective: 'Understand a day at the lake.',
    minutes: 30,
    glossary: [
        { de: 'der See', en: 'lake', focus: true },
        { de: 'treffen', en: 'to meet', def: 'jemanden sehen' },
    ],
    paragraphs: ['Mia wohnt in einer Stadt.', '## Am See', 'Tom hat einen roten Ball dabei. Sie spielen.'],
    source: null,
    source_url: null,
    questions: CAU,
    read: false,
    quiz: null,
};
const ketQua: Tuyen = () => ({
    json: {
        data: {
            correct: 2,
            total: 3,
            saved: true,
            results: [
                { question_id: 21, correct: true, answer: 'nicht', evidence: null, type: 'tfn', note: 'No sister is mentioned.' },
                {
                    question_id: 22,
                    correct: false,
                    answer: '',
                    evidence: null,
                    type: 'match',
                    pairs: [
                        ['Mia', 'wohnt in der Stadt'],
                        ['Tom', 'hat einen Ball'],
                    ],
                    evidences: ['Mia wohnt in einer Stadt.', 'Tom hat einen roten Ball dabei.'],
                },
                { question_id: 23, correct: true, answer: 'lake', evidence: null },
            ],
        },
    },
});

async function mo(doi: Record<string, Tuyen> = {}) {
    const goi = giaNoiDung({ 'GET /api/v1/doc/7': () => ({ json: { data: baiMau } }), ...doi });
    renderApp('/doc/7');
    await screen.findByRole('heading', { level: 1, name: 'Ein Tag am See' });
    return goi;
}

const sang = (ten: RegExp) => fireEvent.click(within(screen.getByRole('navigation', { name: 'Các phần của bài' })).getByRole('button', { name: ten }));

describe('Bài đọc nhập (Đức–Anh đợt 4)', () => {
    it('tiêu đề phụ thành h2, từ vựng là chặng đầu (30/12): từ trọng tâm lên đầu, mười từ, bấm thì hiện hết kèm định nghĩa', async () => {
        const tu = [...Array.from({ length: 10 }, (_, i) => ({ de: `Wort ${i}`, en: `word ${i}`, def: i === 0 ? 'ein Wort' : undefined })), { de: 'der See', en: 'lake', focus: true }];
        await mo({ 'GET /api/v1/doc/7': () => ({ json: { data: { ...baiMau, glossary: tu } } }) });
        // Người dùng 30/12 19:01: bỏ dòng mục tiêu
        expect(screen.queryByText('Understand a day at the lake.')).toBeNull();
        expect(screen.queryByRole('heading', { level: 2, name: 'Am See' })).toBeNull();
        const khoi = within(screen.getByRole('region', { name: 'Từ vựng trong bài (11)' }));
        const cacTu = () => khoi.getAllByRole('listitem').map((x) => x.querySelector('[lang="de"]')?.textContent);
        expect(cacTu()).toEqual(['der See', 'Wort 0', 'Wort 1', 'Wort 2', 'Wort 3', 'Wort 4', 'Wort 5', 'Wort 6', 'Wort 7', 'Wort 8']);
        expect(khoi.queryByText('ein Wort')).toBeNull();
        // Người dùng 30/12 14:29: mở hết từ thì ảnh nhường chỗ (trước đó bị kéo dãn), thu lại thì ảnh trở về
        const anh = () => document.querySelectorAll('.lb-doi img').length;
        expect(anh()).toBe(1);
        fireEvent.click(khoi.getByRole('button', { name: 'Xem cả 11 từ' }));
        expect(anh()).toBe(0);
        fireEvent.click(screen.getByRole('button', { name: 'Thu gọn' }));
        expect(anh()).toBe(1);
        expect(cacTu()).toHaveLength(10);
        fireEvent.click(screen.getByRole('button', { name: 'Xem cả 11 từ' }));
        expect(cacTu()).toHaveLength(11);
        expect(khoi.getByText('ein Wort').getAttribute('lang')).toBe('de');
        fireEvent.click(screen.getByRole('button', { name: 'Đọc bài' }));
        expect(screen.getByRole('heading', { level: 2, name: 'Am See' })).toBeTruthy();
        expect(screen.queryByRole('region', { name: /Từ trong bài/ })).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Làm câu hỏi' }));
        expect(screen.getByRole('region', { name: 'Câu hỏi' })).toBeTruthy();
    });

    it('bảng từ có chỗ tô: chỉ các chỗ đó chạm được ở cả chặng bài đọc lẫn câu hỏi, không tra mạng; lưu rồi mở lại vẫn là đã lưu', async () => {
        const glossary = [
            { de: 'der See', en: 'lake', focus: true },
            { de: 'dabei haben', en: 'mang theo', head: 'dabei haben', mark: { p: 2, at: [[4, 7], [25, 30]], text: 'hat … dabei' }, card: { id: 4, starred: false } },
        ];
        const goi = await mo({ 'GET /api/v1/doc/7': () => ({ json: { data: { ...baiMau, glossary } } }), 'PUT /api/v1/the/4/so-tay': () => ({ json: { data: { starred: true } } }) });
        sang(/^Bài đọc/);
        const nhom = screen.getAllByRole('group', { name: 'Bấm vào một từ trong câu để tra nghĩa.' });
        expect(nhom).toHaveLength(1);
        expect(within(nhom[0]).getAllByRole('button')).toHaveLength(1);
        fireEvent.click(within(nhom[0]).getByRole('button', { name: 'hat … dabei' }));
        fireEvent.click(within(screen.getByRole('region', { name: 'Nghĩa của “dabei haben”' })).getByRole('button', { name: /^Lưu vào sổ tay/ }));
        await waitFor(() => expect(goi.at(-1)?.method).toBe('PUT'));
        sang(/^Câu hỏi/);
        fireEvent.click(screen.getByRole('button', { name: 'hat … dabei' }));
        expect(await within(screen.getByRole('region', { name: 'Nghĩa của “dabei haben”' })).findByRole('button', { name: /^Đã lưu vào sổ tay/ })).toBeTruthy();
        expect(goi.some((g) => g.url.includes('/tra-chu'))).toBe(false);
    });

    it('số câu ở tên chặng chỉ tính câu có chấm, không tính câu tự viết', async () => {
        await mo();
        expect(screen.getByRole('button', { name: `Câu hỏi · ${baiMau.questions.filter((q) => q.type !== 'open').length}` })).toBeTruthy();
    });

    const ghep = (ten: RegExp, value: string) => fireEvent.change(screen.getByRole('combobox', { name: ten }), { target: { value } });
    const lam = { 'POST /api/v1/doc/7/kiem-cau': kiemTheo(ketQua), 'POST /api/v1/doc/7/tra-loi': ketQua };

    it('câu ghép: lựa chọn đã dùng thì khoá ở dòng khác; đủ thì gửi pairs theo thứ tự vế trái; câu mở không gửi', async () => {
        const goi = await mo(lam);
        sang(/^Câu hỏi/);
        await lamCau(chonO('Không có trong bài'), false);
        expect(screen.getByText('No sister is mentioned.')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Câu tiếp' }));

        ghep(/Mia/, 'hat einen Ball');
        expect(nutKiem().disabled).toBe(true);
        const trongTom = () => within(screen.getByRole('combobox', { name: /Tom/ })).getByRole<HTMLOptionElement>('option', { name: 'hat einen Ball' });
        expect(trongTom().disabled).toBe(true);
        ghep(/Mia/, 'wohnt in der Stadt');
        expect(trongTom().disabled).toBe(false);
        await lamCau(() => ghep(/Tom/, 'hat einen Ball'), false);
        expect(screen.getByText('Mia → wohnt in der Stadt')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Câu tiếp' }));

        expect(screen.getByText('Chọn nghĩa hay định nghĩa đúng của từ.')).toBeTruthy();
        expect(screen.getByRole('radio', { name: 'lake' }).closest('label')?.querySelector('[lang="en"]')).toBeTruthy();
        await lamCau(chonO('lake'));
        await screen.findByRole('heading', { name: '2/3 câu đúng' });
        expect(goi.find((g) => g.url.endsWith('/tra-loi'))?.body).toEqual({
            answers: [
                { question_id: 21, choice: 'nicht' },
                { question_id: 22, pairs: ['wohnt in der Stadt', 'hat einen Ball'] },
                { question_id: 23, choice: 'lake' },
            ],
        });
    });

    it('giao diện có bản dịch: câu từ vựng hiện nghĩa đã dịch, gửi chấm vẫn là chữ gốc; ghi chú gắn đúng tiếng', async () => {
        const dich = { ...baiMau, objective: 'Hiểu một ngày ở bên hồ.', questions: [{ ...CAU[2], options_text: ['biển', 'hồ', 'sông', 'đồi'] }] };
        const kq: Tuyen = () => ({ json: { data: { correct: 1, total: 1, saved: true, results: [{ question_id: 23, correct: true, answer: 'lake', evidence: null, note: 'Bài có nói đến hồ.' }] } } });
        const goi = await mo({ 'GET /api/v1/doc/7': () => ({ json: { data: dich } }), 'POST /api/v1/doc/7/kiem-cau': kiemTheo(kq), 'POST /api/v1/doc/7/tra-loi': kq });
        sang(/^Câu hỏi/);
        expect(screen.queryByRole('radio', { name: 'lake' })).toBeNull();
        await lamCau(chonO('hồ'));
        await screen.findByRole('heading', { name: '1/1 câu đúng' });
        expect(goi.find((g) => g.url.endsWith('/tra-loi'))?.body).toEqual({ answers: [{ question_id: 23, choice: 'lake' }] });
    });

    const lamHet = async () => {
        await lamCau(chonO('Không có trong bài'));
        await lamCau(() => {
            ghep(/Mia/, 'wohnt in der Stadt');
            ghep(/Tom/, 'hat einen Ball');
        });
        await lamCau(chonO('lake'));
        await screen.findByRole('heading', { name: '2/3 câu đúng' });
    };

    it('Xem trong bài tô sáng đúng các chữ của câu chứng minh; Làm lại thì bỏ', async () => {
        await mo(lam);
        sang(/^Câu hỏi/);
        await lamHet();
        fireEvent.click(screen.getAllByRole('button', { name: 'Xem trong bài' })[1]);
        await waitFor(() => expect(document.querySelectorAll('[data-sang]').length).toBeGreaterThan(0));
        const chu = [...document.querySelectorAll('button[data-sang]')].map((b) => b.textContent);
        expect(chu).toEqual(['Tom', 'hat', 'einen', 'roten', 'Ball', 'dabei']);

        fireEvent.click(screen.getByRole('button', { name: 'Làm lại' }));
        expect(document.querySelectorAll('[data-sang]').length).toBe(0);
    });

    it('câu mở: bài mẫu chỉ hiện sau khi bấm, có tiêu chí tự kiểm; nằm sau kết quả', async () => {
        await mo(lam);
        sang(/^Câu hỏi/);
        expect(screen.queryByRole('region', { name: 'Câu hỏi mở' })).toBeNull();
        await lamHet();
        const mo2 = screen.getByRole('region', { name: 'Câu hỏi mở' });
        expect(within(mo2).queryByText('Ich fahre Rad.')).toBeNull();
        kiemOGoDuc(within(mo2).getByRole('textbox', { name: 'Câu trả lời của bạn' }));
        fireEvent.change(within(mo2).getByRole('textbox', { name: 'Câu trả lời của bạn' }), { target: { value: 'Ich lese.' } });
        fireEvent.click(within(mo2).getByRole('button', { name: 'Xem bài mẫu' }));
        expect(within(mo2).getByText('Ich fahre Rad.')).toBeTruthy();
        expect(within(mo2).getByText('I cycle.').getAttribute('lang')).toBe('en');
        expect(within(mo2).getByRole('checkbox', { name: 'Aktivität' })).toBeTruthy();
    });
});
