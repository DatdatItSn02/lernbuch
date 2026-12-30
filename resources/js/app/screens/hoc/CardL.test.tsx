import 'fake-indexeddb/auto';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { giaApi, type LanGoi, type Tuyen } from '../../../test/fakeApi';
import { phienMau, theHoc } from '../../../test/noiDungGia';
import { renderApp } from '../../../test/render';
import { datNgonNgu, themBanDich } from '../../i18n';
import { en } from '../../i18n/en';
import { datLaiChoTest } from '../../lib/hangCho';
import type { PhienHoc } from '../../lib/hoc';

// Giao diện L, đợt 4b: thẻ Flashcard theo mẫu mới (docs/viec-giao-dien-l-dot-4b.md 1.4 đến 1.6). Logic và phím như giao diện cũ.
const key = (k: string) => fireEvent.keyDown(window, { key: k });
const word = () => screen.getByRole('heading', { level: 1 }).textContent;
const where = () => screen.getByTestId('duong-dan').textContent;
const cham = (k = '3') => {
    key(' ');
    key(k);
};
const nhan: Tuyen = (body) => {
    const n = (body as { reviews: unknown[] }).reviews.length;
    return { json: { data: { received: n, duplicates: 0, skipped: [], coins: 5 * n, too_fast: 0, cards: [], today: { reviewed: n, goal: 20, coins: 5 * n, streak: 1 } } } };
};
const PHIEN = () => phienMau([theHoc(10, 2), theHoc(8), theHoc(2, 1), theHoc(9)]);

function mo(phien: PhienHoc = PHIEN()): LanGoi[] {
    const goi = giaApi({
        'POST /api/v1/hoc/phien': () => ({ status: 201, json: { data: phien } }),
        'POST /api/v1/hoc/luot-cham': nhan,
        'GET /api/v1/hoc/con-lai': () => ({ json: { data: { review: 0, new: 0 } } }),
    });
    renderApp('/hoc');
    return goi;
}

beforeEach(async () => {
    document.documentElement.dataset.skin = 'l';
    await datLaiChoTest();
});

afterEach(async () => {
    delete document.documentElement.dataset.skin;
    await datLaiChoTest();
});

describe('Flashcard ở giao diện L', () => {
    it('thẻ phẳng: h1 là từ, nhãn mức không ghép giai đoạn, không có lề vở', async () => {
        const { container } = { container: document.body };
        mo();
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        expect(container.querySelector('[data-the-l]')).toBeTruthy();
        expect(container.querySelector('.left-10')).toBeNull();
        expect(screen.queryByText(/ · /, { selector: 'p, span' })).toBeNull();
        expect(screen.getByText('Quen')).toBeTruthy();
        expect(screen.getByRole('progressbar', { name: 'Tiến độ buổi học' }).firstElementChild?.getAttribute('style')).toContain('scaleX');
    });

    // 26/12: như khách của web thật, giao diện tiếng Anh mà bật cả ba tiếng nghĩa
    it('giao diện tiếng Anh: nghĩa tiếng Anh là chữ lớn, tiếng Việt chữ nhỏ ở dưới', async () => {
        themBanDich('en', en);
        datNgonNgu('en');
        try {
            mo();
            await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
            key(' ');
            const nghia = [...document.querySelectorAll<HTMLElement>('.lb-reveal .border-t p[lang]')];
            expect(nghia.map((x) => [x.lang, x.className.includes('text-title')])).toEqual([['en', true], ['vi', false], ['zh', false]]);
        } finally {
            datNgonNgu('vi');
        }
    });

    // Hoàn thiện A1, A2 chặng 3
    it('mẹo giống từ chỉ hiện sau khi lật thẻ; thẻ kế không có mẹo thì không có dòng mẹo', async () => {
        mo(phienMau([{ ...theHoc(10), gender_tip: { kind: 'ending', ending: '-e' } }, theHoc(8)]));
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        expect(document.querySelector('[data-meo-giong]')).toBeNull();
        key(' ');
        expect(document.querySelector('[data-meo-giong]')?.textContent).toBe('Mẹo: Đuôi -e: phần lớn là die.');
        key('3');
        await screen.findByRole('heading', { level: 1, name: 'zahlen' });
        key(' ');
        expect(document.querySelector('[data-meo-giong]')).toBeNull();
    });

    it('thẻ mới có nhãn Từ mới; Space lật: đáp án giữ tiêu điểm, 4 nút chấm có phím 1–4', async () => {
        mo(phienMau([theHoc(8), theHoc(9)]));
        await screen.findByRole('heading', { level: 1, name: 'zahlen' });
        expect(screen.getByText('Từ mới')).toBeTruthy();
        key(' ');
        expect(document.activeElement).toBe(screen.getByLabelText('Đáp án'));
        const nut = within(screen.getByRole('group', { name: 'Tự chấm' })).getAllByRole('button');
        expect(nut.map((b) => b.getAttribute('aria-keyshortcuts'))).toEqual(['1', '2', '3', '4']);
    });

    it('chấm Tốt: gửi rating 2 (Tốt), sang thẻ kế; bấm chuột thì tiêu điểm vào nút Lật thẻ', async () => {
        const goi = mo();
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        fireEvent.click(screen.getByRole('button', { name: /Lật thẻ/ }));
        fireEvent.click(within(screen.getByRole('group', { name: 'Tự chấm' })).getAllByRole('button')[2]);
        expect(word()).toBe('zahlen');
        expect(document.activeElement).toBe(screen.getByRole('button', { name: /Lật thẻ/ }));
        for (let i = 0; i < 3; i++) cham('3');
        await waitFor(() => expect(goi.some((g) => g.url === '/api/v1/hoc/luot-cham')).toBe(true));
        const luot = goi.filter((g) => g.url === '/api/v1/hoc/luot-cham').flatMap((g) => (g.body as { reviews: { rating: number }[] }).reviews);
        expect(luot[0].rating).toBe(2);
    });

    it('Quên: thẻ quay lại có nhãn Ôn lại, nút chấm ghi lát nữa và xong', async () => {
        mo();
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        cham('1');
        for (let i = 0; i < 3; i++) cham('3');
        expect(word()).toBe('die Zahl');
        expect(screen.getByText('Ôn lại')).toBeTruthy();
        key(' ');
        const nut = within(screen.getByRole('group', { name: 'Tự chấm' })).getAllByRole('button');
        expect(nut[0].textContent).toContain('lát nữa');
        expect(nut[2].textContent).toContain('xong');
    });

    it('← xem lại: nút Về thẻ đang học, không có nhóm Tự chấm; → về', async () => {
        mo();
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        cham('4');
        key('ArrowLeft');
        expect(word()).toBe('die Zahl');
        expect(screen.getByRole('button', { name: /Về thẻ đang học/ })).toBeTruthy();
        expect(screen.queryByRole('group', { name: 'Tự chấm' })).toBeNull();
        key('ArrowRight');
        expect(word()).toBe('zahlen');
    });

    // 30/12 11:54: mũi tên tới, lùi thay nút Tạm ngưng
    it('mũi tên: bỏ qua thẻ chưa chấm rồi quay lại; chỉ xong phiên khi đã chấm mọi thẻ; không gửi lượt nào khi chỉ xem', async () => {
        const goi = mo(phienMau([theHoc(10, 2), theHoc(8), theHoc(2, 1)]));
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        const truoc = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Thẻ trước' });
        const sau = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Thẻ sau' });
        expect(truoc().disabled).toBe(true);
        fireEvent.click(sau());
        expect(word()).toBe('zahlen');
        expect(screen.getByRole('button', { name: /Lật thẻ/ })).toBeTruthy();
        fireEvent.click(truoc());
        expect(word()).toBe('die Zahl');
        key('ArrowRight');
        key('ArrowRight');
        expect(word()).toBe('das Brot');
        // Thẻ cuối mà còn thẻ chưa chấm: mũi tên tới về thẻ chưa chấm đầu tiên
        fireEvent.click(sau());
        expect(word()).toBe('die Zahl');
        key('ArrowRight');
        key('ArrowRight');
        cham();
        // Chấm thẻ cuối: quay về các thẻ đã bỏ qua, chưa phải xong phiên
        expect(word()).toBe('die Zahl');
        cham();
        expect(word()).toBe('zahlen');
        key('ArrowRight');
        expect(screen.getByRole('button', { name: /Về thẻ đang học/ })).toBeTruthy();
        key(' ');
        expect(word()).toBe('zahlen');
        expect(sau().disabled).toBe(false);
        expect(goi.some((g) => g.url === '/api/v1/hoc/luot-cham')).toBe(false);
        cham();
        expect(await screen.findByRole('heading', { level: 1, name: 'Hoàn thành buổi học' })).toBeTruthy();
        await waitFor(() => expect(goi.filter((g) => g.url === '/api/v1/hoc/luot-cham').flatMap((g) => (g.body as { reviews: unknown[] }).reviews)).toHaveLength(3));
    });

    it('phiên một thẻ chưa chấm: cả hai mũi tên khoá', async () => {
        mo(phienMau([theHoc(10, 2)]));
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        for (const name of ['Thẻ trước', 'Thẻ sau']) expect(screen.getByRole<HTMLButtonElement>('button', { name }).disabled).toBe(true);
        key('ArrowRight');
        key('ArrowLeft');
        expect(word()).toBe('die Zahl');
    });

    it('động từ có stems: mỗi dạng một dòng, không nối bằng dấu chấm giữa', async () => {
        mo(phienMau([{ ...theHoc(4), stems: { er: 'backt', prat: 'backte', perf: 'hat gebacken' } }]));
        await screen.findByRole('heading', { level: 1, name: 'backen' });
        const ds = document.querySelector('[data-dang-tung-dong]')!;
        expect([...ds.querySelectorAll('li')].map((li) => li.textContent)).toEqual(['er backt', 'backte', 'hat gebacken']);
        expect(ds.textContent).not.toContain(' · ');
    });

    it('Esc thoát về Hôm nay', async () => {
        mo();
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        key('Escape');
        await waitFor(() => expect(where()).toBe('/hom-nay'));
    });

    // Đợt 27i: thẻ chỉ có nhãn mức, từ và dạng; câu hỏi trên bốn nút chấm chỉ hiện ở thẻ đầu
    it('thẻ gọn: không có tên chủ đề, không có câu dặn, câu hỏi chấm hay nút Tạm ngưng', async () => {
        mo();
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        expect(screen.queryByText('Số đếm')).toBeNull();
        expect(screen.queryByText(/Tự nhớ nghĩa/)).toBeNull();
        key(' ');
        expect(screen.queryByText('Bạn nhớ từ này thế nào?')).toBeNull();
        expect(screen.queryByRole('button', { name: /Tạm ngưng/ })).toBeNull();
    });

    it('câu ví dụ chỉ có bản dịch tiếng Anh thì vẫn hiện bản dịch; chưa có bản dịch thì chỉ có câu', async () => {
        const cau = (sentence: string, translations: object) => ({ sentence, translations });
        mo(phienMau([{ ...theHoc(10), example: cau('Die Zahl ist groß.', { en: 'The number is big.' }) }, { ...theHoc(8), example: cau('Ich zahle bar.', {}) }]));
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        key(' ');
        expect(screen.getByText('The number is big.').getAttribute('lang')).toBe('en');
        key('3');
        key(' ');
        expect(screen.getByText('Ich zahle bar.').closest('p')?.textContent).toBe('Ich zahle bar.');
    });
});

// Giao diện L, đợt 14: ảnh chụp thật ở nửa trên thẻ Flashcard; thẻ không ảnh thì không có ô
describe('CardL: ảnh thẻ', () => {
    beforeEach(() => {
        document.documentElement.dataset.skin = 'l';
    });
    afterEach(() => {
        delete document.documentElement.dataset.skin;
    });

    it('thẻ có image_url: khung ảnh đứng trước từ; lỗi: thẻ không ảnh thì không có khung', async () => {
        mo(phienMau([{ ...theHoc(10, 2), image_url: '/anh-tu/abc.jpg', image_thumb: '/anh-tu/abc-v.jpg' }, theHoc(8)]));
        await screen.findByRole('heading', { level: 1 });
        const khung = await waitFor(() => {
            const k = document.querySelector<HTMLElement>('[data-anh-the]');
            expect(k).not.toBeNull();
            return k!;
        });
        expect(khung.querySelector('img')?.getAttribute('src')).toBe('/anh-tu/abc.jpg');
        expect(khung.compareDocumentPosition(screen.getByRole('heading', { level: 1 })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        cham();
        await waitFor(() => expect(document.querySelector('[data-anh-the]')).toBeNull());
    });
});

