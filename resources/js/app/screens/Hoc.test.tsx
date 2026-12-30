import 'fake-indexeddb/auto';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { giaApi, type LanGoi, type Tuyen } from '../../test/fakeApi';
import { fakeSpeech } from '../../test/fakeSpeech';
import { homNayMau, phienMau, theHoc } from '../../test/noiDungGia';
import { giaCaches } from '../../test/fakeCaches';
import { toiFree, toiPremium } from '../../test/goiGia';
import { renderApp, renderAppCoTaiKhoan } from '../../test/render';
import { cacLuot, datLaiChoTest, type LuotCham } from '../lib/hangCho';
import { danhDauDaCham, datLaiOfflineChoTest, giuPhien, goiCua, phamVi, phienDoCon, taiChuDe } from '../lib/offline';
import type { ConLai, PhienHoc } from '../lib/hoc';
import { LA_ULID } from '../lib/ulid';
import { initialState } from '../state/store';
import { sessionLine } from './Hoc';

const key = (k: string) => fireEvent.keyDown(window, { key: k });
const word = () => screen.getByRole('heading', { level: 1 }).textContent;
const counter = () => screen.getByText(/^\d+\/\d+$/).textContent;
const status = () => screen.getAllByRole('status')[0].textContent;
const where = () => screen.getByTestId('duong-dan').textContent;
const cham = (k = '3') => {
    key(' ');
    key(k);
};

// Phiên mẫu: hai thẻ ôn (die Zahl mức 2, das Brot mức 1) xen với hai từ mới (zahlen, zählen)
const PHIEN = () => phienMau([theHoc(10, 2), theHoc(8), theHoc(2, 1), theHoc(9)]);

const nhan: Tuyen = (body) => {
    const n = (body as { reviews: unknown[] }).reviews.length;
    return { json: { data: { received: n, duplicates: 0, skipped: [], coins: 5 * n, too_fast: 0, cards: [], today: { reviewed: n, goal: 20, coins: 5 * n, streak: 1 } } } };
};

function moPhien(path = '/hoc', phien: PhienHoc = PHIEN(), conLai: ConLai = { review: 0, new: 3 }, doi: Record<string, Tuyen> = {}, state = initialState()): LanGoi[] {
    const goi = giaApi({
        'POST /api/v1/hoc/phien': () => ({ status: 201, json: { data: phien } }),
        'POST /api/v1/hoc/luot-cham': nhan,
        'GET /api/v1/hoc/con-lai': () => ({ json: { data: conLai } }),
        ...doi,
    });
    renderApp(path, state);
    return goi;
}

const guiLuot = (goi: LanGoi[]) => goi.filter((g) => g.url === '/api/v1/hoc/luot-cham').flatMap((g) => (g.body as { reviews: LuotCham[] }).reviews);

beforeEach(async () => {
    await datLaiChoTest();
});

afterEach(async () => {
    await datLaiChoTest();
});

describe('Học: phiên flashcard từ máy chủ', () => {
    it('mở trang thì xin máy chủ một phiên; thẻ đầu chỉ có từ, chưa có nghĩa tới khi lật', async () => {
        const goi = moPhien();
        expect(await screen.findByRole('heading', { level: 1, name: 'die Zahl' })).toBeTruthy();
        expect(counter()).toBe('1/4');
        expect(screen.queryByText('con số')).toBeNull();
        expect(screen.queryByRole('group', { name: 'Tự chấm' })).toBeNull();
        const xin = goi.filter((g) => g.url === '/api/v1/hoc/phien');
        expect(xin).toHaveLength(1);
        expect(xin[0]).toMatchObject({ method: 'POST', body: { topic: null, review_only: false, mode: 'flashcard' } });
    });

    it('học một bộ tự tạo: gửi slug bộ; Esc về trang bộ (G5)', async () => {
        const goi = moPhien('/hoc?chu-de=bo-7');
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        expect(goi.find((g) => g.url === '/api/v1/hoc/phien')?.body).toEqual({ topic: 'bo-7', review_only: false, mode: 'flashcard' });
        key('Escape');
        expect(where()).toBe('/bo-the/7');
    });

    it('học riêng một chủ đề, chỉ ôn: gửi đúng chủ đề; Esc về trang chủ đề đó', async () => {
        const goi = moPhien('/hoc?chu-de=so-dem-tu-vung&on=1');
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        expect(goi.find((g) => g.url === '/api/v1/hoc/phien')?.body).toEqual({ topic: 'so-dem-tu-vung', review_only: true, mode: 'flashcard' });
        key('Escape');
        expect(where()).toBe('/chu-de/so-dem-tu-vung');
    });

    it('việc từ, nghe, đọc C4: lật thẻ có lời giải thích thì thấy dưới nghĩa; chưa lật thì chưa thấy', async () => {
        moPhien('/hoc', phienMau([{ ...theHoc(10), explain: 'Danh từ, khác zählen.' }]));
        fireEvent.click(await screen.findByRole('button', { name: /Lật thẻ/ }));
        expect(screen.getByText('Danh từ, khác zählen.')).toBeTruthy();
    });

    it('bấm chuột: lật thì tiêu điểm vào đáp án, chấm xong thì vào nút Lật thẻ của thẻ mới', async () => {
        moPhien();
        fireEvent.click(await screen.findByRole('button', { name: /Lật thẻ/ }));
        expect(document.activeElement?.getAttribute('aria-label')).toBe('Đáp án');
        fireEvent.click(screen.getByRole('button', { name: /^Tốt/ }));
        expect(word()).toBe('zahlen');
        await waitFor(() => expect(document.activeElement?.textContent).toContain('Lật thẻ'));
    });

    it('Space lật thẻ: đủ ba thứ tiếng; nút chấm ghi hạn ôn mới theo luật 6 mức', async () => {
        moPhien();
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        key(' ');
        expect(screen.getByText('con số')).toBeTruthy();
        expect(screen.getByText('number')).toBeTruthy();
        expect(screen.getByText('数字')).toBeTruthy();
        const grades = within(screen.getByRole('group', { name: 'Tự chấm' })).getAllByRole('button');
        // die Zahl đang ở mức 2 (Quen): Khó giữ mức, nửa của 3 ngày làm tròn xuống còn 1 ngày
        expect(grades.map((b) => b.textContent)).toEqual(['Quên10 phút 1', 'Khó1 ngày 2', 'Tốt7 ngày 3', 'Dễ14 ngày 4']);
        expect(document.activeElement?.getAttribute('aria-label')).toBe('Đáp án');
    });

    it('lịch FSRS (thẻ có fsrs): nút chấm của từ mới ghi 10 phút, 1, 2, 8 ngày; Dễ lên mức Khá', async () => {
        const moi = { s: null, d: null, last: null };
        moPhien('/hoc', phienMau([{ ...theHoc(9), fsrs: moi }, { ...theHoc(2), fsrs: moi }]));
        await screen.findByRole('heading', { level: 1, name: 'zählen' });
        key(' ');
        const grades = within(screen.getByRole('group', { name: 'Tự chấm' })).getAllByRole('button');
        expect(grades.map((b) => b.textContent)).toEqual(['Quên10 phút 1', 'Khó1 ngày 2', 'Tốt2 ngày 3', 'Dễ8 ngày 4']);
        key('4');
        // 30/12: không còn dòng "… lên mức …" giữa phiên; màn xong phiên kể
        expect(status()).toBe('');
    });

    it('chưa lật thì phím 1–4 không chấm', async () => {
        moPhien();
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        key('3');
        expect(counter()).toBe('1/4');
        expect(word()).toBe('die Zahl');
    });

    it('chấm Tốt: sang thẻ kế, báo thẻ vừa lên mức; lượt chấm vào hàng chờ trên máy đủ thông tin', async () => {
        moPhien();
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        const truoc = Date.now();
        cham('3');
        expect(counter()).toBe('2/4');
        expect(word()).toBe('zahlen');
        expect(status()).toBe('');
        await waitFor(async () => expect(await cacLuot()).toHaveLength(1));
        const [l] = await cacLuot();
        expect(l).toMatchObject({ card_id: 10, session_id: 77, mode: 'flashcard', rating: 2 });
        expect(l.uid).toMatch(LA_ULID);
        expect(l.reviewed_at_ms).toBeGreaterThanOrEqual(truoc);
        expect(l.duration_ms).toBeGreaterThanOrEqual(0);
    });

    it('Quên thì thẻ quay lại trong phiên sau vài thẻ (phiên dài thêm một thẻ)', async () => {
        moPhien();
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        cham('1');
        expect(counter()).toBe('2/5');
        expect(status()).toContain('die Zahl sẽ xuất hiện lại sau vài thẻ nữa');
        for (let i = 0; i < 3; i++) cham('3');
        expect(word()).toBe('die Zahl');
        // Lần gặp lại: mức sau khi Quên (Đang học)
        expect(screen.getByText('Đang học')).toBeTruthy();
        expect(screen.getByText('Ôn lại')).toBeTruthy();
    });

    it('P nghe từ, S nghe chậm, E nghe câu ví dụ (cả trước khi lật); thẻ không có câu ví dụ thì E không đọc', async () => {
        const synth = fakeSpeech();
        moPhien('/hoc', phienMau([theHoc(1), theHoc(2)]));
        await screen.findByRole('heading', { level: 1, name: 'das Brötchen' });
        key('p');
        key('s');
        key('e');
        expect(synth.spoken.map((u) => [u.text, u.rate])).toEqual([
            ['das Brötchen', 0.95],
            ['das Brötchen', 0.6],
            ['Ich möchte zwei Brötchen, bitte.', 0.95],
        ]);
        cham('3');
        await screen.findByRole('heading', { level: 1, name: 'das Brot' });
        key('e');
        expect(synth.spoken).toHaveLength(3);
    });

    it('← xem lại thẻ vừa chấm, → về thẻ đang học', async () => {
        moPhien();
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        cham('4');
        key('ArrowLeft');
        expect(word()).toBe('die Zahl');
        expect(status()).toContain('Đang xem lại thẻ đã học: Dễ');
        key('3'); // đang xem lại thì không chấm
        key('ArrowRight');
        expect(word()).toBe('zahlen');
        expect(counter()).toBe('2/4');
    });

    it('xong phiên: gửi hết lượt chấm, hỏi máy chủ còn gì, mời Học thêm', async () => {
        const goi = moPhien('/hoc', PHIEN(), { review: 1, new: 12 });
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        for (let i = 0; i < 4; i++) cham('3');
        expect(screen.getByRole('heading', { level: 1, name: 'Hoàn thành buổi học' })).toBeTruthy();
        // Đợt 12: ba ô số liệu (giá trị cuối ở chữ sr-only); dòng đếm mức và danh sách lên chặng trong khối gập
        expect(screen.getByText('4 thẻ đã học')).toBeTruthy();
        expect(screen.getByText('4/4 nhớ được')).toBeTruthy();
        expect(screen.getByText('4 lên chặng')).toBeTruthy();
        const gap = document.querySelector('details[data-len-chang]') as HTMLDetailsElement;
        expect(gap.open).toBe(false);
        expect(within(gap).getByText('4 thẻ lên chặng mới')).toBeTruthy();
        expect(within(gap).getByText('Quên 0 · Khó 0 · Tốt 4 · Dễ 0')).toBeTruthy();
        const grown = within(screen.getByRole('region', { name: 'Lên chặng mới' })).getAllByRole('listitem');
        expect(grown.map((li) => li.textContent)).toEqual(['die Zahltừ Quen lênKhá', 'zahlentừ Mới lênQuen', 'das Brottừ Đang học lênQuen', 'zählentừ Mới lênQuen']);

        await waitFor(() => expect(guiLuot(goi).map((l) => l.card_id)).toEqual([10, 8, 2, 9]));
        // Hỏi phiên tới sau khi máy chủ đã nhận hết; số từ mới không quá số mỗi lượt (10)
        const next = await screen.findByRole('link', { name: /^Học thêm/ });
        expect(next.textContent).toContain('1 thẻ ôn · 10 từ mới');
        expect(next.getAttribute('href')).toBe('/hoc');
        expect(goi.find((g) => g.url.startsWith('/api/v1/hoc/con-lai'))?.url).toBe('/api/v1/hoc/con-lai');
        expect(screen.getByRole('link', { name: 'Về Hôm nay' }).getAttribute('href')).toBe('/hom-nay');
    });

    it('học hết ở chủ đề: chỉ còn đường về trang chủ đề', async () => {
        const goi = moPhien('/hoc?chu-de=so-dem-tu-vung', PHIEN(), { review: 0, new: 0 });
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        for (let i = 0; i < 4; i++) cham('4');
        expect(await screen.findByText('Bạn đã học hết thẻ đến hạn và từ mới ở đây.')).toBeTruthy();
        expect(screen.queryByRole('link', { name: /Học thêm|Ôn tiếp/ })).toBeNull();
        expect(screen.getByRole('link', { name: 'Về chủ đề' }).getAttribute('href')).toBe('/chu-de/so-dem-tu-vung');
        expect(goi.find((g) => g.url.startsWith('/api/v1/hoc/con-lai'))?.url).toBe('/api/v1/hoc/con-lai?chu_de=so-dem-tu-vung');
    });

    it('còn thẻ ôn mà hết từ mới thì mời Ôn tiếp; thẻ Quên quay lại tối đa 2 lần nhưng chỉ lượt đầu được gửi', async () => {
        const goi = moPhien('/hoc?on=1', PHIEN(), { review: 3, new: 0 });
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        for (let i = 0; i < 4; i++) cham('1');
        // Thẻ quay lại: ghi "Ôn lại"; nút chấm không ghi hạn ôn vì lượt này không đổi mức
        expect(word()).toBe('die Zahl');
        expect(screen.getByText('Ôn lại')).toBeTruthy();
        key(' ');
        expect(screen.getByRole('button', { name: /^Quên/ }).textContent).toContain('lát nữa');
        expect(screen.getByRole('button', { name: /^Tốt/ }).textContent).toContain('xong');
        key('1');
        for (let i = 0; i < 7; i++) cham('1');
        const tiep = await screen.findByRole('link', { name: /Ôn tiếp/ });
        expect(tiep.textContent).toContain('3 thẻ ôn · 0 từ mới');
        expect(tiep.getAttribute('href')).toBe('/hoc?on=1');
        // Chỉ lượt đầu của mỗi thẻ được tính (như Lernbuch): 4 thẻ Quên, các lượt ôn lại chỉ để luyện
        expect(screen.getByText('Quên 4 · Khó 0 · Tốt 0 · Dễ 0')).toBeTruthy();
        expect(guiLuot(goi).map((l) => l.card_id).sort((a, b) => a - b)).toEqual([2, 8, 9, 10]);
    });

    it('mất mạng giữa phiên: vẫn chấm tiếp; bảng tổng kết ghi số lượt chờ gửi', async () => {
        const goi = moPhien();
        const fetchGia = globalThis.fetch;
        vi.stubGlobal('fetch', (url: string, init?: RequestInit) =>
            url === '/api/v1/hoc/luot-cham' ? Promise.reject(new TypeError('Failed to fetch')) : fetchGia(url, init),
        );
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        for (let i = 0; i < 4; i++) cham('3');
        expect(await screen.findByText('Còn 4 lượt học chờ gửi, sẽ tự gửi khi có mạng.')).toBeTruthy();
        // Đợt 12: màn Hoàn thành buổi học không có thanh trên (nút đóng ở trên ảnh)
        expect(screen.queryByRole('progressbar')).toBeNull();
        expect((await cacLuot()).map((l) => l.card_id).sort((a, b) => a - b)).toEqual([2, 8, 9, 10]);
        // Chưa gửi được thì chưa hỏi phiên tới
        expect(goi.some((g) => g.url.startsWith('/api/v1/hoc/con-lai'))).toBe(false);
    });

    it('phiên không có thẻ nào thì báo rõ, không hiện thẻ trống', async () => {
        moPhien('/hoc', phienMau([]));
        expect(await screen.findByRole('heading', { level: 1, name: 'Chưa có thẻ nào để học' })).toBeTruthy();
        expect(counter()).toBe('0/0');
        fireEvent.click(screen.getByRole('button', { name: 'Quay lại' }));
        expect(where()).toBe('/hom-nay');
    });

    it('không mở được phiên (mất mạng) thì báo và cho thử lại', async () => {
        let lan = 0;
        const goi = giaApi({
            'POST /api/v1/hoc/phien': () => (lan++ === 0 ? { status: 503, json: { message: 'bảo trì' } } : { status: 201, json: { data: PHIEN() } }),
        });
        renderApp('/hoc');
        expect((await screen.findByRole('alert')).textContent).toContain('Không tải được nội dung.');
        fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
        expect(await screen.findByRole('heading', { level: 1, name: 'die Zahl' })).toBeTruthy();
        expect(goi.filter((g) => g.url === '/api/v1/hoc/phien')).toHaveLength(2);
    });

    it('nghĩa hiện theo các thứ tiếng đã bật; tắt cả ba thì báo cách bật lại', async () => {
        const state = initialState();
        state.settings = { ...state.settings, langs: { vi: true, en: false, zh: false } };
        moPhien('/hoc', PHIEN(), undefined, {}, state);
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        key(' ');
        expect(screen.getByText('con số')).toBeTruthy();
        expect(screen.queryByText('number')).toBeNull();
    });

    it('tắt cả ba thứ tiếng thì báo cách bật lại', async () => {
        const state = initialState();
        state.settings = { ...state.settings, langs: { vi: false, en: false, zh: false } };
        moPhien('/hoc', PHIEN(), undefined, {}, state);
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        key(' ');
        expect(screen.getByText(/đang tắt nghĩa ở cả ba ngôn ngữ/)).toBeTruthy();
    });

    it('câu ví dụ hiện sau khi lật, kèm bản dịch tiếng Việt', async () => {
        moPhien('/hoc', phienMau([theHoc(1)]));
        await screen.findByRole('heading', { level: 1, name: 'das Brötchen' });
        expect(screen.queryByText('Ich möchte zwei Brötchen, bitte.')).toBeNull();
        key(' ');
        expect(screen.getByText('Ich möchte zwei Brötchen, bitte.')).toBeTruthy();
        expect(screen.getByText('Cho tôi hai cái bánh mì nhỏ.')).toBeTruthy();
    });

    it('trình duyệt không đọc được thành tiếng thì báo lỗi ngay dưới nút nghe', async () => {
        moPhien();
        fireEvent.click(await screen.findByRole('button', { name: 'Nghe (phím P)' }));
        expect(await screen.findByText('Trình duyệt này không hỗ trợ đọc thành tiếng.')).toBeTruthy();
    });
});

describe('Học khi mất mạng (PWA)', () => {
    const giay = () => Math.floor(Date.now() / 1000);
    const goiSoDem = () => ({
        topic: { slug: 'so-dem-tu-vung', name: 'Số đếm', collection: 'vocab' },
        timezone: 'UTC',
        new_per_session: 10,
        saved_at: giay() - 3600,
        cards: [{ ...theHoc(10, 2), due_at: giay() - 3600 }, theHoc(8), { ...theHoc(2, 3), due_at: giay() + 5 * 86400 }],
    });

    /** Mất mạng: lập phiên, gửi lượt (POST) không tới được máy chủ; các tuyến khác như giaApi. */
    function matMang(doi: Record<string, Tuyen> = {}): LanGoi[] {
        const goi = giaApi(doi);
        const fetchGia = globalThis.fetch;
        vi.stubGlobal(
            'fetch',
            vi.fn((url: string, init?: RequestInit) => (init?.method === 'POST' ? Promise.reject(new TypeError('Failed to fetch')) : fetchGia(url, init))),
        );
        return goi;
    }

    beforeEach(() => datLaiOfflineChoTest());

    it('chủ đề đã tải: lập phiên trên máy, báo đang học khi không có mạng; lượt chấm chờ gửi, không có mã phiên, gói đổi mức', async () => {
        giaApi({ 'GET /api/v1/hoc/tai/so-dem-tu-vung': () => ({ json: { data: goiSoDem() } }) });
        await taiChuDe('so-dem-tu-vung');
        matMang();
        renderApp('/hoc?chu-de=so-dem-tu-vung');

        // Ôn die Zahl (đến hạn), rồi từ mới zahlen; das Brot hạn 5 ngày nữa thì chưa
        expect(await screen.findByRole('heading', { level: 1, name: 'die Zahl' })).toBeTruthy();
        expect(counter()).toBe('1/2');
        expect(screen.getByText('Bạn đang học khi không có mạng. Kết quả được giữ trên máy và sẽ tự gửi khi có mạng.')).toBeTruthy();
        cham();
        expect(word()).toBe('zahlen');

        await waitFor(async () => expect((await cacLuot()).map((l) => [l.card_id, l.session_id, l.rating])).toEqual([[10, null, 2]]));
        await waitFor(async () => expect((await goiCua('so-dem-tu-vung'))?.cards[0].box).toBe(3));
    });

    it('có phiên dở cùng phạm vi (mở lúc có mạng): học tiếp từ thẻ chưa chấm, lượt chấm giữ mã phiên', async () => {
        // Phiên mẫu mở từ trước (giờ cố định): đặt lại là vừa mở hôm nay; die Zahl đã chấm trước lúc mất mạng
        await giuPhien({ ...PHIEN(), started_at: giay() - 1 }, phamVi(null, false, 'flashcard'));
        await danhDauDaCham(77, 10);
        matMang();
        renderApp('/hoc');

        expect(await screen.findByRole('heading', { level: 1, name: 'zahlen' })).toBeTruthy();
        expect(counter()).toBe('1/3');
        cham();
        await waitFor(async () => expect((await cacLuot()).map((l) => [l.card_id, l.session_id])).toEqual([[8, 77]]));
    });

    it('chưa tải chủ đề: báo không có mạng và cách tải chủ đề, có nút thử lại; có mạng lại thì vào phiên', async () => {
        matMang();
        renderApp('/hoc?chu-de=so-dem-tu-vung');
        expect(await screen.findByText(/Chủ đề này chưa tải về máy/)).toBeTruthy();
        expect(screen.getByText(/Tải để học khi không có mạng/)).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Về chủ đề' }).getAttribute('href')).toBe('/chu-de/so-dem-tu-vung');

        giaApi({ 'POST /api/v1/hoc/phien': () => ({ status: 201, json: { data: PHIEN() } }), 'POST /api/v1/hoc/luot-cham': nhan });
        fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
        expect(await screen.findByRole('heading', { level: 1, name: 'die Zahl' })).toBeTruthy();
    });

    it('bộ tự tạo chưa tải: báo theo bộ, link về trang bộ (G5)', async () => {
        matMang();
        renderApp('/hoc?chu-de=bo-7');
        expect(await screen.findByText(/Bộ này chưa tải về máy/)).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Về bộ thẻ' }).getAttribute('href')).toBe('/bo-the/7');
    });

    it('có mạng: phiên máy chủ lập được giữ trên máy, chấm thẻ nào đánh dấu thẻ đó, xong phiên thì bỏ', async () => {
        moPhien('/hoc', phienMau([theHoc(10, 2), theHoc(8)], { started_at: giay() - 1 }));
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        const pv = phamVi(null, false, 'flashcard');
        await waitFor(async () => expect((await phienDoCon(pv, giay(), 'UTC'))?.cards.map((c) => c.id)).toEqual([10, 8]));

        cham();
        await waitFor(async () => expect((await phienDoCon(pv, giay(), 'UTC'))?.cards.map((c) => c.id)).toEqual([8]));
        cham();
        await screen.findByText('Hoàn thành buổi học');
        await waitFor(async () => expect(await phienDoCon(pv, giay(), 'UTC')).toBeNull());
    });
});

describe('sessionLine: câu tổng kết phiên', () => {
    it('bỏ phần bằng 0', () => {
        expect(sessionLine(7, 0)).toBe('Bạn đã ôn 7 thẻ.');
        expect(sessionLine(3, 3)).toBe('Bạn đã học 3 từ mới.');
        expect(sessionLine(21, 9)).toBe('Bạn đã học 21 thẻ: 9 từ mới, 12 thẻ ôn.');
    });
});

describe('Học: tự tải chủ đề theo gói (G4 tuần 2)', () => {
    const mo = (toi: ReturnType<typeof toiFree>) => {
        giaCaches();
        const lan = giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toi } }),
            'POST /api/v1/hoc/phien': () => ({ status: 201, json: { data: PHIEN() } }),
            'GET /api/v1/hoc/tai/so-dem-tu-vung': () => ({ json: { data: { topic: { slug: 'so-dem-tu-vung', name: 'Số đếm', collection: 'vocab' }, timezone: 'Asia/Ho_Chi_Minh', new_per_session: 10, saved_at: 1795744800, cards: [theHoc(8)] } } }),
        });
        renderAppCoTaiKhoan('/hoc?chu-de=so-dem-tu-vung');
        return lan;
    };
    const daTai = (lan: LanGoi[]) => lan.some((g) => g.url.startsWith('/api/v1/hoc/tai/'));

    it('Premium: lập phiên xong thì tự tải chủ đề', async () => {
        const lan = mo(toiPremium());
        await screen.findByText(/^\d+\/\d+$/);
        await waitFor(() => expect(daTai(lan)).toBe(true));
    });

    it('lỗi: Free không tự tải', async () => {
        const lan = mo(toiFree());
        await screen.findByText(/^\d+\/\d+$/);
        await new Promise((r) => setTimeout(r, 50));
        expect(daTai(lan)).toBe(false);
    });
});

// Giao diện L, đợt 12 (docs/viec-giao-dien-l-dot-12.md mục 2.1): màn Hoàn thành buổi học có ảnh ăn mừng, tiến độ chủ đề, chuỗi ngày.
describe('Hoàn thành buổi học (đợt 12)', () => {
    const trangChuDe = (soChuaHoc: number, doi: Record<string, unknown> = {}) => () => ({
        json: {
            data: {
                topic: { slug: 'lw-k01b-woher-kommst-du', name: 'Woher kommst du? — Where are you from?', name_en: null, icon: null, collection: { code: 'vocab', name: 'Từ vựng' }, card_count: 10 },
                parent: null,
                group: null,
                levels: [],
                pos: [],
                progress: { due: 0, new: soChuaHoc, levels: [soChuaHoc, 10 - soChuaHoc, 0, 0, 0, 0] },
                cards: [],
                ...doi,
            },
            meta: { page: 1, per_page: 20, total: 0, pages: 1 },
        },
    });
    const PHIEN_CD = () => phienMau([theHoc(10, 2), theHoc(8), theHoc(2, 1), theHoc(9)], { topic: { slug: 'lw-k01b-woher-kommst-du', name: 'Woher kommst du? — Where are you from?' } });
    const cay = {
        collection: { code: 'vocab', name: 'Từ vựng' },
        topic_count: 0,
        card_count: 0,
        levels: [],
        pos: [],
        groups: [
            {
                slug: 'a1',
                name: 'A1',
                topic_count: 3,
                card_count: 30,
                learned_count: 0,
                parents: [
                    {
                        slug: 'lw-k01-hallo',
                        name: 'Hallo!',
                        topics: [
                            { slug: 'lw-k01a-guten-tag', name: 'Guten Tag!', icon: null, card_count: 10, learned_count: 10 },
                            { slug: 'lw-k01b-woher-kommst-du', name: 'Woher kommst du?', icon: null, card_count: 10, learned_count: 10 },
                            { slug: 'lw-k01c-khoa', name: 'Khoá', icon: null, card_count: 10, learned_count: 0, locked: true },
                            { slug: 'lw-k01d-buchstabieren', name: 'Buchstabieren und Zahlen — Spelling', icon: null, card_count: 10, learned_count: 0 },
                        ],
                    },
                ],
            },
        ],
    };

    it('ảnh bìa theo chương, tên chủ đề ngắn, thẻ tiến độ chủ đề, chuỗi bảy ngày; huy hiệu mới đang ẩn (đợt 27); nút Đóng thoát', async () => {
        moPhien('/hoc?chu-de=lw-k01b-woher-kommst-du', PHIEN_CD(), { review: 0, new: 3 }, {
            'GET /api/v1/chu-de/lw-k01b-woher-kommst-du': trangChuDe(4),
            'GET /api/v1/hom-nay': () => ({ json: { data: homNayMau({ streak: 6, badges_today: ['first_session'] }) } }),
        });
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        for (let i = 0; i < 4; i++) cham('3');
        const h1 = screen.getByRole('heading', { level: 1, name: 'Hoàn thành buổi học' });
        expect(document.activeElement).toBe(h1);
        const mung = document.querySelector('[data-mung]') as HTMLElement;
        expect(mung.dataset.mung).toBe('thuong');
        expect(mung.querySelector('img')?.getAttribute('src')).toBe('/anh/bia/ch-01-600.jpg');
        expect(within(mung).getByText('Woher kommst du?').getAttribute('lang')).toBe('de');
        // 2 thẻ mới trong phiên: thanh chạy từ 4 lên 6 từ
        expect((await screen.findByRole('img', { name: 'Woher kommst du?: 6/10 từ, thêm 2' })).getAttribute('data-tien-do-xong')).not.toBeNull();
        expect(await screen.findByText('Chuỗi 6 ngày, Hôm nay đã học')).toBeTruthy();
        expect(document.querySelectorAll('[data-tuan-hoc] [data-ngay]')).toHaveLength(7);
        expect(document.querySelector('[data-tuan-hoc] [data-ngay="nay"]')).toBeTruthy();
        expect(screen.queryByText(/Huy hiệu mới/)).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Đóng' }));
        await waitFor(() => expect(where()).toBe('/chu-de/lw-k01b-woher-kommst-du'));
    });

    it('học hết chủ đề: bản lớn, "Xong chủ đề!", nút Chủ đề tiếp theo bỏ qua chủ đề khoá', async () => {
        moPhien('/hoc?chu-de=lw-k01b-woher-kommst-du', PHIEN_CD(), { review: 0, new: 0 }, {
            'GET /api/v1/chu-de/lw-k01b-woher-kommst-du': trangChuDe(0),
            'GET /api/v1/chu-de?bo=vocab': () => ({ json: { data: cay } }),
        });
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        for (let i = 0; i < 4; i++) cham('3');
        expect(await screen.findByRole('heading', { level: 1, name: 'Hoàn thành chủ đề!' })).toBeTruthy();
        expect((document.querySelector('[data-mung]') as HTMLElement).dataset.mung).toBe('lon');
        expect(screen.getByText('Woher kommst du? · 10/10 từ')).toBeTruthy();
        const ke = await screen.findByRole('link', { name: /^Chủ đề tiếp theo/ });
        expect(ke.getAttribute('href')).toBe('/chu-de/lw-k01d-buchstabieren');
        expect(ke.textContent).toBe('Chủ đề tiếp theoBuchstabieren und Zahlen');
    });

    it('bộ thẻ hay API lỗi: không có thẻ tiến độ chủ đề, không có chuỗi; ảnh đỉnh núi khi không có bìa', async () => {
        moPhien('/hoc', PHIEN(), { review: 0, new: 3 }, { 'GET /api/v1/hom-nay': () => ({ status: 500, json: null }) });
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        for (let i = 0; i < 4; i++) cham('3');
        await screen.findByRole('link', { name: /^Học thêm/ });
        expect(document.querySelector('[data-mung] img')?.getAttribute('src')).toBe('/anh/bia/dinh-nui-600.jpg');
        expect(document.querySelector('[data-tien-do-xong]')).toBeNull();
        expect(document.querySelector('[data-tuan-hoc]')).toBeNull();
    });
});
