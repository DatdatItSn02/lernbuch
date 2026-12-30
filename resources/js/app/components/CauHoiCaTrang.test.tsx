// 29/12: câu hỏi của bài đọc, bài nghe hiện cả trong một khung trên máy tính; chọn là chấm ngay, làm hết thì tự gửi một lần.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LoiApi } from '../lib/api';
import type { CauHoiDoc, KetQuaCauDoc, TraLoiDoc } from '../lib/doc';
import { CauHoiCaTrang } from './CauHoiCaTrang';

const CAU = [
    { id: 1, kind: 'detail', question: 'Was kauft Anna?', options: ['Brot', 'Milch'] },
    { id: 2, kind: 'detail', type: 'tfn', question: 'Anna ist müde.', options: ['richtig', 'falsch', 'nicht'] },
    { id: 3, kind: 'detail', type: 'gap', question: 'Anna geht in den ___.', options: [] },
] as unknown as CauHoiDoc[];
const DAP: Record<number, string> = { 1: 'Brot', 2: 'falsch', 3: 'Supermarkt' };
const chonCua = (tl: TraLoiDoc) => ('choice' in tl ? tl.choice : undefined);
const chamDung = async (tl: TraLoiDoc) => ({ question_id: tl.question_id, correct: chonCua(tl) === DAP[tl.question_id], answer: DAP[tl.question_id], evidence: null }) as unknown as KetQuaCauDoc;

function mo(doi: { kiem?: (tl: TraLoiDoc) => Promise<KetQuaCauDoc>; nop?: () => Promise<never> } = {}, cauHoi = CAU) {
    const kiem = vi.fn(doi.kiem ?? chamDung);
    const nop = vi.fn(doi.nop ?? (async (ds: TraLoiDoc[]) => ({ correct: ds.filter((x) => chonCua(x) === DAP[x.question_id]).length, total: ds.length, results: [] })));
    const khiGo = vi.fn();
    const khiNop = vi.fn();
    render(<CauHoiCaTrang cauHoi={cauHoi} lanTruoc={null} kiem={kiem} nop={nop as never} khiGo={khiGo} khiNop={khiNop} />);
    return { kiem, nop, khiGo, khiNop };
}
const cau = (i: number) => within(screen.getAllByRole('listitem').filter((x) => x.parentElement?.tagName === 'OL')[i]);
const lamHet = async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Brot' }));
    await waitFor(() => expect(cau(0).getByText('Đúng')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Đúng' }));
    await waitFor(() => expect(cau(1).getByText('Chưa đúng')).toBeTruthy());
    const o = screen.getByRole('textbox');
    fireEvent.change(o, { target: { value: 'Supermarkt' } });
    fireEvent.submit(o.closest('form')!);
};

describe('CauHoiCaTrang', () => {
    it('mọi câu thấy cùng lúc; chọn là chấm và khoá câu đó; làm hết thì gửi một lần, hiện điểm, Làm lại thì về đầu', async () => {
        const { kiem, nop, khiNop } = mo();
        for (const q of CAU) expect(screen.getByRole('heading', { level: 3, name: q.question })).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Milch' }));
        await waitFor(() => expect(cau(0).getByText('Chưa đúng')).toBeTruthy());
        // Đáp án đúng được tô, câu đã chấm không chọn lại được
        expect(screen.getByRole('button', { name: 'Brot' }).dataset.lc).toBe('dung');
        expect(screen.getByRole('button', { name: 'Milch' }).dataset.lc).toBe('sai');
        fireEvent.click(screen.getByRole('button', { name: 'Brot' }));
        expect(kiem).toHaveBeenCalledTimes(1);
        expect(nop).not.toHaveBeenCalled();

        fireEvent.click(screen.getByRole('button', { name: 'Sai' }));
        await waitFor(() => expect(cau(1).getByText('Đúng', { selector: '.sr-only' })).toBeTruthy());
        const o = screen.getByRole('textbox');
        expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Kiểm tra' }).disabled).toBe(true);
        fireEvent.change(o, { target: { value: 'Supermarkt' } });
        fireEvent.submit(o.closest('form')!);
        const h = await screen.findByRole('heading', { level: 2, name: /^2\/3/ });
        expect(nop).toHaveBeenCalledTimes(1);
        expect(nop).toHaveBeenCalledWith([{ question_id: 1, choice: 'Milch' }, { question_id: 2, choice: 'falsch' }, { question_id: 3, choice: 'Supermarkt' }]);
        expect(khiNop).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(document.activeElement).toBe(h));

        fireEvent.click(screen.getByRole('button', { name: 'Làm lại' }));
        expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Milch' }).disabled).toBe(false);
        expect(screen.getByRole<HTMLInputElement>('textbox').value).toBe('');
    });

    it('câu xếp thứ tự và câu ghép: gửi đúng dạng; ghép chưa đủ thì nút tắt', async () => {
        const { kiem } = mo({}, [
            { id: 4, kind: 'detail', type: 'order', question: 'Ordnen Sie.', options: ['A.', 'B.'] },
            { id: 5, kind: 'detail', type: 'match', question: 'Was passt?', left: ['Mia', 'Tom'], options: ['x', 'y'] },
        ] as unknown as CauHoiDoc[]);
        fireEvent.click(cau(0).getAllByRole('button').find((b) => /xuống/i.test(b.getAttribute('aria-label') ?? '') && !(b as HTMLButtonElement).disabled)!);
        fireEvent.click(cau(0).getByRole('button', { name: 'Kiểm tra' }));
        await waitFor(() => expect(kiem).toHaveBeenCalledWith({ question_id: 4, order: ['B.', 'A.'] }));
        // 30/12: câu ghép, xếp thứ tự đứng một mình một trang
        expect(screen.queryByRole('combobox')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Các câu sau' }));
        const nut = screen.getAllByRole<HTMLButtonElement>('button', { name: 'Kiểm tra' }).at(-1)!;
        fireEvent.change(screen.getByRole('combobox', { name: /Mia/ }), { target: { value: 'y' } });
        expect(nut.disabled).toBe(true);
        fireEvent.change(screen.getByRole('combobox', { name: /Tom/ }), { target: { value: 'x' } });
        fireEvent.click(nut);
        await waitFor(() => expect(kiem).toHaveBeenCalledWith({ question_id: 5, pairs: ['y', 'x'] }));
    });

    it('chấm hỏng: báo lỗi, câu vẫn làm lại được; bài đã gỡ (404) thì báo cho màn', async () => {
        let lan = 0;
        const { khiGo } = mo({
            kiem: (tl) => {
                lan++;
                if (lan === 1) return Promise.reject(new TypeError('Failed to fetch'));
                if (lan === 2) return chamDung(tl);
                return Promise.reject(new LoiApi(404, { message: '' } as never));
            },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Brot' }));
        expect(await screen.findByRole('alert')).toBeTruthy();
        await waitFor(() => expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Brot' }).disabled).toBe(false));
        fireEvent.click(screen.getByRole('button', { name: 'Brot' }));
        await waitFor(() => expect(cau(0).getByText('Đúng')).toBeTruthy());
        expect(screen.queryByRole('alert')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Sai' }));
        await waitFor(() => expect(khiGo).toHaveBeenCalledTimes(1));
    });

    it('lưu điểm hỏng: giữ mọi câu đã chấm, có nút Gửi lại', async () => {
        let lan = 0;
        const { nop } = mo({
            nop: (async () => {
                if (++lan === 1) throw new TypeError('Failed to fetch');
                return { correct: 2, total: 3, results: [] };
            }) as never,
        });
        await lamHet();
        const bao = await screen.findByRole('alert');
        expect(screen.queryByRole('heading', { level: 2, name: /^2\/3/ })).toBeNull();
        fireEvent.click(within(bao).getByRole('button'));
        expect(await screen.findByRole('heading', { level: 2, name: /^2\/3/ })).toBeTruthy();
        expect(nop).toHaveBeenCalledTimes(2);
    });

    it('30/12: mỗi trang ba câu, tự bấm qua trang; câu đã làm giữ nguyên khi lật lại; xong thì bấm số câu sai là về trang của câu đó', async () => {
        const bay = Array.from({ length: 7 }, (_, i) => ({ id: 30 + i, kind: 'detail', question: `Frage ${i + 1}?`, options: ['a', 'b'] })) as unknown as CauHoiDoc[];
        mo({ kiem: (tl) => Promise.resolve({ question_id: tl.question_id, correct: tl.question_id !== 34, answer: 'a', evidence: null }) as never, nop: (async () => ({ correct: 6, total: 7, results: [] })) as never }, bay);
        const thay = () => screen.getAllByRole('heading', { level: 3 }).map((x) => x.textContent);
        const lam3 = async () => {
            for (const b of screen.getAllByRole('button', { name: 'a' })) fireEvent.click(b);
            await waitFor(() => expect(screen.getAllByRole<HTMLButtonElement>('button', { name: 'a' }).every((b) => b.disabled)).toBe(true));
        };
        expect(thay()).toEqual(['Frage 1?', 'Frage 2?', 'Frage 3?']);
        expect(screen.getByText('Câu 1–3 trên 7')).toBeTruthy();
        expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Các câu trước' }).disabled).toBe(true);
        await lam3();
        fireEvent.click(screen.getByRole('button', { name: 'Các câu sau' }));
        expect(thay()).toEqual(['Frage 4?', 'Frage 5?', 'Frage 6?']);
        fireEvent.click(screen.getByRole('button', { name: 'Các câu trước' }));
        expect(screen.getAllByRole<HTMLButtonElement>('button', { name: 'a' }).every((b) => b.disabled)).toBe(true);
        fireEvent.click(screen.getByRole('button', { name: 'Các câu sau' }));
        await lam3();
        fireEvent.click(screen.getByRole('button', { name: 'Các câu sau' }));
        fireEvent.click(screen.getByRole('button', { name: 'a' }));
        // Câu cuối vẫn đứng trên màn với dấu đúng, không tự nhảy sang kết quả
        const xem = await screen.findByRole('button', { name: 'Xem kết quả' });
        expect(thay()).toEqual(['Frage 7?']);
        fireEvent.click(xem);
        fireEvent.click(await screen.findByRole('button', { name: 'Câu 5/7' }));
        expect(thay()).toEqual(['Frage 4?', 'Frage 5?', 'Frage 6?']);
    });
});
