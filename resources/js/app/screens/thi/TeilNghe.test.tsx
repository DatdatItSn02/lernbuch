// Đề thi thử đợt 26: phần Nghe của chế độ thi. Bài nghe tự phát đúng số lần, không dừng, không tua, không nghe lại, không lời thoại.
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { SpeakResult } from '../../lib/speech';
import type { PhanNghe } from '../../lib/thi/deThi';
import type { NguonDoc } from '../../lib/thi/mayNgheThi';
import type { NgheTT } from '../../lib/thi/trangThai';
import { deThiMau } from '../../../test/deThiGia';
import { renderWith } from '../../../test/render';
import { TeilNghe } from './TeilNghe';

const P = deThiMau().phan[0] as PhanNghe;

/** Nguồn đọc do test điều khiển: mỗi câu đọc chờ test bấm xong (hoặc lỗi); mỗi quãng nghỉ cũng vậy. */
function nguonTay() {
    const doc: { chu: string; xong: (kq: SpeakResult) => void }[] = [];
    const nghi: { ms: number; xong: (v: boolean) => void }[] = [];
    const nguon: NguonDoc = {
        doc: (c) => new Promise((xong) => doc.push({ chu: c.chu, xong })),
        nghi: (ms) => new Promise((xong) => nghi.push({ ms, xong })),
        huy: vi.fn(),
    };
    return { nguon, doc, nghi };
}

function mo(p: PhanNghe = P, dau: NgheTT = { tt: 'cho', i: 0, l: 1 }) {
    const tay = nguonTay();
    const tienDo: NgheTT[] = [];
    const onChon = vi.fn();
    function May() {
        const [tt, setTt] = useState(dau);
        const tieuDe = useRef<HTMLHeadingElement>(null);
        return (
            <TeilNghe
                p={p}
                tl={{}}
                tt={tt}
                tieuDe={tieuDe}
                onChon={onChon}
                onTienDo={(s) => {
                    tienDo.push(s);
                    setTt(s);
                }}
                taoNguon={() => tay.nguon}
            />
        );
    }
    const ra = renderWith(<May />);
    return { ...tay, tienDo, onChon, ...ra };
}

const may = () => document.querySelector('[data-may-nghe]') as HTMLElement;
/** Đọc xong câu đang đọc (câu mới nhất chưa xong) với kết quả kq. */
async function docXong(doc: ReturnType<typeof nguonTay>['doc'], thu: number, kq: SpeakResult = 'ok') {
    await waitFor(() => expect(doc.length).toBeGreaterThan(thu));
    await act(async () => doc[thu].xong(kq));
}
async function nghiXong(nghi: ReturnType<typeof nguonTay>['nghi'], thu: number) {
    await waitFor(() => expect(nghi.length).toBeGreaterThan(thu));
    await act(async () => nghi[thu].xong(true));
}
const dangNghe = () => [...document.querySelectorAll<HTMLElement>('[data-cau]')].filter((li) => li.querySelector('[data-dang-nghe]')).map((li) => li.dataset.cau);

describe('TeilNghe', () => {
    it('trước khi nghe: số đoạn, số lần, một nút Nghe; không có lời thoại, không có nút dừng hay tua', () => {
        mo();
        expect(may().dataset.o).toBe('cho');
        expect(may().textContent).toContain('2 đoạn');
        expect(may().textContent).toContain('Mỗi đoạn nghe hai lần');
        expect([...may().querySelectorAll('button')].map((b) => b.textContent)).toEqual(['Nghe']);
        expect(screen.getByRole('heading', { level: 2, name: 'Teil 1' })).toBeTruthy();
        expect(screen.getByRole('radiogroup', { name: 'Aufgabe 1' })).toBeTruthy();
        // Lời thoại không nằm trên màn
        expect(screen.queryByText(/Im zweiten Stock\.$/, { selector: 'p' })).toBeNull();
        expect(document.body.textContent).not.toContain('Ein Kilo Äpfel, bitte.');
        expect(document.querySelector('audio, video, input[type="range"]')).toBeNull();
    });

    it('đang nghe: máy cho biết đoạn nào, lần thứ mấy, câu đang nghe được tô; không còn nút nào trên dải máy nghe', async () => {
        const { doc, nghi, tienDo } = mo();
        fireEvent.click(screen.getByRole('button', { name: 'Nghe' }));
        await waitFor(() => expect(may().dataset.o).toBe('dang'));
        expect(may().querySelector('[role="status"]')?.textContent).toBe('Nummer 1Lần 1 trên 2');
        expect(may().querySelector('button')).toBeNull();
        expect(screen.getByRole('img', { name: 'Đang phát' })).toBeTruthy();
        expect(dangNghe()).toEqual(['1']);
        expect(doc.map((d) => d.chu)).toEqual(['Nummer 1.']);

        // Lần một của đoạn 1: Ansage và hai câu; nghỉ ngắn; lần hai không đọc lại Ansage
        await docXong(doc, 0);
        await docXong(doc, 1);
        await docXong(doc, 2);
        await waitFor(() => expect(nghi.map((n) => n.ms)).toEqual([1500]));
        expect(screen.getByRole('img', { name: 'Đang phát' }).hasAttribute('data-nghi')).toBe(true);
        await nghiXong(nghi, 0);
        await waitFor(() => expect(may().querySelector('[role="status"]')?.textContent).toBe('Nummer 1Lần 2 trên 2'));
        expect(doc[3].chu).toBe('Wo ist das Büro von Frau Keller?');
        await docXong(doc, 3);
        await docXong(doc, 4);
        await nghiXong(nghi, 1);
        expect(nghi[1].ms).toBe(4000);

        // Đoạn 2: câu 2 được tô
        await waitFor(() => expect(may().querySelector('[role="status"]')?.textContent).toBe('Nummer 2Lần 1 trên 2'));
        expect(dangNghe()).toEqual(['2']);
        expect(tienDo.at(-1)).toEqual({ tt: 'dang', i: 1, l: 1 });
    });

    it('phát xong: báo đã phát xong, không nghe lại được', async () => {
        const { doc, tienDo } = mo(P, { tt: 'cho', i: 1, l: 2 });
        expect(may().textContent).toContain('Dừng ở Nummer 2');
        fireEvent.click(screen.getByRole('button', { name: 'Nghe tiếp' }));
        // Nghe tiếp từ lần hai của đoạn 2: chỉ còn một câu
        await docXong(doc, 0);
        await waitFor(() => expect(may().dataset.o).toBe('xong'));
        expect(doc.map((d) => d.chu)).toEqual(['Ein Kilo Äpfel, bitte.']);
        expect(may().textContent).toContain('Đã phát xong Teil 1');
        expect(may().querySelector('button')).toBeNull();
        expect(dangNghe()).toEqual([]);
        expect(tienDo.at(-1)).toEqual({ tt: 'xong', i: 2, l: 1 });
    });

    it('giọng đọc lỗi giữa chừng: dừng ở đầu đoạn đó và báo; bấm nghe lại thì phát lại đúng lần đó từ đầu', async () => {
        const { doc, tienDo } = mo();
        fireEvent.click(screen.getByRole('button', { name: 'Nghe' }));
        await docXong(doc, 0);
        await docXong(doc, 1, 'error');
        expect((await screen.findByRole('alert')).textContent).toBe('Không đọc được, thử lại.');
        expect(may().dataset.o).toBe('cho');
        expect(tienDo.at(-1)).toEqual({ tt: 'cho', i: 0, l: 1 });
        // Chưa nghe được gì của đoạn 1 thì vẫn là "Nghe"; số đoạn còn nguyên
        fireEvent.click(screen.getByRole('button', { name: 'Nghe' }));
        await waitFor(() => expect(doc).toHaveLength(3));
        expect(doc[2].chu).toBe('Nummer 1.');
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('giọng bị ngắt (khoá màn, chuyển tab): câu báo riêng và nút Nghe tiếp ở đúng đoạn', async () => {
        const { doc } = mo(P, { tt: 'cho', i: 1, l: 1 });
        fireEvent.click(screen.getByRole('button', { name: 'Nghe tiếp' }));
        await docXong(doc, 0, 'interrupted');
        expect((await screen.findByRole('alert')).textContent).toBe('Giọng đọc bị ngắt. Bấm Nghe tiếp để nghe lại đoạn này.');
        expect(screen.getByRole('button', { name: 'Nghe tiếp' })).toBeTruthy();
        expect(may().textContent).toContain('Dừng ở Nummer 2');
    });

    it('máy không có giọng Đức: báo cách thêm giọng', async () => {
        const { doc } = mo();
        fireEvent.click(screen.getByRole('button', { name: 'Nghe' }));
        await docXong(doc, 0, 'no-voice');
        expect((await screen.findByRole('alert')).textContent).toContain('Máy này chưa có giọng đọc tiếng Đức.');
    });

    it('Teil nghe một lần, một đoạn không có Ansage: chữ đúng số lần, tên Teil thay cho số đoạn, không tô câu nào', async () => {
        const motDoan: PhanNghe = { ...P, lan: 1, doan: [{ so: null, ansage: null, loi: [{ chu: 'Achtung.', nguoi: 1 }] }] };
        const { doc } = mo(motDoan);
        expect(may().textContent).toContain('1 đoạn');
        expect(may().textContent).toContain('Mỗi đoạn chỉ nghe một lần');
        fireEvent.click(screen.getByRole('button', { name: 'Nghe' }));
        await waitFor(() => expect(may().querySelector('[role="status"]')?.textContent).toBe('Teil 1Chỉ nghe một lần'));
        expect(dangNghe()).toEqual([]);
        await docXong(doc, 0);
        await waitFor(() => expect(may().dataset.o).toBe('xong'));
    });

    it('rời Teil khi đang phát: máy im; chọn đáp án trong lúc nghe vẫn được', async () => {
        const { nguon, onChon, unmount } = mo();
        fireEvent.click(screen.getByRole('button', { name: 'Nghe' }));
        await waitFor(() => expect(may().dataset.o).toBe('dang'));
        fireEvent.click(screen.getAllByRole('radio', { name: /Äpfel\.$/ })[0]);
        expect(onChon).toHaveBeenCalledWith(112, 'Äpfel.');
        unmount();
        expect(nguon.huy).toHaveBeenCalledTimes(1);
    });
});
