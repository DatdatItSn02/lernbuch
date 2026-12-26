import 'fake-indexeddb/auto';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { giaApi, type Tuyen } from '../../test/fakeApi';
import { giaNoiDung, phienMau, theHoc, tuyenThe } from '../../test/noiDungGia';
import { renderApp } from '../../test/render';
import { datNgonNgu } from '../i18n';
import { datLaiChoTest } from '../lib/hangCho';
import { cacNghiaHien, thuTuTieng } from '../lib/luyen';
import { initialState } from '../state/store';
import { docMoRong } from './MoRongThe';

// Đức–Anh đợt 1 (docs/viec-de-en-dot-1.md, A2 và B2): IPA, cụm từ, mẫu giới từ; nghĩa chính khi thẻ chỉ có nghĩa Anh.
const EXTRA = {
    ipa: '/ˈbʁøːtçən/',
    ipa_source: 'dewiktionary',
    collocations: ['frische Brötchen', ' ', 42, 'Brötchen holen'],
    patterns: [{ pattern: 'mit + Dat.', question: 'Womit?', meaning: 'with', example: 'Ein Brötchen mit Käse, bitte.' }, { meaning: 'không có mẫu' }, 'lạ'],
    register: 'neutral',
};

async function moThe(doi: Parameters<typeof tuyenThe>[1], state = initialState()) {
    giaNoiDung({ ...tuyenThe(1, doi), ...tuyenThe(2) });
    renderApp('/tu/1', state);
    await screen.findByRole('heading', { level: 1 });
}

beforeEach(async () => {
    document.documentElement.dataset.skin = 'l';
    await datLaiChoTest();
});
afterEach(async () => {
    delete document.documentElement.dataset.skin;
    await datLaiChoTest();
});

describe('docMoRong', () => {
    it('bỏ dấu / [] ở IPA, bỏ mục rỗng hay lạ, tối đa 6; nguồn Wiktionary', () => {
        const m = docMoRong(EXTRA);
        expect(m.ipa).toBe('ˈbʁøːtçən');
        expect(m.ipaWiktionary).toBe(true);
        expect(m.cumTu).toEqual(['frische Brötchen', 'Brötchen holen']);
        expect(m.mau).toEqual([{ pattern: 'mit + Dat.', question: 'Womit?', meaning: 'with', example: 'Ein Brötchen mit Käse, bitte.' }]);
        expect(docMoRong({ collocations: Array.from({ length: 9 }, (_, i) => `c${i}`) }).cumTu).toHaveLength(6);
        expect(docMoRong({ ipa: '[tɪʃ]', ipa_source: 'editorial' })).toMatchObject({ ipa: 'tɪʃ', ipaWiktionary: false });
    });

    it('extra null, rỗng hay sai kiểu thì không có gì', () => {
        for (const x of [null, undefined, {}, { ipa: 3, collocations: 'a', patterns: {} }, { ipa: ' // ' }]) {
            expect(docMoRong(x as Record<string, unknown> | null)).toEqual({ ipa: null, ipaWiktionary: false, cumTu: [], mau: [] });
        }
    });
});

describe('Thẻ từ: phát âm, cụm từ, mẫu giới từ', () => {
    it('có đủ: IPA dưới từ (lang de-fonipa, nhãn đọc), dòng ghi công dẫn tới trang nguồn, hai khối ở tab Nghĩa', async () => {
        await moThe({ extra: EXTRA });
        const ipa = screen.getByLabelText('Phiên âm: ˈbʁøːtçən');
        expect(ipa.textContent).toBe('/ˈbʁøːtçən/');
        expect(ipa.getAttribute('lang')).toBe('de-fonipa');
        expect(screen.getByRole('link', { name: 'Phiên âm: Wiktionary, CC BY-SA 4.0' }).getAttribute('href')).toBe('/vi/quellen');
        const panel = screen.getByRole('tabpanel');
        expect(within(panel).getByRole('heading', { name: 'Cụm từ thường gặp' })).toBeTruthy();
        expect(within(panel).getByText('Brötchen holen').getAttribute('lang')).toBe('de');
        expect(within(panel).getByRole('heading', { name: 'Đi với giới từ' })).toBeTruthy();
        expect(within(panel).getByText('mit + Dat.').className).toContain('font-bold');
        expect(within(panel).getByText('with').getAttribute('lang')).toBe('en');
        expect(within(panel).getAllByRole('button', { name: 'Nghe câu ví dụ' }).length).toBeGreaterThanOrEqual(3);
    });

    it('IPA không từ Wiktionary thì không có dòng ghi công', async () => {
        await moThe({ extra: { ipa: 'ˈbʁøːtçən', ipa_source: 'editorial' } });
        expect(screen.getByLabelText('Phiên âm: ˈbʁøːtçən')).toBeTruthy();
        expect(screen.queryByRole('link', { name: /Wiktionary/ })).toBeNull();
    });

    it('thẻ không có extra thì không có khối nào', async () => {
        await moThe({ extra: null });
        expect(document.querySelector('[data-phien-am], [data-cum-tu], [data-mau-gioi-tu]')).toBeNull();
        expect(screen.queryByText('Cụm từ thường gặp')).toBeNull();
    });

    it('thẻ chỉ có nghĩa Anh, chỉ bật tiếng Việt: vẫn hiện nghĩa Anh (lang en)', async () => {
        const s = initialState();
        s.settings.langs = { vi: true, en: false, zh: false };
        await moThe({ meanings: { en: 'bread roll' } }, s);
        const n = screen.getByText('bread roll');
        expect(n.getAttribute('lang')).toBe('en');
        expect(n.hasAttribute('data-nghia-chinh')).toBe(true);
    });

    it('thẻ chỉ có nghĩa Anh, tắt cả ba thứ tiếng: không hiện nghĩa, nhắc bật lại ở Cài đặt', async () => {
        const s = initialState();
        s.settings.langs = { vi: false, en: false, zh: false };
        await moThe({ meanings: { en: 'bread roll' } }, s);
        expect(screen.queryByText('bread roll')).toBeNull();
        expect(screen.getByText(/Bạn đang tắt cả ba thứ tiếng của nghĩa/)).toBeTruthy();
    });

    it('có nghĩa ở tiếng đang bật thì không thêm dòng nghĩa chính', async () => {
        await moThe({});
        expect(document.querySelector('[data-nghia-chinh]')).toBeNull();
    });
});

describe('cacNghiaHien', () => {
    const the = { meanings: { en: 'table' } };
    it('tiếng đang bật có nghĩa thì giữ; không có thì nghĩa chính; tắt hết thì rỗng', () => {
        expect(cacNghiaHien({ meanings: { vi: 'bàn', en: 'table' } }, { vi: true, en: true, zh: false })).toEqual(['vi', 'en']);
        expect(cacNghiaHien(the, { vi: true, en: false, zh: false })).toEqual(['en']);
        expect(cacNghiaHien(the, { vi: false, en: false, zh: false })).toEqual([]);
        expect(cacNghiaHien({ meanings: {} }, { vi: true, en: true, zh: true })).toEqual([]);
    });

    // 26/12: khách của web thật xem giao diện tiếng Anh mà bật cả ba tiếng nghĩa; thẻ có nghĩa Việt thì chữ lớn phải là tiếng Anh
    it('giao diện tiếng Anh: tiếng Anh đứng đầu', () => {
        datNgonNgu('en');
        try {
            expect(cacNghiaHien({ meanings: { vi: 'bàn', en: 'table', zh: '桌子' } }, { vi: true, en: true, zh: true })).toEqual(['en', 'vi', 'zh']);
            expect(cacNghiaHien({ meanings: { vi: 'bàn' } }, { vi: false, en: true, zh: false })).toEqual(['vi']);
            expect(thuTuTieng()).toEqual(['en', 'vi', 'zh']);
        } finally {
            datNgonNgu('vi');
        }
        expect(thuTuTieng()).toEqual(['vi', 'en', 'zh']);
        expect(thuTuTieng('fr')).toEqual(['vi', 'en', 'zh']);
    });
});

describe('Flashcard: IPA ở mặt sau', () => {
    const nhan: Tuyen = (body) => {
        const n = (body as { reviews: unknown[] }).reviews.length;
        return { json: { data: { received: n, duplicates: 0, skipped: [], coins: 5 * n, too_fast: 0, cards: [], today: { reviewed: n, goal: 20, coins: 5 * n, streak: 1 } } } };
    };
    function mo(cards: ReturnType<typeof theHoc>[]) {
        giaApi({
            'POST /api/v1/hoc/phien': () => ({ status: 201, json: { data: phienMau(cards) } }),
            'POST /api/v1/hoc/luot-cham': nhan,
            'GET /api/v1/hoc/con-lai': () => ({ json: { data: { review: 0, new: 0 } } }),
        });
        renderApp('/hoc');
    }

    it('chưa lật thì chưa có IPA; lật thì IPA nhỏ ở đầu đáp án; thẻ không có IPA thì không có dòng', async () => {
        mo([{ ...theHoc(10), ipa: 'tsaːl' }, theHoc(9)]);
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        expect(screen.queryByLabelText('Phiên âm: tsaːl')).toBeNull();
        fireEvent.keyDown(window, { key: ' ' });
        const ipa = await screen.findByLabelText('Phiên âm: tsaːl');
        expect(ipa.closest('[data-phien-am]')?.className).toContain('text-label');
        fireEvent.keyDown(window, { key: '3' });
        await screen.findByRole('heading', { level: 1, name: 'zählen' }).catch(() => undefined);
        fireEvent.keyDown(window, { key: ' ' });
        expect(document.querySelector('[data-phien-am]')).toBeNull();
    });
});
