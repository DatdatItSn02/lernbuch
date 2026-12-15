// Giao diện L, đợt 5f: bảng điểm bài viết xếp lại (BangDiemL); giao diện cũ giữ <table>.
import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SAN_SANG } from '../../../test/aiGia';
import { giaApi, toiMau } from '../../../test/fakeApi';
import { renderAppCoTaiKhoan } from '../../../test/render';

const bai = {
    id: 21,
    attempt: 1,
    created_at: 1764900001,
    words: 12,
    score: 7,
    max: 10,
    text: 'Liebe Lena ich habe gegangen.',
    criteria: [
        { code: 'task', name: 'Đúng yêu cầu đề', max: 5, score: 3, comment: 'Nhận xét task 1' },
        { code: 'grammar', name: 'Ngữ pháp', max: 5, score: 4, comment: 'Nhận xét grammar 1' },
    ],
    errors: [],
    corrected: 'Đã sửa 1',
    summary: 'Tóm tắt 1',
    tips: [],
};
const DE = {
    id: 5,
    title: 'E-Mail: Einladung',
    level: 'A1',
    prompt: 'Schreiben Sie eine E-Mail.',
    note: '',
    points: [],
    min_words: 30,
    criteria: [
        { code: 'task', name: 'Đúng yêu cầu đề', max: 5, desc: '' },
        { code: 'grammar', name: 'Ngữ pháp', max: 5, desc: '' },
    ],
    max: 10,
    sample: null,
    submissions: [{ id: 21, attempt: 1, created_at: 1764900001, words: 12, score: 7, max: 10 }],
    latest: bai,
    quota: { limit: 10, used: 1, reset_at: 0 },
};

function mo() {
    giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai: SAN_SANG }) } }), 'GET /api/v1/viet/5': () => ({ json: { data: DE } }) });
    renderAppCoTaiKhoan('/viet/5');
}

afterEach(() => {
    delete document.documentElement.dataset.skin;
    window.localStorage.clear();
});

describe('Bài viết: bảng điểm', () => {
    it('L: bảng lưới có tên tiêu chí, điểm x/y và nhận xét; không có caption', async () => {
        document.documentElement.dataset.skin = 'l';
        mo();
        const bang = await screen.findByRole('table', { name: 'Điểm từng tiêu chí' });
        expect(within(bang).getAllByRole('rowheader').map((o) => o.textContent)).toEqual(['Đúng yêu cầu đề', 'Ngữ pháp']);
        const hang = within(bang).getAllByRole('row');
        expect(within(hang[1]).getAllByRole('cell').map((o) => o.textContent)).toEqual(['3/5', 'Nhận xét task 1']);
        expect(document.querySelector('caption')).toBeNull();
        expect(bang.tagName).toBe('DIV');
    });

    it('giao diện cũ: còn <table> có caption', async () => {
        mo();
        const bang = await screen.findByRole('table', { name: 'Điểm từng tiêu chí' });
        expect(bang.tagName).toBe('TABLE');
        expect(bang.querySelector('caption')?.textContent).toBe('Điểm từng tiêu chí');
    });
});
