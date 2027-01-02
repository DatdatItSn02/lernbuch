import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { giaApi as giaApiGoc, type Tuyen } from '../../test/fakeApi';
import { coNghiaHet } from '../../test/noiDungGia';
import { renderWith } from '../../test/render';
import { catKhuc } from '../lib/coNghia';
import { quenDaTai } from '../lib/useApi';
import { defaultSettings, initialState } from '../state/store';
import { CauBamDuoc } from './CauBamDuoc';

// Giao diện L, đợt 18d: thẻ nghĩa nổi dưới chữ, từ gốc, tên riêng, đầu câu, đóng.

const the = (id: number, front: string, doi = {}) => ({
    id, collection: 'vocab', front, article: null, word: front, gender: null, pos: null, forms: null, level: null, image: null, meanings: { vi: `nghĩa ${front}` }, audio: null, starred: false, ...doi,
});
const tra = (data: unknown[], meta = {}) => () => ({ json: { data, meta: { kind: 'ok', lemma: null, note: null, ...meta } } });

/** Mặc định mọi chữ có nghĩa. */
const giaApi = (tuyen: Record<string, Tuyen>) => giaApiGoc({ 'GET /api/v1/tra-chu/co-nghia': coNghiaHet, ...tuyen });

afterEach(() => {
    vi.unstubAllGlobals();
    quenDaTai();
});

const bam = async (chu: string) => fireEvent.click(await screen.findByRole('button', { name: chu }));
const bang = () => screen.queryByRole('region');

describe('CauBamDuoc', () => {
    it('chữ không gạch chân; bấm ra thẻ trong khung của câu, ghi từ gốc và dạng gộp', async () => {
        giaApi({ 'GET /api/v1/tra-chu?chu=bin': tra([the(1, 'sein')], { lemma: 'sein' }), 'GET /api/v1/tra-chu?chu=im': tra([the(2, 'in')], { lemma: 'in', note: 'in + dem' }) });
        renderWith(<CauBamDuoc cau="Ich bin im Haus." sauCau={<p>Tôi ở trong nhà.</p>} />);
        expect((await screen.findByRole('button', { name: 'bin' })).className).not.toContain('underline');
        await bam('bin');
        expect(await within(bang()!).findByRole('link', { name: 'sein' })).toBeTruthy();
        expect(bang()!.textContent).toContain('bin → sein');
        expect(bang()!.parentElement!.contains(screen.getByRole('group'))).toBe(true);
        await bam('im');
        await waitFor(() => expect(bang()!.textContent).toContain('im = in + dem'));
    });

    it('thẻ chỉ có nghĩa ở tiếng đang tắt: vẫn hiện nghĩa đó, không để thẻ trống; bật nhiều tiếng thì tiếng giao diện chữ lớn', async () => {
        const langs = (vi: boolean, en: boolean) => initialState({ ...defaultSettings, langs: { vi, en, zh: false } });
        giaApi({ 'GET /api/v1/tra-chu': tra([the(1, 'gut', { meanings: { en: 'good' } }), the(2, 'das Gut', { meanings: { vi: 'hàng hoá', en: 'goods' } })]) });
        const mot = renderWith(<CauBamDuoc cau="Sehr gut." />, '/', langs(true, false));
        await bam('gut');
        expect((await within(bang()!).findByText('good')).getAttribute('lang')).toBe('en');
        expect(within(bang()!).getByText('hàng hoá').className).not.toContain('text-label');
        expect(within(bang()!).queryByText('goods')).toBeNull();
        mot.unmount();
        renderWith(<CauBamDuoc cau="Sehr gut." />, '/', langs(true, true));
        await bam('gut');
        expect((await within(bang()!).findByText('goods')).className).toContain('text-label');
        expect(within(bang()!).getByText('hàng hoá').className).not.toContain('text-label');
    });

    it('chữ đầu câu gửi dau_cau=1; giữa câu mà không có thì báo có thể là tên riêng, viết thường thì báo chưa có', async () => {
        const goi = giaApi({
            'GET /api/v1/tra-chu': (_, u) => tra([], { kind: u.searchParams.get('chu') === 'Kreuzberg' && !u.searchParams.has('dau_cau') ? 'name' : 'none' })(),
        });
        renderWith(<CauBamDuoc cau="Wo? „Kreuzberg liegt in Kreuzberg.“" />);
        const [dau, giua] = await screen.findAllByRole('button', { name: 'Kreuzberg' });
        fireEvent.click(dau);
        expect(await screen.findByText('Chưa có “Kreuzberg” trong từ điển.')).toBeTruthy();
        expect(goi.at(-1)?.url).toBe('/api/v1/tra-chu?chu=Kreuzberg&dau_cau=1');
        fireEvent.click(giua);
        expect(await screen.findByText(/Có thể đây là tên người/)).toBeTruthy();
        expect(goi.at(-1)?.url).toBe('/api/v1/tra-chu?chu=Kreuzberg');
    });

    it('đóng bằng Esc (về lại chữ, không lọt ra màn), bấm ra ngoài, cuộn quá 80px, bấm lại chữ', async () => {
        giaApi({ 'GET /api/v1/tra-chu': tra([the(1, 'gut')]) });
        const phimMan = vi.fn();
        document.body.addEventListener('keydown', phimMan);
        renderWith(<><CauBamDuoc cau="Sehr gut." /><p>ngoài</p></>);
        const mo = async () => {
            await bam('gut');
            await within(bang()!).findByRole('link', { name: 'gut' });
        };
        await mo();
        fireEvent.keyDown(document.body, { key: 'Escape' });
        expect(bang()).toBeNull();
        expect(document.activeElement?.textContent).toBe('gut');
        expect(phimMan).not.toHaveBeenCalled();

        await mo();
        fireEvent.pointerDown(within(bang()!).getByRole('link', { name: 'gut' }));
        expect(bang()).not.toBeNull();
        fireEvent.pointerDown(screen.getByText('ngoài'));
        expect(bang()).toBeNull();

        await mo();
        vi.stubGlobal('scrollY', 60);
        fireEvent.scroll(window);
        expect(bang()).not.toBeNull();
        vi.stubGlobal('scrollY', 200);
        fireEvent.scroll(window);
        expect(bang()).toBeNull();
        vi.stubGlobal('scrollY', 0);

        await mo();
        await bam('gut');
        expect(bang()).toBeNull();
    });

    it('lưu vào sổ tay áp vào thẻ đại diện máy chủ chọn; lỗi thì trả lại như cũ', async () => {
        const goi = giaApi({ 'GET /api/v1/tra-chu': tra([the(7, 'der Fußball', { article: 'der', word: 'Fußball', card_ids: [3, 7, 9] })]), 'PUT /api/v1/the/7/so-tay': () => ({ status: 500, json: { message: 'x' } }) });
        renderWith(<CauBamDuoc cau="Ein Fußball." />);
        await bam('Fußball');
        fireEvent.click(await within(bang()!).findByRole('button', { name: /^Lưu vào sổ tay/ }));
        await waitFor(() => expect(goi.at(-1)).toMatchObject({ method: 'PUT', url: '/api/v1/the/7/so-tay', body: { starred: true } }));
        expect(await within(bang()!).findByRole('button', { name: /^Lưu vào sổ tay/ })).toBeTruthy();
    });

    it('chỉ chữ có nghĩa bấm được, chữ khác là chữ thường; mũi tên nhảy qua chữ thường; hai câu gộp một lần gọi, lần sau dùng bản nhớ', async () => {
        const goi = giaApi({ 'GET /api/v1/tra-chu/co-nghia': (_, u) => ({ json: { data: u.searchParams.getAll('cau[]').map((c) => (c === 'Mia trinkt den Tee.' ? [1, 3] : [])) } }) });
        const r = renderWith(<><CauBamDuoc cau="Mia trinkt den Tee." /><CauBamDuoc cau="Tom, Mia!" /></>);
        // Chưa có kết quả: cả câu là chữ thường
        expect(screen.queryByRole('button')).toBeNull();
        expect(screen.queryByRole('group')).toBeNull();
        const nut = await screen.findAllByRole('button');
        expect(nut.map((b) => b.textContent)).toEqual(['trinkt', 'Tee']);
        expect(screen.getAllByRole('group')).toHaveLength(1);
        expect(screen.getByRole('group').textContent).toBe('Mia trinkt den Tee.');
        expect(nut.map((b) => b.tabIndex)).toEqual([0, -1]);
        nut[0].focus();
        fireEvent.keyDown(nut[0], { key: 'ArrowRight' });
        expect(document.activeElement).toBe(nut[1]);
        expect(goi).toHaveLength(1);
        r.unmount();
        renderWith(<CauBamDuoc cau="Mia trinkt den Tee." />);
        expect(screen.getAllByRole('button')).toHaveLength(2);
        expect(goi).toHaveLength(1);
    });

    it('không tải được chữ có nghĩa: cả câu là chữ thường, không báo lỗi; câu không có chữ nào thì không gọi', async () => {
        const goi = giaApi({ 'GET /api/v1/tra-chu/co-nghia': () => ({ status: 500, json: { message: 'x' } }) });
        const { container } = renderWith(<><CauBamDuoc cau="Sehr gut." /><CauBamDuoc cau="…" /></>);
        await waitFor(() => expect(goi).toHaveLength(1));
        expect(new URL(goi[0].url, 'http://x').searchParams.getAll('cau[]')).toEqual(['Sehr gut.']);
        await new Promise((x) => setTimeout(x, 20));
        expect(screen.queryByRole('button')).toBeNull();
        expect(container.querySelector('[role="alert"], [role="status"]')).toBeNull();
        expect(container.textContent).toContain('Sehr gut.…');
    });

    it('đoạn dài hơn 600 ký tự cắt thành khúc không đứt chữ, số thứ tự chữ cộng lại đúng; nhiều câu thì chia lần gọi', async () => {
        const dai = Array.from({ length: 130 }, (_, i) => `Wort${i}`).join(' ') + '.';
        const khuc = catKhuc(dai);
        expect(khuc.length).toBeGreaterThan(1);
        expect(khuc.every((k) => k.chu.length <= 600 && k.chu.startsWith(`Wort${k.truoc}`))).toBe(true);
        const goi = giaApi({});
        renderWith(<><CauBamDuoc cau={dai} />{Array.from({ length: 13 }, (_, i) => <CauBamDuoc key={i} cau={`Satz ${i}.`} />)}</>);
        await waitFor(() => expect(screen.getAllByRole('button')).toHaveLength(130 + 26));
        expect(goi).toHaveLength(2);
        expect(goi.every((g) => g.url.length < 7000)).toBe(true);
    });
});
