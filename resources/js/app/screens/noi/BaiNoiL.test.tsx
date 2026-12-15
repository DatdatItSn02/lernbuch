// Giao diện L, đợt 5f: bảng điểm bài nói xếp lại (BangDiemL); nút AI có khoảng cách giữa biểu tượng và chữ.
import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { NUT_AI } from '../../components/ai/KetQuaAi';
import { SAN_SANG } from '../../../test/aiGia';
import { giaApi, toiMau } from '../../../test/fakeApi';
import { renderAppCoTaiKhoan } from '../../../test/render';

const luot = (scores: Record<string, number | null>, provider = 'azure') => ({
    id: 21,
    attempt: 1,
    created_at: 1764900001,
    provider,
    transcript: 'Ich heiße Anna.',
    scores: { overall: 78, pron: 92, fluency: 88, vocab: 70, grammar: 60, ...scores },
    words: [],
    vocab_comment: 'Từ vựng 1',
    grammar_comment: 'Ngữ pháp 1',
    content: 'Nội dung 1',
    errors: [],
    corrected: 'Đã sửa 1',
    versions: {
        simple: { de: 'Ich heiße Anna.', vi: 'Tôi tên là Anna.' },
        neutral: { de: 'Ich heiße Anna und komme aus Vietnam.', vi: 'Tôi tên Anna, đến từ Việt Nam.' },
        advanced: { de: 'Mein Name ist Anna.', vi: 'Tên tôi là Anna.' },
    },
    tips: [],
});
const de = (l: ReturnType<typeof luot>) => ({
    id: 5,
    title: 'Sich vorstellen',
    level: 'A1',
    prompt: 'Stellen Sie sich vor.',
    note: '',
    points: [],
    max_seconds: 30,
    submissions: [{ id: 21, attempt: 1, created_at: 1764900001, overall: 78 }],
    latest: l,
    quota: { limit: 10, used: 1, reset_at: 0 },
    mode: 'azure',
});

function mo(l: ReturnType<typeof luot>) {
    giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai: SAN_SANG }) } }), 'GET /api/v1/noi/5': () => ({ json: { data: de(l) } }) });
    renderAppCoTaiKhoan('/noi/5');
}

afterEach(() => {
    delete document.documentElement.dataset.skin;
});

describe('Bài nói: bảng điểm ở L', () => {
    it('bốn phần đúng thứ tự, nhận xét từ vựng; điểm có số thì không data-mo', async () => {
        document.documentElement.dataset.skin = 'l';
        mo(luot({}));
        const bang = await screen.findByRole('table', { name: 'Điểm từng phần' });
        expect(bang.tagName).toBe('DIV');
        expect(within(bang).getAllByRole('rowheader').map((o) => o.textContent)).toEqual(['Phát âm', 'Trôi chảy', 'Từ vựng', 'Ngữ pháp']);
        const tv = within(bang).getAllByRole('row')[3];
        expect(within(tv).getAllByRole('cell')[1].textContent).toBe('Từ vựng 1');
        expect(within(bang).getAllByRole('row')[1].querySelector('[data-mo]')).toBeNull();
    });

    it('bản dự phòng: điểm null thì ô điểm có data-mo', async () => {
        document.documentElement.dataset.skin = 'l';
        mo(luot({ pron: null, fluency: null }, 'browser'));
        const bang = await screen.findByRole('table', { name: 'Điểm từng phần' });
        const hang = within(bang).getAllByRole('row');
        expect(within(hang[1]).getAllByRole('cell')[0].hasAttribute('data-mo')).toBe(true);
        expect(within(hang[2]).getAllByRole('cell')[0].hasAttribute('data-mo')).toBe(true);
        expect(within(hang[3]).getAllByRole('cell')[0].hasAttribute('data-mo')).toBe(false);
    });

    it('nút AI có gap-2 (cả hai giao diện)', () => {
        expect(NUT_AI).toContain('gap-2');
    });
});
