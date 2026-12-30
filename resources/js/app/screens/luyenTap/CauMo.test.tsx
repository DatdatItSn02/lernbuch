import 'fake-indexeddb/auto';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { giaApi, type LanGoi } from '../../../test/fakeApi';
import { DS_BAI_TAP, nhanKetQua } from '../../../test/luyenTapGia';
import { renderApp } from '../../../test/render';
import type { CauBaiTap, KetQuaGui } from '../../lib/baiTap';
import { datLaiChoTest } from '../../lib/hangCho';

// Đức–Anh đợt 2 (docs/viec-de-en-dot-2.md, D3): câu mở (viết, nói) xem bài mẫu; câu tự chấm bấm đúng hay sai; ngữ cảnh
// của bộ, lời thoại bài nghe, ngữ cảnh của câu; câu khoá học hiện lời dặn của nhóm.

const key = (k: string) => fireEvent.keyDown(window, { key: k });
const ketQuaGui = (goi: LanGoi[]) => goi.filter((g) => g.method === 'POST' && g.url === '/api/v1/bai-tap/ket-qua').map((g) => g.body as KetQuaGui);
const bo = { slug: 'lw-k01-s05-b01', title: 'K01 · Vier Fertigkeiten · Hören', group: 'K01 · Hello!', note: null };

const cau = (id: number, doi: Partial<CauBaiTap>): CauBaiTap => ({
    id,
    kind: 'fill',
    prompt: '',
    answers: [],
    options: null,
    hint: null,
    explanation: null,
    label: null,
    instr: null,
    case_sensitive: true,
    bank: null,
    tokens: null,
    lead: null,
    frag: [],
    set: bo,
    self: false,
    ctx: null,
    mode: null,
    example: false,
    grp: 'Ü1',
    ...doi,
});

afterEach(async () => {
    await datLaiChoTest();
});

function mo(ds: CauBaiTap[], path = '/bai-tap/lam?bo=lw-k01-s05-b01&thu-tu=1&n=20') {
    const goi = giaApi({
        'GET /api/v1/bai-tap/phien': () => ({ json: { data: ds } }),
        'POST /api/v1/bai-tap/ket-qua': () => nhanKetQua({ coins: 0, correct: 1, total: 1 }),
        'GET /api/v1/bai-tap': () => ({ json: { data: DS_BAI_TAP } }),
    });
    renderApp(path);
    return goi;
}

describe('câu khoá học', () => {
    it('lượt trộn nhiều bộ (Luyện nhanh, Ôn câu sai) thì mỗi câu có tên bộ của nó', async () => {
        mo([cau(1, { prompt: 'Eins', answers: ['1'] }), cau(2, { prompt: 'Zwei', answers: ['2'], set: { ...bo, slug: 'khac', title: 'Perfekt' } })]);
        expect(await screen.findByText(bo.title)).toBeTruthy();
        const o = screen.getByRole('textbox', { name: 'Câu trả lời' });
        fireEvent.change(o, { target: { value: '1' } });
        fireEvent.keyDown(o, { key: 'Enter' });
        key('Enter');
        expect(await screen.findByText('Perfekt')).toBeTruthy();
    });

    it('ngữ cảnh của bộ hiện sẵn, lời thoại đóng sẵn kèm dòng chưa có âm thanh; ngữ cảnh câu và lời dặn trên đề', async () => {
        const boNghe = { ...bo, context: '**Aushang:**\n\n| Tag | Zeit |\n|---|---|\n| Montag | 9 Uhr |', script: '| Wer | Deutsch |\n|---|---|\n| Frau | Maier. |' };
        mo([
            cau(1, { prompt: 'Wann ist geöffnet?', answers: ['9 Uhr'], instr: 'Hören Sie. — Listen.', ctx: '**Situation:** Sie rufen an.', set: boNghe }),
            cau(2, { prompt: 'Wer spricht?', answers: ['Maier'], instr: 'Hören Sie. — Listen.', set: boNghe }),
        ]);

        const ngCanh = await screen.findByRole('region', { name: 'Đọc trước' });
        expect(ngCanh.querySelector('table th')?.textContent).toBe('Tag');
        const loiThoai = document.querySelector('details[data-loi-thoai]') as HTMLDetailsElement;
        expect(loiThoai.open).toBe(false);
        expect(loiThoai.textContent).toContain('Chưa có âm thanh cho bài nghe này.');
        expect(loiThoai.querySelector('tbody th')?.textContent).toBe('Frau');
        expect(loiThoai.querySelector('td')?.textContent).toBe('Maier.');
        // Đợt 27i: một dòng yêu cầu, tiếng Đức rồi tiếng Anh; một bộ thì không ghi tên bộ
        const h1 = screen.getByRole('heading', { level: 1 });
        expect(h1.textContent).toBe('Hören Sie. Listen.');
        expect([...h1.children].map((x) => x.getAttribute('lang'))).toEqual(['de', 'en']);
        expect(screen.queryByText(boNghe.title)).toBeNull();
        expect(screen.getByText('Situation:').tagName).toBe('STRONG');

        const o = screen.getByRole('textbox', { name: 'Câu trả lời' });
        fireEvent.change(o, { target: { value: '9 Uhr' } });
        fireEvent.keyDown(o, { key: 'Enter' });
        key('Enter');
        expect(await screen.findByText('Wer spricht?')).toBeTruthy();
        expect(screen.getByRole('region', { name: 'Đọc trước' })).toBeTruthy();
    });

    it('câu viết: xem bài mẫu rồi tiếp, không báo đúng sai; câu nói không có ô; lượt toàn câu mở không có tỉ số; gửi chữ đã viết', async () => {
        const goi = mo([
            cau(11, { kind: 'open', mode: 'write', prompt: 'Schreiben Sie über sich.', answers: ['Ich heiße Sofia.'] }),
            cau(12, { kind: 'open', mode: 'say', example: true, prompt: 'Sagen Sie Ihren Namen.', answers: ['Ich heiße Mia.'] }),
        ]);

        expect(await screen.findByText('Viết tự do')).toBeTruthy();
        fireEvent.change(screen.getByRole('textbox', { name: 'Câu trả lời của bạn (không bắt buộc)' }), { target: { value: 'Ich bin Anna.' } });
        fireEvent.click(screen.getByRole('button', { name: /Xem bài mẫu/ }));
        expect(screen.getByText('Bài mẫu')).toBeTruthy();
        expect(screen.getByText('Ich heiße Sofia.').getAttribute('lang')).toBe('de');
        expect(document.querySelector('[role="status"]')?.textContent ?? '').not.toContain('Chưa đúng');
        key('Enter');

        expect(await screen.findByText('Bạn nói to câu trả lời rồi xem bài mẫu.')).toBeTruthy();
        expect(screen.queryByRole('textbox')).toBeNull();
        key('Enter');
        expect(screen.getByText('Ví dụ')).toBeTruthy();
        key('Enter');

        expect(await screen.findByRole('heading', { level: 1, name: 'Đã xong' })).toBeTruthy();
        await waitFor(() => expect(ketQuaGui(goi)).toHaveLength(1));
        expect(ketQuaGui(goi)[0].items).toEqual([
            { id: 11, answer: 'Ich bin Anna.' },
            { id: 12, answer: '-' },
        ]);
    });

    it('câu tự chấm: khớp mẫu thì không hỏi; không khớp thì hỏi, bấm "Tôi làm đúng" gửi self, bấm "Tôi làm sai" vào câu cần ôn', async () => {
        const goi = mo([
            cau(21, { prompt: 'Wie heißen Sie? → du', answers: ['Wie heißt du?'], self: true }),
            cau(22, { prompt: 'Wie geht es Ihnen? → du', answers: ['Wie geht es dir?'], self: true }),
            cau(23, { prompt: 'Und Ihnen? → du', answers: ['Und dir?'], self: true }),
        ]);

        let o = await screen.findByRole('textbox', { name: 'Câu trả lời' });
        fireEvent.change(o, { target: { value: 'Wie heißt du' } });
        fireEvent.keyDown(o, { key: 'Enter' });
        expect(screen.queryByRole('button', { name: 'Tôi làm đúng' })).toBeNull();
        key('Enter');

        o = await screen.findByRole('textbox', { name: 'Câu trả lời' });
        fireEvent.change(o, { target: { value: "Wie geht's dir?" } });
        fireEvent.keyDown(o, { key: 'Enter' });
        expect(screen.getByText('Câu này máy chưa chấm chắc được. Bạn so với đáp án mẫu nhé:')).toBeTruthy();
        key('Enter');
        expect(screen.getByRole('button', { name: 'Tôi làm đúng' })).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Tôi làm đúng' }));
        key('Enter');

        o = await screen.findByRole('textbox', { name: 'Câu trả lời' });
        fireEvent.change(o, { target: { value: 'Und Sie?' } });
        fireEvent.keyDown(o, { key: 'Enter' });
        fireEvent.click(screen.getByRole('button', { name: 'Tôi làm sai' }));
        expect(document.body.textContent).toContain('Und dir?');
        key('Enter');
        expect(await screen.findByText('Ôn lại')).toBeTruthy();
        o = screen.getByRole('textbox', { name: 'Câu trả lời' });
        fireEvent.change(o, { target: { value: 'Und dir?' } });
        fireEvent.keyDown(o, { key: 'Enter' });
        key('Enter');

        expect(await screen.findByRole('heading', { level: 1, name: 'Bạn làm đúng ngay lần đầu 2/3 câu.' })).toBeTruthy();
        await waitFor(() => expect(ketQuaGui(goi)).toHaveLength(1));
        expect(ketQuaGui(goi)[0].items).toEqual([
            { id: 21, answer: 'Wie heißt du' },
            { id: 22, answer: "Wie geht's dir?", self: true },
            { id: 23, answer: 'Und Sie?' },
        ]);
    });

    it('có câu tự chấm thì ?cham=phieu vẫn làm từng câu', async () => {
        const goi = mo([cau(31, { prompt: 'A ____', answers: ['b'], self: true }), cau(32, { prompt: 'C ____', answers: ['d'] })], '/bai-tap/lam?bo=lw-k01-s05-b01&thu-tu=1&n=20&cham=phieu');
        expect(await screen.findByRole('textbox', { name: 'Câu trả lời' })).toBeTruthy();
        expect(screen.queryByRole('button', { name: /Chấm bài/ })).toBeNull();
        expect(goi.some((g) => g.url.startsWith('/api/v1/bai-tap/phien'))).toBe(true);
    });

    it('đợt 7a: bộ có âm thanh: trình phát trên câu, giữ nguyên khi sang câu kế; không còn dòng chưa có âm thanh', async () => {
        const boNghe = { ...bo, script: '| Wer | Deutsch |\n|---|---|\n| Frau | Maier. |', audio: { clip_id: 9, url: '/audio/nghe/lernweb/K01.S05.B02.wav' } };
        mo([
            cau(1, { prompt: 'Wer spricht?', answers: ['Maier'], set: boNghe }),
            cau(2, { prompt: 'Wo?', answers: ['Bonn'], set: boNghe }),
        ]);
        await screen.findByText('Wer spricht?');
        const audio = screen.getByLabelText('Nghe bài nghe') as HTMLAudioElement;
        expect(audio.getAttribute('src')).toBe('/audio/nghe/lernweb/K01.S05.B02.wav');
        expect(document.querySelector('details[data-loi-thoai]')?.textContent).not.toContain('Chưa có âm thanh');

        const o = screen.getByRole('textbox', { name: 'Câu trả lời' });
        fireEvent.change(o, { target: { value: 'Maier' } });
        fireEvent.keyDown(o, { key: 'Enter' });
        key('Enter');
        expect(await screen.findByText('Wo?')).toBeTruthy();
        expect(screen.getByLabelText('Nghe bài nghe')).toBe(audio);
    });

    it('đợt 7a: bộ không có âm thanh thì không có trình phát', async () => {
        mo([cau(1, { prompt: 'Wer?', answers: ['A'], set: { ...bo, script: 'x' } })]);
        await screen.findByText('Wer?');
        expect(screen.queryByLabelText('Nghe bài nghe')).toBeNull();
    });

    it('đợt 7b: bộ có bài nghe giọng máy: nút nghe lời thoại, không có audio, không có dòng chưa có âm thanh', async () => {
        const boNghe = { ...bo, script: '| Wer | Deutsch |', audio: { clip_id: 9, url: null, tts: true as const, lines: [{ speaker: 'Frau', text: 'Maier.' }] } };
        mo([cau(1, { prompt: 'Wer spricht?', answers: ['Maier'], set: boNghe })]);
        await screen.findByText('Wer spricht?');
        expect(screen.getByRole('button', { name: 'Nghe lời thoại' })).toBeTruthy();
        expect(screen.queryByLabelText('Nghe bài nghe')).toBeNull();
        expect(document.querySelector('details[data-loi-thoai]')?.textContent).not.toContain('Chưa có âm thanh');
    });
});
