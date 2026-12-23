// G5 tuần 8, mục tự kiểm 10: danh sách đề luyện; ô Đề luyện ở Bài tập.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { giaNoiDung } from '../../../test/noiDungGia';
import { renderApp } from '../../../test/render';
import { deTiep } from './DanhSachDe';

const de = (id: number, title: string, doi = {}) => ({
    id,
    title,
    level: 'A1',
    minutes: 20,
    parts: 4,
    skills: ['read', 'listen', 'write', 'speak'],
    attempts: 0,
    best: null,
    doing: false,
    ...doi,
});

const thi = (id: number, family: string, no: number, doi = {}) =>
    de(id, `${family} · Übungstest ${no}`, { mock: true, family, no, series: `s${family}${no}`, module: null, certificate: 'x', minutes: 80, parts: 11, ...doi });
const mo = (id: number, module: string, doi = {}) => thi(id, 'Goethe-Format B1', 1, { level: 'B1', module, minutes: 65, ...doi });
const tra = (data: unknown[], current: unknown = null) => ({ 'GET /api/v1/de-luyen': () => ({ json: { data, meta: { current } } }) });
const gap = (ten: RegExp) => screen.getByText(ten).closest('details') as HTMLDetailsElement;
async function chonCap(cu: string, moi: string | RegExp) {
    fireEvent.click(screen.getByRole('button', { name: `${cu}, đổi trình độ` }));
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Trình độ' })).getByRole('button', { name: moi }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}

describe('Đề luyện: danh sách (đợt 27i)', () => {
    it('mở sẵn trình độ đang học; đề đang làm dở được mời trước; kết quả ở cuối dòng, phần còn lại cho trình đọc', async () => {
        giaNoiDung(
            tra(
                [
                    de(9, 'Übungstest A1'),
                    thi(1, 'Goethe-Format A2', 1, { level: 'A2', attempts: 2, best: { percent: 72, passed: true } }),
                    thi(2, 'Goethe-Format A2', 2, { level: 'A2', attempts: 1, best: { percent: 48, passed: false } }),
                    thi(3, 'Goethe-Format A2', 3, { level: 'A2' }),
                    thi(4, 'Goethe-Format A2', 4, { level: 'A2', doing: true }),
                ],
                { level: 2, chapter: 'K13' },
            ),
        );
        renderApp('/de-luyen');
        expect(await screen.findByRole('heading', { level: 1, name: 'Đề luyện' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Về Kỹ năng' }).getAttribute('href')).toBe('/bai-tap');
        expect((await screen.findByRole('link', { name: 'Làm tiếp: Goethe-Format A2 · Übungstest 4' })).getAttribute('href')).toBe('/de-luyen/4');
        expect(screen.getByRole('img', { name: 'Đã xong 1 trên 4 đề' })).toBeTruthy();

        const a2 = screen.getByRole('region', { name: 'Goethe-Format A2' });
        expect(within(a2).getByText('80 phút')).toBeTruthy();
        expect(within(a2).getAllByRole('link').map((l) => [l.getAttribute('href'), l.textContent])).toEqual([
            ['/de-luyen/1', 'Übungstest 1, A2 · 80 phút · 11 phần · 2 lượt · cao nhất 72% · Đạt'],
            ['/de-luyen/2', 'Übungstest 2, A2 · 80 phút · 11 phần · 1 lượt · cao nhất 48% · Chưa đạt'],
            ['/de-luyen/3', 'Übungstest 3, A2 · 80 phút · 11 phần · Chưa làm'],
            ['/de-luyen/4', 'Übungstest 4, A2 · 80 phút · 11 phần · Đang làm'],
        ]);
        expect([...a2.querySelectorAll('[data-ket-qua]')].map((x) => [x.getAttribute('data-ket-qua'), x.textContent])).toEqual([
            ['dat', '72%'],
            ['chua', '48%'],
        ]);
        expect(screen.queryByText('Übungstest A1')).toBeNull();
        // Chỉ mở một trình độ, không còn dãy A1, A2 bày sẵn
        expect(screen.queryByRole('group', { name: 'Lọc theo cấp' })).toBeNull();
    });

    it('đề theo mô-đun gom mỗi bộ một khối; đề luyện viết và đề khác gấp lại; cấp không có đề thi thử thì mở sẵn', async () => {
        giaNoiDung(
            tra([
                mo(5, 'read', { best: { percent: 73, passed: true } }),
                mo(6, 'listen', { best: { percent: 51, passed: false } }),
                mo(7, 'speak', { minutes: 30 }),
                de(8, 'Schreiben 01', { level: 'B1', certificate: 'Goethe-Zertifikat B1' }),
                de(9, 'Đề tự ghép', { level: 'B1' }),
                de(10, 'Schreiben B2', { level: 'B2', certificate: 'Goethe-Zertifikat B2' }),
            ]),
        );
        renderApp('/de-luyen');
        const b1 = await screen.findByRole('region', { name: 'Goethe-Format B1' });
        expect(within(b1).getByRole('heading', { level: 3, name: 'Übungstest 1' })).toBeTruthy();
        expect(within(b1).getByText('1/3 mô-đun đạt')).toBeTruthy();
        // Thiếu mô-đun Schreiben thì không vẽ ô đó
        expect(within(b1).getAllByRole('link').map((l) => l.textContent)).toEqual(['Lesen, 73% · Đạt', 'Hören, 51% · Chưa đạt', 'Sprechen, 30 phút']);
        // Chưa làm thì mời trước đề chưa đạt
        expect(screen.getByRole('link', { name: /^Vào đề:/ }).getAttribute('href')).toBe('/de-luyen/7');

        expect(gap(/Luyện viết theo chứng chỉ/).open).toBe(false);
        expect(gap(/Luyện viết theo chứng chỉ/).querySelector('summary')?.textContent).toContain('1 đề');
        expect(gap(/Đề khác/).open).toBe(false);

        await chonCap('B1', /^B2/);
        expect(screen.queryByRole('region', { name: 'Goethe-Format B1' })).toBeNull();
        expect(gap(/Luyện viết theo chứng chỉ/).open).toBe(true);
        expect(screen.getByRole('link', { name: 'Vào đề: Schreiben B2' }).getAttribute('href')).toBe('/de-luyen/10');
    });

    it('làm hết đề của cấp: mời sang cấp kế; đề còn lại bị khoá: mời xem gói', async () => {
        const xong = { attempts: 1, best: { percent: 80, passed: true } };
        giaNoiDung(tra([thi(1, 'Goethe-Format A1', 1, xong), thi(2, 'Goethe-Format A2', 1, { level: 'A2', locked: true }), thi(3, 'Goethe-Format A2', 2, { level: 'A2', ...xong })]));
        renderApp('/de-luyen');
        fireEvent.click(await screen.findByRole('button', { name: 'Sang A2' }));
        expect(await screen.findByRole('region', { name: 'Goethe-Format A2' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Xem gói Premium' }).getAttribute('href')).toBe('/goi');
        expect(screen.getByRole('link', { name: /^Übungstest 1,.*Thuộc gói Premium$/ })).toBeTruthy();
    });

    it('đề nên làm: đang làm dở, rồi chưa làm, rồi chưa đạt; đề bị khoá không tính', () => {
        const ds = (cac: object[]) => cac.map((x, i) => thi(i + 1, 'x', i + 1, x)) as never;
        const dat = { best: { percent: 90, passed: true } };
        const truot = { best: { percent: 20, passed: false } };
        expect(deTiep(ds([dat, truot, {}, { doing: true }]))).toBe(3);
        expect(deTiep(ds([dat, truot, {}]))).toBe(2);
        expect(deTiep(ds([dat, truot]))).toBe(1);
        expect(deTiep(ds([dat, { locked: true }]))).toBe(-1);
        // Đề không có ngưỡng đạt: làm rồi là xong
        expect(deTiep(ds([{ best: { percent: 20, passed: null } }]))).toBe(-1);
        expect(deTiep([])).toBe(-1);
    });

    it('chưa có đề nào: câu báo', async () => {
        giaNoiDung({ 'GET /api/v1/de-luyen': () => ({ json: { data: [] } }) });
        renderApp('/de-luyen');
        expect(await screen.findByText('Chưa có đề luyện nào.')).toBeTruthy();
    });

    it('trang Bài tập có ô Đề luyện', async () => {
        giaNoiDung();
        renderApp('/bai-tap');
        const o = await screen.findByRole('link', { name: /^Prüfung/ });
        expect(o.getAttribute('href')).toBe('/de-luyen');
    });
});
