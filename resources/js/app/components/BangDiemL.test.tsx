// Giao diện L, đợt 5f: bảng điểm theo tiêu chí xếp lại trên điện thoại.
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BangDiemL } from './BangDiemL';

const COT: [string, string, string] = ['Tiêu chí', 'Điểm', 'Nhận xét'];

describe('BangDiemL', () => {
    it('tên bảng, ba cột, mỗi dòng một rowheader và hai cell; dòng mo có data-mo; nhận xét rỗng vẫn có ô', () => {
        render(
            <BangDiemL
                nhan="Điểm từng tiêu chí"
                cot={COT}
                dong={[
                    { ma: 'a', ten: 'Mạch lạc', diem: '4/5', nhanXet: 'Tốt.' },
                    { ma: 'b', ten: 'Phát âm', diem: 'chưa chấm', mo: true, nhanXet: '' },
                ]}
            />,
        );
        const bang = screen.getByRole('table', { name: 'Điểm từng tiêu chí' });
        expect(within(bang).getAllByRole('columnheader').map((o) => o.textContent)).toEqual(COT);
        const hang = within(bang).getAllByRole('row');
        expect(hang).toHaveLength(3);
        expect(within(hang[1]).getByRole('rowheader').textContent).toBe('Mạch lạc');
        const o1 = within(hang[1]).getAllByRole('cell');
        expect(o1.map((o) => o.textContent)).toEqual(['4/5', 'Tốt.']);
        expect(o1[0].hasAttribute('data-mo')).toBe(false);
        const o2 = within(hang[2]).getAllByRole('cell');
        expect(o2).toHaveLength(2);
        expect(o2[0].hasAttribute('data-mo')).toBe(true);
        expect(o2[1].textContent).toBe('');
    });

    it('không có dòng nào thì chỉ còn hàng đầu', () => {
        render(<BangDiemL nhan="Điểm" cot={COT} dong={[]} />);
        expect(within(screen.getByRole('table', { name: 'Điểm' })).getAllByRole('row')).toHaveLength(1);
    });
});
