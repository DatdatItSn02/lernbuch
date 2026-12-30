// 29/12: khung đề và chỗ làm của Viết, Nói; bảng âm và bảng chữ cái thành lưới ô nghe.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DeBai, deGon } from './KhungLam';
import { capCuaBang, tachTu } from './nguPhap/LuoiNghe';

describe('deGon, DeBai', () => {
    it('đề kể lại đúng các ý thì bỏ phần kể, vì mỗi ý đã là một ô', () => {
        expect(deGon('Schreiben Sie ihm: gratulieren; zusagen. Schreiben Sie 30 Wörter.', ['gratulieren', 'zusagen'])).toBe('Schreiben Sie ihm:\nSchreiben Sie 30 Wörter.'.replace(':\n', ': \n'));
    });
    it('đề không kể ý, hay không có ý nào, thì giữ nguyên', () => {
        expect(deGon('Schreiben Sie.', ['a', 'b'])).toBe('Schreiben Sie.');
        expect(deGon('Schreiben Sie.', [])).toBe('Schreiben Sie.');
    });
    it('chạm một ý thì đánh dấu, chạm lại thì bỏ', () => {
        render(<DeBai de="Schreiben Sie." y={['Warum?', 'Wann?']} nhanY="Các ý" />);
        const y = screen.getAllByRole('button');
        fireEvent.click(y[1]);
        expect(y.map((x) => x.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
        fireEvent.click(y[1]);
        expect(y[1].getAttribute('aria-pressed')).toBe('false');
    });
});

describe('capCuaBang, tachTu', () => {
    it('bảng cặp: đọc hết cột này tới cột sau, chữ riêng của tiếng Đức xuống cuối, bỏ ô trống', () => {
        const b = { dau: ['Letter', 'Name', 'Letter', 'Name'], hang: [['A', 'ah', 'C', 'tseh'], ['ß', 'Eszett', 'D', 'deh'], ['B', 'beh', '', '']] };
        expect(capCuaBang(b)?.cap.map((x) => x[0])).toEqual(['A', 'B', 'C', 'D', 'ß']);
    });
    it('bảng thường, bảng không có đầu, số cột lẻ thì null', () => {
        expect(capCuaBang({ dau: ['Letter', 'Name'], hang: [] })).toBeNull();
        expect(capCuaBang({ dau: null as never, hang: [] })).toBeNull();
        expect(capCuaBang({ dau: ['a', 'b', 'a', 'c'], hang: [] })).toBeNull();
        expect(capCuaBang({ dau: ['a', 'b', 'a'], hang: [] })).toBeNull();
    });
    it('tách ví dụ, không cắt dấu phẩy trong ngoặc', () => {
        expect(tachTu('Tag, Name (m., Pl.) · Mann')).toEqual(['Tag', 'Name (m., Pl.)', 'Mann']);
        expect(tachTu('')).toEqual([]);
    });
});

describe('deGon: đề không nêu lại các ý đã có ô đánh dấu', () => {
    const Y = ['Erklären Sie den Fehler.', 'Nennen Sie den vereinbarten Preis.'];

    it('bỏ dòng gạch đầu dòng trùng ý (khác dấu gạch, dấu câu vẫn nhận ra)', () => {
        expect(deGon('Schreiben Sie an das Sekretariat.\n– Erklären Sie den Fehler.\n- Nennen Sie den vereinbarten Preis\nSchreiben Sie 30–40 Wörter.', Y)).toBe('Schreiben Sie an das Sekretariat.\nSchreiben Sie 30–40 Wörter.');
    });

    it('dòng không trùng, câu không có gạch đầu dòng, đề không có ý: giữ nguyên', () => {
        expect(deGon('– Schreiben Sie einen Gruß.\nErklären Sie den Fehler.', Y)).toBe('– Schreiben Sie einen Gruß.\nErklären Sie den Fehler.');
        expect(deGon('– Erklären Sie den Fehler.', [])).toBe('– Erklären Sie den Fehler.');
        expect(deGon('', Y)).toBe('');
    });

    it('ý liệt kê bằng chấm phẩy vẫn bỏ như trước', () => {
        expect(deGon('Schreiben Sie ihm: gratulieren; zusagen. 30 Wörter.', ['gratulieren', 'zusagen'])).toBe('Schreiben Sie ihm: \n30 Wörter.'.trim());
    });
});
