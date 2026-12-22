import { fireEvent, screen } from '@testing-library/react';
import type { Tuyen } from './fakeApi';

/** Đợt 18c: máy chủ giả của kiem-cau, lấy kết quả từng câu trong thân của tra-loi. */
export const kiemTheo =
    (ketQua: Tuyen): Tuyen =>
    (body, url) => {
        const ds = (ketQua(body, url).json as { data: { results: { question_id: number }[] } }).data.results;
        return { json: { data: ds.find((r) => r.question_id === (body as { question_id: number }).question_id) } };
    };

export const nutKiem = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Kiểm tra' });

/** Trả lời câu đang hiện bằng viec, chấm, rồi sang câu sau (câu cuối: xem kết quả). */
export async function lamCau(viec: () => void, sang = true) {
    viec();
    fireEvent.click(nutKiem());
    const tiep = await screen.findByRole('button', { name: /^(Câu tiếp|Xem kết quả)$/ });
    if (sang) fireEvent.click(tiep);
}

export const chonO = (ten: string) => () => {
    fireEvent.click(screen.getByRole('radio', { name: ten }));
};

/** Đợt 20: trong đề luyện không chấm từng câu; bấm Câu tiếp, câu cuối là Nộp phần này. */
export async function lamCauThi(viec: () => void) {
    viec();
    fireEvent.click(await screen.findByRole('button', { name: /^(Câu tiếp|Nộp phần này)$/ }));
}
