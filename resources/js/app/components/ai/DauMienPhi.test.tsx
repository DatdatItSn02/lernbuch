import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ChuThichMienPhi, DauMienPhi, moTaMienPhi } from './DauMienPhi';

const LienKet = ({ the }: { the: { ai_explained?: true } }) => (
    <a href="/tu/1" aria-describedby={moTaMienPhi(the, 'ai', 'nghia')}>
        das Brot
        <DauMienPhi the={the} id="ai" />
        <i id="nghia" hidden>
            bánh mì
        </i>
    </a>
);

// Dấu AI ở danh sách từ (02/01/2027, docs/viec-giao-dien-ai-mien-phi.md việc 3)
describe('Dấu AI phân tích miễn phí', () => {
    it('chỉ từ đã có bài mới có dấu; tên liên kết vẫn chỉ là từ, dấu đọc ở phần mô tả', () => {
        const { rerender, container } = render(<LienKet the={{}} />);
        expect(container.querySelector('[data-dau-ai]')).toBeNull();
        expect(screen.getByRole('link', { name: 'das Brot', description: 'bánh mì' })).toBeTruthy();
        rerender(<LienKet the={{ ai_explained: true }} />);
        // Thư viện test không đọc aria-label ở phần mô tả; trình duyệt thật đọc được (tests/e2e/ai.spec.ts kiểm)
        expect(screen.getByRole('link', { name: 'das Brot' }).getAttribute('aria-describedby')).toBe('nghia ai');
        expect(container.querySelector('#ai')?.getAttribute('aria-label')).toBe('AI phân tích miễn phí');
        expect(moTaMienPhi({}, 'ai')).toBeUndefined();
    });

    it('dòng chú thích chỉ hiện khi danh sách có ít nhất một từ như vậy', () => {
        const { rerender, container } = render(<ChuThichMienPhi ds={[]} />);
        expect(container.innerHTML).toBe('');
        rerender(<ChuThichMienPhi ds={[{}, {}]} />);
        expect(container.innerHTML).toBe('');
        rerender(<ChuThichMienPhi ds={[{}, { ai_explained: true }]} />);
        expect(container.textContent).toBe('Từ có dấu này: AI phân tích miễn phí');
    });
});
