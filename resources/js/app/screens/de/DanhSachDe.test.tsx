// G5 tuần 8, mục tự kiểm 10: danh sách đề luyện; ô Đề luyện ở Bài tập.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { giaNoiDung } from '../../../test/noiDungGia';
import { renderApp } from '../../../test/render';
import { deTiep, tachSo } from './DanhSachDe';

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
        expect(screen.getByRole('img', { name: 'Đã xong 1/4 đề' })).toBeTruthy();

        const a2 = screen.getByRole('region', { name: 'Goethe-Format A2' });
        // Tên đọc được có đủ kết quả; phần nhìn thấy (số, dấu tích) ẩn với trình đọc
        for (const [id, ten] of [
            [1, 'Übungstest 1, A2 · 80 phút · 11 phần · 2 lượt · cao nhất 72% · Đạt'],
            [2, 'Übungstest 2, A2 · 80 phút · 11 phần · 1 lượt · cao nhất 48% · Chưa đạt'],
            [3, 'Übungstest 3, A2 · 80 phút · 11 phần · Chưa làm'],
            [4, 'Übungstest 4, A2 · 80 phút · 11 phần · Đang làm'],
        ] as const) {
            expect(within(a2).getByRole('link', { name: ten }).getAttribute('href')).toBe(`/de-luyen/${id}`);
        }
        expect([...a2.querySelectorAll('[data-ket-qua]')].map((x) => [x.getAttribute('data-ket-qua'), x.textContent])).toEqual([
            ['dat', '72%'],
            ['chua', '48%'],
        ]);
        expect(screen.queryByText('Übungstest A1')).toBeNull();
        // Chỉ mở một trình độ, không còn dãy A1, A2 bày sẵn
        expect(screen.queryByRole('group', { name: 'Lọc theo trình độ' })).toBeNull();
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
        expect(screen.getByRole('img', { name: '1/3 mô-đun đạt' })).toBeTruthy();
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

    it('đề luyện viết đánh số: mỗi đề một tờ, cấp chỉ có các đề này thì không gấp; xem mọi cấp thì chia theo chứng chỉ', async () => {
        const viet = (id: number, cap: string, so: number) => de(id, `Goethe-Zertifikat ${cap} · Schreiben 0${so}`, { level: cap, certificate: `Goethe-Zertifikat ${cap}`, minutes: 75, parts: 2 });
        giaNoiDung(tra([viet(1, 'B2', 1), viet(2, 'B2', 2), viet(3, 'C1', 1)], { level: 4, chapter: null }));
        renderApp('/de-luyen');
        const vung = await screen.findByRole('region', { name: 'Luyện viết theo chứng chỉ' });
        expect(vung.closest('details')).toBeNull();
        expect(within(vung).getAllByRole('link').map((l) => l.textContent)).toEqual(['Schreiben 1, B2 · 75 phút · 2 phần · Chưa làm', 'Schreiben 2, B2 · 75 phút · 2 phần · Chưa làm']);
        expect(within(vung).queryByRole('heading', { level: 3 })).toBeNull();
        expect(screen.getByRole('heading', { level: 2, name: 'Schreiben 1' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Vào đề: Goethe-Zertifikat B2 · Schreiben 01' }).getAttribute('href')).toBe('/de-luyen/1');
        await chonCap('B2', 'Mọi trình độ');
        const moi = screen.getByRole('region', { name: 'Luyện viết theo chứng chỉ' });
        expect(within(moi).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Goethe-Zertifikat B2', 'Goethe-Zertifikat C1']);
    });

    it('khối đầu: dải các phần thi có số phút từng phần; phần thi không có giờ riêng thì chỉ có tổng', async () => {
        const phan = (m: (number | null)[]) => ['listen', 'read', 'write', 'speak'].map((skill, i) => ({ skill, minutes: m[i] }));
        giaNoiDung(tra([thi(1, 'Goethe-Format A1', 1, { modules: phan([20, 25, 20, 15]) })]));
        const { unmount } = renderApp('/de-luyen');
        await screen.findByRole('heading', { level: 2, name: 'Übungstest 1' });
        const dai = document.querySelector<HTMLElement>('[data-dai-phan]')!;
        expect([...dai.querySelectorAll('li')].map((x) => x.textContent)).toEqual(['Hören 20 phút20 phút', 'Lesen 25 phút25 phút', 'Schreiben 20 phút20 phút', 'Sprechen 15 phút15 phút']);
        unmount();
        giaNoiDung(tra([thi(1, 'Goethe-Format A1', 1, { modules: phan([null, null, null, null]) })]));
        renderApp('/de-luyen');
        await screen.findByRole('heading', { level: 2, name: 'Übungstest 1' });
        expect(document.querySelector('[data-dai-phan]')?.textContent).toBe('Hören Lesen Schreiben Sprechen ');
        expect(screen.getByText('80 phút')).toBeTruthy();
    });

    it('tách tên đề đánh số', () => {
        expect(tachSo('Goethe-Zertifikat C2: Großes Deutsches Sprachdiplom · Schreiben 05')).toEqual({ ho: 'Goethe-Zertifikat C2: Großes Deutsches Sprachdiplom', ten: 'Schreiben', so: 5 });
        expect(tachSo('Schreiben 12')).toEqual({ ho: '', ten: 'Schreiben', so: 12 });
        expect(tachSo('Schreiben B2')).toBeNull();
        expect(tachSo('Đề tự ghép')).toBeNull();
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
