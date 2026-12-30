// Lộ trình học đợt 4: màn bài kiểm tra xếp trình độ /khoa-hoc/xep-trinh-do. Dữ liệu giả tự viết.
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CauBaiTap } from '../../lib/baiTap';
import { giaApi, toiMau, type Tuyen } from '../../../test/fakeApi';
import { renderAppCoTaiKhoan } from '../../../test/render';

afterEach(() => {
    vi.unstubAllGlobals();
});

const cau = (id: number, dung = 'Haus'): CauBaiTap => ({
    id,
    kind: 'mc',
    prompt: `Frage ${id}: Das ist ein ____.`,
    answers: [dung],
    options: ['Haus', 'Hund', 'Katze'],
    hint: null,
    explanation: null,
    label: null,
    instr: null,
    case_sensitive: false,
    bank: null,
    tokens: null,
    lead: null,
    frag: [],
    set: { slug: 'st', title: 'Selbsttest', group: null, note: null },
});

/** Mỗi cấp: số câu (0 = không có câu), need; locked là cấp khoá với gói. */
function moXep(capCau: Record<number, number>, need = 2, locked: number[] = [], them: Record<string, Tuyen> = {}, toi = toiMau()) {
    const levels = Object.keys(capCau).map(Number);
    return giaApi({
        'GET /api/v1/toi': () => ({ json: { data: toi } }),
        'GET /api/v1/khoa-hoc/xep-trinh-do': (_, u) => {
            const cap = Number(u.searchParams.get('cap'));
            if (!(cap in capCau)) return { status: 422, json: { message: '', errors: { cap: ['x'] } } };
            const n = capCau[cap];
            return { json: { data: { level: cap, questions: Array.from({ length: n }, (_, i) => cau(cap * 100 + i)) }, meta: { need: n === 0 ? 0 : need, levels, locked } } };
        },
        'PUT /api/v1/khoa-hoc/trinh-do': (b) => ({ json: { data: { level: (b as { level: number }).level, next: null } } }),
        'GET /api/v1/khoa-hoc': () => ({ json: { data: { chapters: [] }, meta: { done: {}, next: null, level: null, levels } } }),
        ...them,
    });
}

const batDau = async () => {
    fireEvent.click(await screen.findByRole('button', { name: 'Bắt đầu' }));
    await screen.findByRole('radio', { name: 'Haus' });
};
const dung = () => {
    fireEvent.click(screen.getByRole('radio', { name: 'Haus' }));
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp' }));
};
const chuaBiet = () => fireEvent.click(screen.getByRole('button', { name: 'Chưa biết' }));

describe('Bài kiểm tra xếp trình độ', () => {
    it('A1 vững, A2 trượt sớm: gợi ý A2, dòng từng vòng, focus vào tiêu đề; Bắt đầu ở A2 lưu trình độ rồi về Lộ trình', async () => {
        const goi = moXep({ 1: 3, 2: 3 });
        renderAppCoTaiKhoan('/khoa-hoc/xep-trinh-do');
        expect(screen.queryByRole('navigation', { name: /chính|Main/ })).toBeNull();
        await batDau();
        expect(screen.getByText('A1 · Câu 1/3')).toBeTruthy();
        expect(screen.getByRole('img', { name: 'Đang kiểm tra trình độ A1' })).toBeTruthy();
        expect((screen.getByRole('button', { name: 'Tiếp' }) as HTMLButtonElement).disabled).toBe(true);
        dung();
        dung();
        // Đủ 2 câu đúng: sang A2
        await screen.findByText('A2 · Câu 1/3');
        chuaBiet();
        chuaBiet();
        const h = await screen.findByRole('heading', { level: 1, name: 'Bạn nên bắt đầu từ A2' });
        await waitFor(() => expect(document.activeElement).toBe(h));
        expect(screen.getByText('A1: đúng 2/2 câu đã làm · vững')).toBeTruthy();
        expect(screen.getByText('A2: đúng 0/2 câu đã làm · chưa vững')).toBeTruthy();

        fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu từ A2' }));
        await waitFor(() => expect(goi.some((g) => g.method === 'PUT')).toBe(true));
        expect(goi.find((g) => g.method === 'PUT')?.body).toEqual({ level: 2 });
        await waitFor(() => expect(screen.queryByRole('heading', { name: /Gợi ý/ })).toBeNull());
    });

    it('PUT lỗi: báo lỗi, ở lại', async () => {
        moXep({ 1: 2 }, 2, [], { 'PUT /api/v1/khoa-hoc/trinh-do': () => ({ status: 500, json: { message: '' } }) });
        renderAppCoTaiKhoan('/khoa-hoc/xep-trinh-do');
        await batDau();
        chuaBiet();
        await screen.findByRole('heading', { name: 'Bạn nên bắt đầu từ A1' });
        fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu từ A1' }));
        expect(await screen.findByRole('alert')).toBeTruthy();
        expect(screen.getByRole('heading', { name: 'Bạn nên bắt đầu từ A1' })).toBeTruthy();
    });

    it('khách: link tới chặng gợi ý, không gửi PUT', async () => {
        const goi = moXep({ 1: 2, 2: 2 }, 2, [], {}, toiMau({ guest: true }));
        renderAppCoTaiKhoan('/khoa-hoc/xep-trinh-do');
        await batDau();
        dung();
        dung();
        await screen.findByText('A2 · Câu 1/2');
        chuaBiet();
        await screen.findByRole('heading', { name: 'Bạn nên bắt đầu từ A2' });
        expect(screen.getByRole('link', { name: 'Bắt đầu từ A2' }).getAttribute('href')).toBe('/khoa-hoc?cap=A2');
        expect(goi.some((g) => g.method === 'PUT')).toBe(false);
    });

    it('vững mọi cấp: gợi ý cấp cao nhất, câu vững hết; cấp khoá với gói: Cần gói Premium', async () => {
        moXep({ 1: 1, 2: 1 }, 1, [2]);
        renderAppCoTaiKhoan('/khoa-hoc/xep-trinh-do');
        await batDau();
        dung();
        await screen.findByText('A2 · Câu 1/1');
        dung();
        await screen.findByRole('heading', { name: 'Bạn nên bắt đầu từ A2' });
        expect(screen.getByText('Bạn nắm vững mọi trình độ đã kiểm tra.')).toBeTruthy();
        expect(screen.getByText('Cần gói Premium')).toBeTruthy();
    });

    it('cấp kế không có câu: gợi ý cấp đó, dòng chưa có câu', async () => {
        moXep({ 1: 1, 2: 0 }, 1);
        renderAppCoTaiKhoan('/khoa-hoc/xep-trinh-do');
        await batDau();
        dung();
        await screen.findByRole('heading', { name: 'Bạn nên bắt đầu từ A2' });
        expect(screen.getByText('A2: chưa có câu kiểm tra')).toBeTruthy();
        expect(screen.queryByText('Bạn nắm vững mọi trình độ đã kiểm tra.')).toBeNull();
    });

    it('cấp đầu không có câu hay API 422: chưa có câu, link tự chọn; API 500: thử lại được', async () => {
        moXep({ 1: 0 });
        const r1 = renderAppCoTaiKhoan('/khoa-hoc/xep-trinh-do');
        fireEvent.click(await screen.findByRole('button', { name: 'Bắt đầu' }));
        expect(await screen.findByText('Chưa có câu kiểm tra. Bạn hãy tự chọn trình độ.')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Tự chọn trình độ' }).getAttribute('href')).toBe('/khoa-hoc');
        r1.unmount();

        moXep({ 2: 2 });
        const r2 = renderAppCoTaiKhoan('/khoa-hoc/xep-trinh-do');
        fireEvent.click(await screen.findByRole('button', { name: 'Bắt đầu' }));
        expect(await screen.findByText('Chưa có câu kiểm tra. Bạn hãy tự chọn trình độ.')).toBeTruthy();
        r2.unmount();

        let lan = 0;
        moXep({ 1: 1 }, 1, [], {
            'GET /api/v1/khoa-hoc/xep-trinh-do': () => {
                lan++;
                return lan === 1
                    ? { status: 500, json: { message: '' } }
                    : { json: { data: { level: 1, questions: [cau(1)] }, meta: { need: 1, levels: [1], locked: [] } } };
            },
        });
        renderAppCoTaiKhoan('/khoa-hoc/xep-trinh-do');
        fireEvent.click(await screen.findByRole('button', { name: 'Bắt đầu' }));
        fireEvent.click(await screen.findByRole('button', { name: /Thử lại/ }));
        expect(await screen.findByRole('radio', { name: 'Haus' })).toBeTruthy();
    });

    it('Làm lại về màn mở đầu và gọi API lại', async () => {
        const goi = moXep({ 1: 1 }, 1);
        renderAppCoTaiKhoan('/khoa-hoc/xep-trinh-do');
        await batDau();
        chuaBiet();
        await screen.findByRole('heading', { name: 'Bạn nên bắt đầu từ A1' });
        fireEvent.click(screen.getByRole('button', { name: 'Làm lại bài kiểm tra' }));
        await batDau();
        expect(goi.filter((g) => g.url.includes('xep-trinh-do'))).toHaveLength(2);
    });
});
