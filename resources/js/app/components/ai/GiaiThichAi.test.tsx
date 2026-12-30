import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GiaiThichTu, TrangThaiAi } from '../../lib/ai';
import { quenDaTai } from '../../lib/useApi';
import { META, SAN_SANG } from '../../../test/aiGia';
import { toiMau, type LanGoi, type Tuyen } from '../../../test/fakeApi';
import { fakeSpeech } from '../../../test/fakeSpeech';
import { giaNoiDung, phienMau, theHoc, tuyenThe } from '../../../test/noiDungGia';
import { renderAppCoTaiKhoan } from '../../../test/render';

// Lời giải thích từ do AI viết (người dùng 26/12/2026, docs/viec-giai-thich-chung.md): nằm trong tab Nghĩa và ví dụ, lưu một lần cho mọi người.
// Kết quả luôn hiện như chữ, lỗi nói rõ (mục tự kiểm 2 của G2, phần giao diện).

const KET_QUA: GiaiThichTu = {
    id: 31,
    meaning: 'Bánh mì nhỏ, ổ tròn.',
    usage: 'Dùng khi mua bánh buổi sáng: "zwei Brötchen, bitte".',
    examples: [
        { de: 'Die Brötchen sind noch warm.', vi: 'Bánh vẫn còn nóng.' },
        { de: 'Ich möchte zwei Brötchen, bitte!', vi: 'Cho tôi hai cái bánh.' },
    ],
    common_mistakes: ['Thêm đuôi -s: "die Brötchens" là sai.', 'Quên mạo từ "das".'],
    reviewed: false,
};
const DUONG = '/api/v1/ai/giai-thich-tu';

async function mo(doi: Record<string, Tuyen> = {}, ai: TrangThaiAi = SAN_SANG, toi: object = {}): Promise<LanGoi[]> {
    const goi = giaNoiDung({
        ...tuyenThe(1),
        'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai, ...toi }) } }),
        [`POST ${DUONG}`]: () => ({ json: { data: KET_QUA, meta: META } }),
        ...doi,
    });
    renderAppCoTaiKhoan('/tu/1');
    await screen.findByRole('heading', { level: 1 });
    await waitFor(() => expect(goi.some((g) => g.url === '/api/v1/toi')).toBe(true));
    await act(async () => {});
    return goi;
}
const nut = () => screen.queryByRole('button', { name: /^Giải thích từ này/ });
const bam = () => fireEvent.click(nut() as HTMLElement);
const khoi = () => document.querySelector('[data-giai-thich-ai]') as HTMLElement;
const daHoi = (goi: LanGoi[]) => goi.filter((g) => g.url === DUONG);

beforeEach(() => {
    quenDaTai();
    fakeSpeech();
});

describe('Trang thẻ: từ chưa có lời giải thích', () => {
    it('dòng mời nằm trong tab Nghĩa và ví dụ, sau câu ví dụ; không còn tab Hỏi AI', async () => {
        await mo();
        expect(screen.getAllByRole('tab').map((x) => x.textContent)).toEqual(['Nghĩa và ví dụ', 'Ngữ pháp', 'Ghi chú']);
        const panel = screen.getByRole('tabpanel');
        const moi = within(panel).getByRole('button', { name: /^Giải thích từ này/ });
        expect(moi.textContent).toBe('Giải thích từ nàyCách dùng, lỗi thường gặp, ví dụ');
        const viDu = panel.querySelector('[data-vi-du]') as HTMLElement;
        expect(viDu.compareDocumentPosition(moi) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('bấm: khung chờ ở đúng chỗ, tiêu điểm ở lại khối; rồi hiện nghĩa, cách dùng, lỗi hay gặp, thêm ví dụ; gửi đúng mã thẻ', async () => {
        const goi = await mo();
        bam();
        expect(screen.getByText('AI đang viết lời giải thích…')).toBeTruthy();
        expect(nut()).toBeNull();
        expect(document.activeElement).toBe(khoi());

        expect(await screen.findByText('Bánh mì nhỏ, ổ tròn.')).toBeTruthy();
        const k = khoi();
        expect(k.getAttribute('aria-live')).toBe('polite');
        expect(k.contains(document.activeElement)).toBe(true);
        expect(within(k).getByRole('heading', { level: 2 }).textContent).toBe('AI giải thích');
        expect(within(k).getByRole('heading', { level: 3 }).textContent).toBe('Thêm ví dụ');
        expect(k.querySelector('[data-ghi-chu="loi-hay-gap"]')?.textContent).toBe('Lỗi thường gặpThêm đuôi -s: die Brötchens là sai.Quên mạo từ das.');
        expect([...k.querySelectorAll('strong')].map((x) => x.textContent)).toEqual(['zwei Brötchen, bitte', 'die Brötchens', 'das']);
        expect(within(k).getByText('Nội dung do AI viết, có thể có sai sót.')).toBeTruthy();
        expect(screen.queryByText('AI đang viết lời giải thích…')).toBeNull();
        expect(daHoi(goi).map((g) => g.body)).toEqual([{ card_id: 1 }]);
    });

    it('câu ví dụ mà thẻ đã có thì không lặp lại; câu mới có nút nghe, bấm chữ để tra, không có nút đọc theo', async () => {
        await mo();
        bam();
        await screen.findByText('Bánh mì nhỏ, ổ tròn.');
        // Thẻ mẫu 1 đã có "Ich möchte zwei Brötchen, bitte."
        const cau = [...khoi().querySelectorAll('[data-vi-du]')];
        expect(cau).toHaveLength(1);
        expect(cau[0].textContent).toContain('Die Brötchen sind noch warm.');
        expect(within(cau[0] as HTMLElement).getByRole('button', { name: 'Nghe câu ví dụ' })).toBeTruthy();
        expect(within(cau[0] as HTMLElement).getByRole('group', { name: 'Bấm vào một từ trong câu để tra nghĩa.' })).toBeTruthy();
        expect(within(cau[0] as HTMLElement).queryByRole('button', { name: /chấm phát âm/ })).toBeNull();
        expect(cau[0].querySelector('[lang="vi"]')?.textContent).toBe('Bánh vẫn còn nóng.');
    });

    it('sang tab khác rồi về, hay sang thẻ khác rồi về: vẫn còn, không hỏi lại', async () => {
        // Như máy chủ thật: hỏi xong thì GET của thẻ có luôn bản đã lưu
        let luu: Record<string, Tuyen> = tuyenThe(1);
        const goi = await mo({
            ...tuyenThe(2),
            'GET /api/v1/the/1': (b, u) => luu['GET /api/v1/the/1'](b, u),
            [`POST ${DUONG}`]: () => {
                luu = tuyenThe(1, { ai_explain: KET_QUA });
                return { json: { data: KET_QUA, meta: META } };
            },
        });
        bam();
        await screen.findByText('Bánh mì nhỏ, ổ tròn.');
        fireEvent.click(screen.getByRole('tab', { name: 'Ghi chú' }));
        expect(screen.queryByText('Bánh mì nhỏ, ổ tròn.')).toBeNull();
        fireEvent.click(screen.getByRole('tab', { name: 'Nghĩa và ví dụ' }));
        expect(screen.getByText('Bánh mì nhỏ, ổ tròn.')).toBeTruthy();
        fireEvent.keyDown(document.body, { key: 'ArrowRight' });
        await waitFor(() => expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('das Brot'));
        expect(screen.queryByText('Bánh mì nhỏ, ổ tròn.')).toBeNull();
        fireEvent.keyDown(document.body, { key: 'ArrowLeft' });
        await waitFor(() => expect(screen.getByText('Bánh mì nhỏ, ổ tròn.')).toBeTruthy());
        expect(daHoi(goi)).toHaveLength(1);
    });

    it('phần rỗng bị ẩn; chữ có thẻ HTML hiện nguyên văn, không sinh phần tử; một lỗi thì không thành danh sách', async () => {
        await mo({ [`POST ${DUONG}`]: () => ({ json: { data: { ...KET_QUA, meaning: '<b>x</b><script>alert(1)</script>', usage: '', examples: [], common_mistakes: ['Chỉ một lỗi.'] }, meta: META } }) });
        bam();
        expect(await screen.findByText('<b>x</b><script>alert(1)</script>')).toBeTruthy();
        const k = khoi();
        expect(k.querySelector('script, b')).toBeNull();
        expect(within(k).queryByRole('heading', { level: 3 })).toBeNull();
        expect(within(k).queryByRole('list')).toBeNull();
        expect(within(k).getByText('Chỉ một lỗi.')).toBeTruthy();
    });

    it('còn ít lượt thì dòng mời nói số lượt; hết thì nói đã hết; không giới hạn hay còn nhiều thì nói sẽ có gì', async () => {
        for (const [limit, used, chu] of [[5, 2, 'Còn 3 lượt AI hôm nay.'], [5, 5, 'Bạn đã dùng hết lượt AI hôm nay.'], [50, 3, 'Cách dùng, lỗi thường gặp, ví dụ'], [-1, 90, 'Cách dùng, lỗi thường gặp, ví dụ']] as const) {
            await mo({}, { ...SAN_SANG, limit, used } as TrangThaiAi);
            expect(nut()?.textContent).toBe(`Giải thích từ này${chu}`);
            cleanup();
            quenDaTai();
        }
    });

    it('AI vừa viết thì số lượt đã dùng của tài khoản đổi theo: từ kế tiếp hiện đúng số còn lại; lấy bản có sẵn thì không đổi', async () => {
        const luot = { cached: false };
        await mo({ ...tuyenThe(2), [`POST ${DUONG}`]: () => ({ json: { data: KET_QUA, meta: { ...META, ...luot, limit: 5, used: 4 } } }) }, { ...SAN_SANG, limit: 5, used: 1 } as TrangThaiAi);
        expect(nut()?.textContent).toContain('Còn 4 lượt AI hôm nay.');
        bam();
        await screen.findByText('Bánh mì nhỏ, ổ tròn.');
        fireEvent.keyDown(document.body, { key: 'ArrowRight' });
        await waitFor(() => expect(nut()?.textContent).toContain('Còn 1 lượt AI hôm nay.'));

        luot.cached = true;
        bam();
        await screen.findByText('Bánh mì nhỏ, ổ tròn.');
        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('das Brot');
    });
});

describe('Trang thẻ: lỗi khi hỏi', () => {
    it('hết lượt: chữ của máy chủ và giờ có lượt mới theo múi giờ tài khoản; không có nút Thử lại; dòng mời còn đó và nhận lại tiêu điểm', async () => {
        await mo({ [`POST ${DUONG}`]: () => ({ status: 429, json: { code: 'ai_het_luot', message: 'Bạn đã dùng hết lượt AI hôm nay.', reset_at: 1764262800, limit: 50 } }) });
        bam();
        const loi = await screen.findByRole('alert');
        expect(within(loi).getByText('Bạn đã dùng hết lượt AI hôm nay.')).toBeTruthy();
        expect(within(loi).getByText('Sẽ có lượt mới lúc 00:00.')).toBeTruthy();
        expect(within(loi).queryByRole('button', { name: 'Thử lại' })).toBeNull();
        expect(nut()).toBeTruthy();
        expect(khoi().contains(document.activeElement)).toBe(true);
    });

    it('hết ngân sách tháng: chữ của máy chủ, không có giờ có lượt mới, không có nút Thử lại', async () => {
        await mo({ [`POST ${DUONG}`]: () => ({ status: 503, json: { code: 'ai_het_ngan_sach', message: 'AI tạm nghỉ vì đã dùng hết ngân sách của tháng này.', reset_at: 1764262800 } }) });
        bam();
        const loi = await screen.findByRole('alert');
        expect(loi.textContent).toBe('AI tạm nghỉ vì đã dùng hết ngân sách của tháng này.');
        expect(within(loi).queryByRole('button')).toBeNull();
    });

    it('quá tải: chữ của máy chủ và nút Thử lại gọi lại, được thì hiện lời giải thích', async () => {
        let lan = 0;
        const goi = await mo({ [`POST ${DUONG}`]: () => (++lan === 1 ? { status: 503, json: { code: 'ai_qua_tai', message: 'AI đang quá tải. Bạn thử lại sau ít phút nhé.' } } : { json: { data: KET_QUA, meta: META } }) });
        bam();
        const loi = await screen.findByRole('alert');
        expect(within(loi).getByText('AI đang quá tải. Bạn thử lại sau ít phút nhé.')).toBeTruthy();
        fireEvent.click(within(loi).getByRole('button', { name: 'Thử lại' }));
        expect(await screen.findByText('Bánh mì nhỏ, ổ tròn.')).toBeTruthy();
        expect(screen.queryByRole('alert')).toBeNull();
        expect(daHoi(goi)).toHaveLength(2);
    });

    it('mất mạng: báo cần có mạng', async () => {
        await mo();
        const goc = globalThis.fetch;
        vi.stubGlobal('fetch', (url: string, init?: RequestInit) => (url.includes('/ai/') ? Promise.reject(new TypeError('Failed to fetch')) : goc(url, init)));
        bam();
        expect((await screen.findByRole('alert')).textContent).toContain('Cần có mạng để hỏi AI.');
    });

    it('máy chủ báo cần đồng ý lại: tải lại hồ sơ, báo rõ; bấm lần nữa thì mở bước đồng ý', async () => {
        let lanToi = 0;
        const goi = await mo({
            'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai: ++lanToi === 1 ? SAN_SANG : { state: 'need_consent', min_age: 18, consent_version: '2026-11' } }) } }),
            [`POST ${DUONG}`]: () => ({ status: 403, json: { code: 'ai_can_dong_y', message: 'Bạn cần đồng ý gửi nội dung cho AI trước khi dùng.' } }),
        });
        bam();
        expect((await screen.findByRole('alert')).textContent).toContain('Bạn cần đồng ý');
        await waitFor(() => expect(goi.filter((g) => g.url === '/api/v1/toi')).toHaveLength(2));
        await act(async () => {});
        bam();
        expect(await screen.findByRole('heading', { name: 'Trước khi dùng AI' })).toBeTruthy();
        expect(daHoi(goi)).toHaveLength(1);
    });
});

describe('Trang thẻ: từ đã có lời giải thích', () => {
    it.each([
        ['người chưa mở AI', { state: 'hidden' } as TrangThaiAi],
        ['người chưa đủ tuổi dùng AI', { state: 'underage', min_age: 18 } as TrangThaiAi],
        ['người chưa đồng ý', { state: 'need_consent', min_age: 18, consent_version: 'x' } as TrangThaiAi],
        ['người dùng AI', SAN_SANG],
    ])('%s: thấy ngay, không phải bấm, không hỏi AI', async (_ten, ai) => {
        const goi = await mo(tuyenThe(1, { ai_explain: KET_QUA }), ai);
        expect(within(screen.getByRole('tabpanel')).getByText('Bánh mì nhỏ, ổ tròn.')).toBeTruthy();
        expect(nut()).toBeNull();
        expect(daHoi(goi)).toHaveLength(0);
    });

    it('chưa có lời giải thích mà AI chưa mở hay chưa đủ tuổi: không có gì, không có khung trống', async () => {
        for (const ai of [{ state: 'hidden' }, { state: 'underage', min_age: 18 }] as TrangThaiAi[]) {
            await mo({}, ai);
            expect(khoi()).toBeNull();
            cleanup();
            quenDaTai();
        }
    });

    it('bản quản trị đã duyệt: tên là Giải thích thêm, không còn lời nhắc AI có thể sai', async () => {
        await mo(tuyenThe(1, { ai_explain: { ...KET_QUA, reviewed: true } }));
        expect(within(khoi()).getByRole('heading', { level: 2 }).textContent).toBe('Giải thích thêm');
        expect(screen.queryByText('Nội dung do AI viết, có thể có sai sót.')).toBeNull();
        expect(within(khoi()).queryByRole('button', { name: /^Báo lỗi/ })).toBeNull();
    });

    it('Báo lỗi ở cuối khối: gửi đúng lời giải thích, cảm ơn, đóng thì tiêu điểm về nút', async () => {
        const goi = await mo({ ...tuyenThe(1, { ai_explain: KET_QUA }), 'POST /api/v1/bao-loi': () => ({ status: 201, json: { data: { id: 5 } } }) });
        // Tên đọc nói rõ báo lỗi cái gì, để không trùng với Báo lỗi trong phiếu ba chấm
        const bao = within(khoi()).getByRole('button', { name: 'Báo lỗi lời giải thích' });
        expect(bao.textContent).toBe('Báo lỗi');
        bao.focus();
        fireEvent.click(bao);
        const phieu = screen.getByRole('dialog', { name: 'Báo lỗi' });
        expect(within(phieu).queryByRole('group', { name: 'Lỗi nằm ở đâu?' })).toBeNull();
        fireEvent.click(within(phieu).getByRole('radio', { name: 'Sai nghĩa' }));
        fireEvent.click(within(phieu).getByRole('button', { name: 'Gửi báo lỗi' }));
        expect(await within(phieu).findByText('Đã gửi. Cảm ơn bạn.')).toBeTruthy();
        expect(goi.find((g) => g.url === '/api/v1/bao-loi')?.body).toEqual({ target_type: 'card_ai', target_id: 31, reason: 'wrong_meaning', message: null });
        const dongLai = within(phieu).getAllByRole('button', { name: 'Đóng' }).at(-1) as HTMLElement;
        expect(document.activeElement).toBe(dongLai);
        fireEvent.click(dongLai);
        await waitFor(() => expect(document.activeElement).toBe(bao));
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('khách xem thử thấy lời giải thích nhưng không có nút Báo lỗi', async () => {
        await mo(tuyenThe(1, { ai_explain: KET_QUA }), { state: 'hidden' }, { guest: true });
        expect(screen.getByText('Nội dung do AI viết, có thể có sai sót.')).toBeTruthy();
        expect(within(khoi()).queryByRole('button', { name: /^Báo lỗi/ })).toBeNull();
    });

    it('phiếu ba chấm: Báo lỗi có thêm lựa chọn Lời giải thích của AI', async () => {
        const goi = await mo({ ...tuyenThe(1, { ai_explain: KET_QUA }), 'POST /api/v1/bao-loi': () => ({ status: 201, json: { data: { id: 5 } } }) });
        fireEvent.click(screen.getByRole('button', { name: 'Thêm lựa chọn' }));
        fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Báo lỗi' }));
        const phieu = screen.getByRole('dialog', { name: 'Báo lỗi' });
        fireEvent.click(within(phieu).getByRole('radio', { name: 'Lời giải thích của AI' }));
        fireEvent.click(within(phieu).getByRole('radio', { name: 'Ngữ pháp' }));
        fireEvent.click(within(phieu).getByRole('button', { name: 'Gửi báo lỗi' }));
        await within(phieu).findByText('Đã gửi. Cảm ơn bạn.');
        expect(goi.find((g) => g.url === '/api/v1/bao-loi')?.body).toEqual({ target_type: 'card_ai', target_id: 31, reason: 'grammar', message: null });
    });
});

describe('Trong phiên học', () => {
    const phien = (the: object, ai: TrangThaiAi, tuDong = false) => {
        const goi = giaNoiDung({
            'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai, settings: { ...toiMau().settings, ai_auto_explain: tuDong } }) } }),
            'POST /api/v1/hoc/phien': () => ({ status: 201, json: { data: phienMau([{ ...theHoc(1), ...the }], { mode: 'typing' }) } }),
            'GET /api/v1/hoc/con-lai': () => ({ json: { data: { review: 0, new: 0 } } }),
            [`POST ${DUONG}`]: () => ({ json: { data: KET_QUA, meta: { ...META, cached: true } } }),
        });
        renderAppCoTaiKhoan('/hoc?che-do=typing');
        return goi;
    };
    const goSai = async () => {
        const o = await screen.findByRole('textbox', { name: 'Câu trả lời' });
        fireEvent.change(o, { target: { value: 'khong-phai' } });
        fireEvent.keyDown(o, { key: 'Enter' });
        await act(async () => {});
    };

    it('thẻ đã có lời giải thích: người chưa mở AI cũng có nút, bấm thì hiện; câu ví dụ của thẻ không lặp lại', async () => {
        const goi = phien({ ai_explained: true }, { state: 'hidden' });
        await goSai();
        bam();
        expect(await screen.findByText('Bánh mì nhỏ, ổ tròn.')).toBeTruthy();
        expect(within(khoi()).getByText('Die Brötchen sind noch warm.').getAttribute('lang')).toBe('de');
        expect(within(khoi()).queryByText('Ich möchte zwei Brötchen, bitte!')).toBeNull();
        expect(within(khoi()).getByText('Nội dung do AI viết, có thể có sai sót.')).toBeTruthy();
        expect(daHoi(goi).map((g) => g.body)).toEqual([{ card_id: 1 }]);
    });

    it('thẻ chưa có mà AI chưa mở, và thẻ tự viết: không có nút', async () => {
        phien({}, { state: 'hidden' });
        await goSai();
        expect(nut()).toBeNull();
        cleanup();

        phien({ own: true }, SAN_SANG);
        await goSai();
        expect(nut()).toBeNull();
    });

    it('bật tự giải thích: trả lời sai thì tự hỏi đúng một lần', async () => {
        const goi = phien({}, SAN_SANG, true);
        await goSai();
        expect(await screen.findByText('Bánh mì nhỏ, ổ tròn.')).toBeTruthy();
        expect(daHoi(goi)).toHaveLength(1);
    });
});
