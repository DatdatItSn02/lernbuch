import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { KetQuaDich } from '../../lib/ai';
import { META, SAN_SANG } from '../../../test/aiGia';
import { giaApi, toiMau, type Tuyen } from '../../../test/fakeApi';
import { renderAppCoTaiKhoan } from '../../../test/render';

// Mục tự kiểm 19 (trình đọc màn hình): lúc chờ AI có dòng trạng thái (role="status"), kết quả về nằm trong vùng đọc lên
// (aria-live="polite"), lỗi nằm trong role="alert". Trình đọc màn hình đọc ba thứ này mà người dùng không phải tìm.

const DICH: KetQuaDich = { translation: 'Ich möchte einen Tisch reservieren.', literal: '', words: [], grammar: '', natural: '' };

function mo(dich: Tuyen) {
    giaApi({
        'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai: SAN_SANG }) } }),
        'GET /api/v1/ai/tro-chuyen': () => ({ json: { data: [] } }),
        'GET /api/v1/ai/bai-hoc': () => ({ json: { data: [] } }),
        'POST /api/v1/ai/dich': dich,
    });
    renderAppCoTaiKhoan('/hoi-ai');
}

async function guiDich() {
    fireEvent.change(await screen.findByLabelText('Câu cần dịch'), { target: { value: 'Tôi muốn đặt bàn.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Dịch' }));
}

describe('Hỏi AI đọc lên cho trình đọc màn hình', () => {
    it('lúc chờ: dòng "AI đang trả lời…" có role="status"', async () => {
        mo(() => ({ json: { data: DICH, meta: META } }));
        await guiDich();
        expect(screen.getAllByRole('status').some((e) => e.textContent === 'AI đang trả lời…')).toBe(true);
        await screen.findByText(DICH.translation);
        expect(screen.queryByText('AI đang trả lời…')).toBeNull();
    });

    it('kết quả về nằm trong vùng aria-live="polite"', async () => {
        mo(() => ({ json: { data: DICH, meta: META } }));
        await guiDich();
        const kq = await screen.findByText(DICH.translation);
        expect(kq.closest('[aria-live="polite"]')).not.toBeNull();
    });

    it('máy chủ trả 503: câu lỗi nằm trong role="alert", không có kết quả', async () => {
        mo(() => ({ status: 503, json: { code: 'ai_qua_tai', message: 'AI đang quá tải. Bạn thử lại sau ít phút nhé.' } }));
        await guiDich();
        const loi = await screen.findByRole('alert');
        expect(loi.textContent).toContain('AI đang quá tải. Bạn thử lại sau ít phút nhé.');
        expect(screen.queryByText(DICH.translation)).toBeNull();
    });
});
