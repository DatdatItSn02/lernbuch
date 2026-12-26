import 'fake-indexeddb/auto';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { giaApi, type Tuyen } from '../../../test/fakeApi';
import { phienMau, theHoc } from '../../../test/noiDungGia';
import { renderApp } from '../../../test/render';
import { datLaiChoTest } from '../../lib/hangCho';
import type { DapAnNhieu, PhienHoc, TheHoc } from '../../lib/hoc';

// Giao diện L, đợt 4b: sáu chế độ luyện dùng khung thẻ L, đáp án có dạng từ mỗi dòng (docs/viec-giao-dien-l-dot-4b.md 1.7).
const key = (k: string) => fireEvent.keyDown(window, { key: k });
const nhan: Tuyen = (body) => {
    const n = (body as { reviews: unknown[] }).reviews.length;
    return { json: { data: { received: n, duplicates: 0, skipped: [], coins: 5 * n, too_fast: 0, cards: [], today: { reviewed: n, goal: 20, coins: 5 * n, streak: 1 } } } };
};
const nhieu = (id: number, front: string, vi: string): DapAnNhieu => ({ id, front, article: null, word: front, gender: null, meanings: { vi } });
const coNhieu = (c: TheHoc): TheHoc => ({ ...c, options: [nhieu(90, 'eins', 'số một'), nhieu(91, 'zwei', 'số hai'), nhieu(92, 'drei', 'số ba'), nhieu(93, 'vier', 'số bốn')] });

function mo(path: string, phien: PhienHoc) {
    giaApi({
        'POST /api/v1/hoc/phien': () => ({ status: 201, json: { data: phien } }),
        'POST /api/v1/hoc/luot-cham': nhan,
        'GET /api/v1/hoc/con-lai': () => ({ json: { data: { review: 0, new: 0 } } }),
    });
    renderApp(path);
}

beforeEach(async () => {
    document.documentElement.dataset.skin = 'l';
    await datLaiChoTest();
});

afterEach(async () => {
    delete document.documentElement.dataset.skin;
    await datLaiChoTest();
});

describe('Chế độ luyện ở giao diện L', () => {
    it('Quiz: khung thẻ L, h1 là câu hỏi, phím 1–4 chọn, đáp án có dạng từ mỗi dòng', async () => {
        mo('/hoc?che-do=quiz', phienMau([coNhieu(theHoc(10))], { mode: 'quiz' }));
        const nhom = await screen.findByRole('group', { name: 'Các đáp án' });
        expect(document.querySelector('[data-the-l]')).toBeTruthy();
        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Chọn nghĩa đúng');
        key(String(within(nhom).getAllByRole('button').findIndex((b) => b.textContent?.includes('con số')) + 1));
        const ds = document.querySelector('[data-dang-tung-dong]');
        expect(ds?.textContent).toBe('Số nhiều: die Zahlen');
    });

    it('Typing: h1 là câu hỏi, có ô nhập', async () => {
        mo('/hoc?che-do=typing', phienMau([theHoc(10)], { mode: 'typing' }));
        expect(await screen.findByRole('textbox', { name: 'Câu trả lời' })).toBeTruthy();
        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Gõ từ tiếng Đức');
        expect(document.querySelector('[data-the-l]')).toBeTruthy();
    });

    // Đợt 27i: đáp án không viết lại thứ đã có trong đề
    it('Typing: trả lời xong thì đáp án có nút nghe từ, không lặp lại nghĩa đã là đề bài; ô gõ và khối báo cùng nói đúng', async () => {
        mo('/hoc?che-do=typing', phienMau([theHoc(10)], { mode: 'typing' }));
        const o = await screen.findByRole('textbox', { name: 'Câu trả lời' });
        fireEvent.change(o, { target: { value: 'die Zahl' } });
        fireEvent.keyDown(o, { key: 'Enter' });
        expect(screen.getAllByRole('status').some((x) => x.textContent === 'Đúng')).toBe(true);
        expect(screen.getAllByText('con số')).toHaveLength(1);
        expect(screen.getAllByRole('button', { name: 'Nghe' })).toHaveLength(1);
        expect(o.className).toContain('border-success-ink');
    });

    // Hoàn thiện A1, A2 chặng 3: gõ sai mạo từ thì mẹo giống từ hiện ngay ở đáp án
    it('Typing: mẹo giống từ không hiện lúc đang gõ, hiện sau khi trả lời', async () => {
        mo('/hoc?che-do=typing', phienMau([{ ...theHoc(10), gender_tip: { kind: 'ending', ending: '-e' } }], { mode: 'typing' }));
        const o = await screen.findByRole('textbox', { name: 'Câu trả lời' });
        expect(document.querySelector('[data-meo-giong]')).toBeNull();
        fireEvent.change(o, { target: { value: 'der Zahl' } });
        fireEvent.keyDown(o, { key: 'Enter' });
        expect(screen.getAllByRole('status').some((x) => x.textContent?.startsWith('Sai mạo từ'))).toBe(true);
        expect(document.querySelector('[data-meo-giong]')?.textContent).toBe('Mẹo: Đuôi -e: phần lớn là die.');
    });

    it('Đặt câu: đề là bản dịch của câu; câu chưa có bản dịch thì đề là nghĩa của từ', async () => {
        const cau = (translations: object) => ({ sentence: 'Die Zahl ist groß.', translations });
        mo('/hoc?che-do=sentence', phienMau([{ ...theHoc(10), example: cau({ vi: 'Con số này lớn.' }) }, { ...theHoc(8), example: cau({}) }], { mode: 'sentence' }));
        expect(await screen.findByText('Con số này lớn.')).toBeTruthy();
        expect(screen.queryByText('con số')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Xem đáp án' }));
        // Bỏ cuộc: đáp án mới nói nghĩa của từ
        expect(screen.getByText('con số')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: /^Tiếp/ }));
        expect(screen.getByText('trả tiền')).toBeTruthy();
    });
});
