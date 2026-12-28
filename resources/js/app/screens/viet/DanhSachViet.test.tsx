// G5 tuần 6, mục tự kiểm 9: danh sách đề viết.
import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { tenKieu } from './DanhSachViet';
import { giaNoiDung } from '../../../test/noiDungGia';
import { renderApp } from '../../../test/render';

const de = (id: number, title: string, doi = {}) => ({ id, title, level: 'A1', min_words: 30, attempts: 0, last: null, ...doi });
const ds = (data: unknown[]) => () => ({ json: { data } });

describe('Bài viết: danh sách', () => {
    it('đề đã nộp có điểm và dấu tích, đề chưa nộp thì không; tên tiếng Đức dẫn tới đề; cấp, số từ, số lần nộp cho trình đọc', async () => {
        giaNoiDung({
            'GET /api/v1/viet': ds([
                de(1, 'Meine Wohnung', { min_words: 1, attempts: 2, last: { score: 12, max: 20 } }),
                de(2, 'E-Mail: Einladung'),
                de(3, 'Anmeldung', { kind: 'form', locked: true }),
            ]),
        });
        renderApp('/viet');
        expect(await screen.findByRole('heading', { level: 1, name: 'Bài viết' })).toBeTruthy();
        const a = await screen.findByRole('link', { name: 'Meine Wohnung, A1 · Khoảng 1 từ, 2 lần nộp · gần nhất 12/20' });
        expect(a.getAttribute('href')).toBe('/viet/1');
        expect(within(a).getByText('Meine Wohnung').getAttribute('lang')).toBe('de');
        expect(a.closest('li')!.querySelector('[data-ket-qua]')?.textContent).toBe('12/20');
        const b = screen.getByRole('link', { name: 'E-Mail: Einladung, A1 · Khoảng 30 từ' });
        expect(b.closest('li')!.querySelector('[data-ket-qua]')).toBeNull();
        expect(screen.getByRole('link', { name: 'Anmeldung, A1 · Điền biểu mẫu, Thuộc gói Premium' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Viết bài này: E-Mail: Einladung' }).getAttribute('href')).toBe('/viet/2');
    });

    it('mở sẵn trình độ đang học; đổi cấp trong phiếu', async () => {
        giaNoiDung({ 'GET /api/v1/viet': () => ({ json: { data: [de(1, 'Eins'), de(2, 'Zwei', { level: 'A2' })], meta: { current: { level: 2, chapter: 'K13' } } } }) });
        renderApp('/viet');
        const vung = await screen.findByRole('region', { name: 'Bài viết' });
        expect([...vung.querySelectorAll('a [lang="de"]')].map((x) => x.textContent)).toEqual(['Zwei']);
        fireEvent.click(screen.getByRole('button', { name: 'A2, đổi trình độ' }));
        fireEvent.click(within(screen.getByRole('dialog', { name: 'Trình độ' })).getByRole('button', { name: /^A1/ }));
        expect([...vung.querySelectorAll('a [lang="de"]')].map((x) => x.textContent)).toEqual(['Eins']);
    });

    it('mỗi đề là một dòng cho biết phải viết gì; chia nhóm theo việc phải làm; đề chưa nộp ghi số từ, đã nộp thì ghi điểm', async () => {
        giaNoiDung({
            'GET /api/v1/viet': ds([
                de(1, 'Anmeldung', { kind: 'form', preview: ['Vorname', 'Wohnort', 'Kurs', 'Datum'], last: { score: 4, max: 5 }, attempts: 1 }),
                de(2, 'Bibliothek', { kind: 'form', preview: ['Vorname', 'Wohnort', 'Kurs', 'Datum'] }),
                de(3, 'Einladung', { kind: 'free', min_words: 80, preview: ['gratulieren', 'zusagen'] }),
                de(4, 'Umwelt', { kind: 'rewrite', preview: ['Es regnet.', 'Regen'] }),
            ]),
        });
        renderApp('/viet');
        const vung = await screen.findByRole('region', { name: 'Bài viết' });
        expect(within(vung).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Điền biểu mẫu', 'Thư và bài luận', 'Viết lại câu']);
        const dong = (id: number) => vung.querySelector<HTMLElement>(`a[href="/viet/${id}"]`)!;
        const y = (id: number) => dong(id).querySelector<HTMLElement>('[data-y]');
        expect([1, 2, 3, 4].map((id) => y(id)?.textContent)).toEqual(['Vorname, Wohnort, Kurs, Datum', 'Vorname, Wohnort, Kurs, Datum', 'gratulieren, zusagen', 'Es regnet.']);
        // Dòng phụ chỉ để nhìn, tên đọc của link đã có kiểu và độ dài; cắt bằng dấu ba chấm chứ không tràn
        expect(y(2)?.getAttribute('aria-hidden')).toBe('true');
        expect(y(2)?.className).toContain('truncate');
        expect(dong(3).textContent).toContain('Khoảng 80 từ');
        expect(within(dong(1)).queryByText('Điền biểu mẫu')).toBeNull();
        expect(dong(1).querySelector('[data-ket-qua]')?.textContent).toBe('4/5');
        // Khối đầu: đề đầu tiên chưa viết, đủ mọi ô và đọc được
        const dau = document.querySelector<HTMLElement>('[data-khoi-tiep]')!;
        expect(within(dau).getByRole('heading', { level: 2, name: 'Bibliothek' })).toBeTruthy();
        expect([...dau.querySelectorAll('[data-goi-y] li')].map((x) => x.textContent)).toEqual(['Vorname', 'Wohnort', 'Kurs', 'Datum']);
    });

    it('điểm từ 60% có dấu tích xanh; điểm thấp chỉ có số, không tích', async () => {
        giaNoiDung({ 'GET /api/v1/viet': ds([de(1, 'Null', { attempts: 1, last: { score: 0, max: 5 } }), de(2, 'Sát', { attempts: 1, last: { score: 3, max: 5 } }), de(3, 'Chưa')]) });
        renderApp('/viet');
        const vung = await screen.findByRole('region', { name: 'Bài viết' });
        const o = (id: number) => vung.querySelector<HTMLElement>(`a[href="/viet/${id}"] [data-ket-qua]`);
        expect([o(1)?.dataset.ketQua, o(1)?.textContent, o(1)?.parentElement?.querySelector('svg')]).toEqual(['thap', '0/5', null]);
        expect(o(2)?.dataset.ketQua).toBe('dat');
        expect(o(2)?.parentElement?.querySelector('svg')).toBeTruthy();
        expect(o(3)).toBeNull();
    });

    it('chưa có đề thì có câu báo', async () => {
        giaNoiDung({ 'GET /api/v1/viet': ds([]) });
        renderApp('/viet');
        expect(await screen.findByText('Chưa có đề viết nào.')).toBeTruthy();
    });
});

describe('kiểu của đề (Đức–Anh đợt 5)', () => {
    it('đề tự do nói khoảng số từ; biểu mẫu và viết lại câu nói tên kiểu', () => {
        expect(tenKieu({ min_words: 60, max_words: 80, kind: 'free' })).toBe('60–80 từ');
        expect(tenKieu({ min_words: 60, kind: 'form' })).toBe('Điền biểu mẫu');
        expect(tenKieu({ min_words: 60, kind: 'rewrite' })).toBe('Viết lại câu');
    });
});
