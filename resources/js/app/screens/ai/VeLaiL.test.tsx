// Giao diện L, đợt 5f: đường quay lại ở màn một cuộc trò chuyện và một bài học AI dùng mũi tên biểu tượng.
import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { BaiHocDaLuu, CuocTroChuyen, NoiDungBaiHoc } from '../../lib/ai';
import { SAN_SANG } from '../../../test/aiGia';
import { giaApi, toiMau } from '../../../test/fakeApi';
import { renderAppCoTaiKhoan } from '../../../test/render';

const MA = '01JDTESTCUOC00000000000000';
const CUOC: CuocTroChuyen = { id: MA, scenario: 'restaurant', level: 'A1', title: null, message_count: 0, last_message_at: null, created_at: 1764201600 };
const BAI: NoiDungBaiHoc = {
    title: 'Im Café',
    level: 'A1',
    text: [{ de: 'Ich trinke Kaffee.', vi: 'Tôi uống cà phê.' }],
    new_words: [{ de: 'der Kaffee', vi: 'cà phê' }],
    questions: [{ q: 'Tôi uống gì?', choices: ['Tee', 'Kaffee', 'Wasser'], answer: 1 }],
    exercise: [{ de: 'Ich ____ Kaffee.', answer: 'trinke' }],
};
const LUU: BaiHocDaLuu = { id: 7, title: 'Im Café', level: 'A1', score: null, completed_at: null, created_at: 1764201600 };

function mo(path: string) {
    giaApi({
        'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai: SAN_SANG }) } }),
        [`GET /api/v1/ai/tro-chuyen/${MA}`]: () => ({ json: { data: { conversation: CUOC, messages: [] } } }),
        'GET /api/v1/ai/bai-hoc/7': () => ({ json: { data: BAI, lesson: LUU } }),
    });
    renderAppCoTaiKhoan(path);
}

afterEach(() => {
    delete document.documentElement.dataset.skin;
});

describe('Đường quay lại ở Hỏi AI', () => {
    it('L, cuộc trò chuyện: link có biểu tượng, tên không có mũi tên chữ', async () => {
        document.documentElement.dataset.skin = 'l';
        mo(`/hoi-ai/tro-chuyen/${MA}`);
        const a = await screen.findByRole('link', { name: 'Về danh sách trò chuyện' });
        expect(a.getAttribute('href')).toBe('/hoi-ai?tab=tro-chuyen');
        expect(a.querySelector('svg')).not.toBeNull();
        expect(a.textContent).not.toContain('←');
    });

    it('L, bài học AI: link tới danh sách bài, có biểu tượng', async () => {
        document.documentElement.dataset.skin = 'l';
        mo('/hoi-ai/bai-hoc/7');
        const a = await screen.findByRole('link', { name: 'Về danh sách bài' });
        expect(a.getAttribute('href')).toBe('/hoi-ai?tab=bai-hoc');
        expect(a.querySelector('svg')).not.toBeNull();
    });

    it('giao diện cũ: chữ bắt đầu bằng ←, không có biểu tượng', async () => {
        mo(`/hoi-ai/tro-chuyen/${MA}`);
        const a = await screen.findByRole('link', { name: /Về danh sách trò chuyện/ });
        expect(a.textContent?.startsWith('←')).toBe(true);
        expect(a.querySelector('svg')).toBeNull();
    });
});
