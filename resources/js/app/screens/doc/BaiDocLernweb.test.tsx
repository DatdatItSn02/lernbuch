// Đức–Anh đợt 4: bài đọc nhập (mục tiêu, tiêu đề phụ, bảng từ), câu ghép, câu từ vựng, câu mở, "Xem trong bài". Dữ liệu tự viết.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { kiemOGoDuc } from '../../../test/goDuc';
import { describe, expect, it } from 'vitest';
import type { Tuyen } from '../../../test/fakeApi';
import { giaNoiDung } from '../../../test/noiDungGia';
import { renderApp } from '../../../test/render';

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

describe('Bài đọc nhập (Đức–Anh đợt 4)', () => {
    it('mục tiêu, số phút, tiêu đề phụ thành h2, bảng từ đóng sẵn có từ trọng tâm in đậm', async () => {
        await mo();
        expect(screen.getByText('Understand a day at the lake.').getAttribute('lang')).toBe('en');
        expect(screen.getByText(/khoảng 30 phút/)).toBeTruthy();
        expect(screen.getByRole('heading', { level: 2, name: 'Am See' })).toBeTruthy();
        const bang = screen.getByText('Từ của bài (2)').closest('details');
        expect(bang?.open).toBe(false);
        expect(within(bang as HTMLElement).getByText('der See').className).toContain('font-bold');
        expect(within(bang as HTMLElement).getByText('jemanden sehen')).toBeTruthy();
    });

    it('câu ghép: chọn trùng thì nhắc và chưa nộp được; đủ thì gửi pairs theo thứ tự vế trái; câu mở không gửi', async () => {
        const goi = await mo({ 'POST /api/v1/doc/7/tra-loi': ketQua });
        const nop = screen.getByRole('button', { name: 'Nộp bài' });
        expect(screen.getByText('Còn 3 câu chưa trả lời')).toBeTruthy();
        expect(screen.getByRole('heading', { level: 3, name: 'Từ của bài' })).toBeTruthy();
        expect(screen.getByRole('radio', { name: 'lake' }).closest('label')?.querySelector('[lang="en"]')).toBeTruthy();

        fireEvent.click(screen.getByRole('radio', { name: 'Không có trong bài' }));
        fireEvent.click(screen.getByRole('radio', { name: 'lake' }));
        fireEvent.change(screen.getByRole('combobox', { name: /Mia/ }), { target: { value: 'hat einen Ball' } });
        fireEvent.change(screen.getByRole('combobox', { name: /Tom/ }), { target: { value: 'hat einen Ball' } });
        expect(screen.getByText('Mỗi lựa chọn chỉ dùng một lần.')).toBeTruthy();
        expect((nop as HTMLButtonElement).disabled).toBe(true);

        fireEvent.change(screen.getByRole('combobox', { name: /Mia/ }), { target: { value: 'wohnt in der Stadt' } });
        expect((nop as HTMLButtonElement).disabled).toBe(false);
        fireEvent.click(nop);

        expect(await screen.findByText('No sister is mentioned.')).toBeTruthy();
        const gui = goi.find((g) => g.method === 'POST')?.body as { answers: unknown[] };
        expect(gui.answers).toEqual([
            { question_id: 21, choice: 'nicht' },
            { question_id: 22, pairs: ['wohnt in der Stadt', 'hat einen Ball'] },
            { question_id: 23, choice: 'lake' },
        ]);
        expect(screen.getByText('Mia → wohnt in der Stadt')).toBeTruthy();
    });

    it('Xem trong bài tô sáng đúng các chữ của câu chứng minh; Làm lại thì bỏ', async () => {
        await mo({ 'POST /api/v1/doc/7/tra-loi': ketQua });
        fireEvent.click(screen.getByRole('radio', { name: 'Không có trong bài' }));
        fireEvent.click(screen.getByRole('radio', { name: 'lake' }));
        fireEvent.change(screen.getByRole('combobox', { name: /Mia/ }), { target: { value: 'wohnt in der Stadt' } });
        fireEvent.change(screen.getByRole('combobox', { name: /Tom/ }), { target: { value: 'hat einen Ball' } });
        fireEvent.click(screen.getByRole('button', { name: 'Nộp bài' }));
        await screen.findByText('No sister is mentioned.');

        fireEvent.click(screen.getAllByRole('button', { name: 'Xem trong bài' })[1]);
        await waitFor(() => expect(document.querySelectorAll('[data-sang]').length).toBeGreaterThan(0));
        const chu = [...document.querySelectorAll('button[data-sang]')].map((b) => b.textContent);
        expect(chu).toEqual(['Tom', 'hat', 'einen', 'roten', 'Ball', 'dabei']);

        fireEvent.click(screen.getByRole('button', { name: 'Làm lại' }));
        expect(document.querySelectorAll('[data-sang]').length).toBe(0);
    });

    it('câu mở: bài mẫu chỉ hiện sau khi bấm, có tiêu chí tự kiểm', async () => {
        await mo();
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
