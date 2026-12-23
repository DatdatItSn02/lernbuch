// G5 tuần 8, mục tự kiểm 10: danh sách đề luyện; ô Đề luyện ở Bài tập.
import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { giaNoiDung } from '../../../test/noiDungGia';
import { renderApp } from '../../../test/render';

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

describe('Đề luyện: danh sách', () => {
    it('dòng phụ bốn dạng; link tới đề; lọc cấp', async () => {
        giaNoiDung({
            'GET /api/v1/de-luyen': () => ({
                json: {
                    data: [
                        de(1, 'Übungstest A1'),
                        de(2, 'Übungstest A1 (2)', { doing: true }),
                        de(3, 'Übungstest A2', { level: 'A2', parts: 1, minutes: 1, attempts: 2, best: { percent: 82, passed: true } }),
                        de(4, 'Übungstest B1', { level: 'B1', attempts: 1, best: { percent: 40, passed: false } }),
                    ],
                },
            }),
        });
        renderApp('/de-luyen');
        expect(await screen.findByRole('heading', { level: 1, name: 'Đề luyện' })).toBeTruthy();
        const ds = screen.getByRole('region', { name: 'Đề luyện' });
        expect(screen.getByRole('link', { name: 'Về Kỹ năng' }).getAttribute('href')).toBe('/bai-tap');
        // Đợt 11: dòng chỉ có tên và kết quả; cấp, số phút, số phần thành title
        const dong = (ten: string) => [...ds.querySelectorAll('a')].find((a) => a.querySelector('span > span > span')?.textContent === ten) as HTMLAnchorElement;
        expect(dong('Übungstest A1').getAttribute('href')).toBe('/de-luyen/1');
        expect(dong('Übungstest A1').getAttribute('title')).toBe('A1 · 20 phút · 4 phần');
        expect(dong('Übungstest A1 (2)').querySelector('[data-ket-qua]')?.textContent).toBe('Đang làm');
        expect(dong('Übungstest A2').getAttribute('title')).toBe('A2 · 1 phút · 1 phần');
        expect(dong('Übungstest A2').querySelector('[data-ket-qua]')?.textContent).toBe('82%');

        fireEvent.click(within(within(ds).getByRole('group', { name: 'Lọc theo cấp' })).getByRole('button', { name: 'A2' }));
        expect([...ds.querySelectorAll('a')].map((a) => a.querySelector('span > span > span')?.textContent)).toEqual(['Übungstest A2']);
    });

    it('đợt 21: đề thi thử chia theo họ, đề đủ kỹ năng mỗi đề một thẻ, mô-đun gom theo bộ; đề khác gấp lại', async () => {
        const thi = (id: number, family: string, no: number, doi = {}) => de(id, `${family} · Übungstest ${no}`, { mock: true, family, no, series: `s${family}${no}`, module: null, certificate: 'x', minutes: 80, parts: 11, ...doi });
        const mo = (id: number, module: string, doi = {}) => thi(id, 'Goethe-Format B1', 1, { level: 'B1', module, minutes: 65, ...doi });
        giaNoiDung({
            'GET /api/v1/de-luyen': () => ({
                json: {
                    data: [
                        thi(1, 'Goethe-Format A1', 1, { attempts: 2, best: { percent: 72, passed: true } }),
                        thi(2, 'Goethe-Format A1', 2, { attempts: 1, best: { percent: 48, passed: false } }),
                        thi(3, 'Goethe-Format A1', 3, { doing: true }),
                        thi(4, 'telc-Format A1', 1),
                        mo(5, 'read', { best: { percent: 73, passed: true } }),
                        mo(6, 'listen', { doing: true }),
                        mo(7, 'speak', { minutes: 30 }),
                        de(8, 'Schreiben 01', { certificate: 'Goethe-Zertifikat A1' }),
                        de(9, 'Đề tự ghép'),
                        de(10, 'Schreiben B2', { level: 'B2', certificate: 'Goethe-Zertifikat B2' }),
                    ],
                },
            }),
        });
        renderApp('/de-luyen');
        const a1 = await screen.findByRole('region', { name: 'Goethe-Format A1' });
        expect(within(a1).getByText('80 phút · 11 phần · đạt từ 60/100')).toBeTruthy();
        expect(within(a1).getAllByRole('link').map((l) => [l.getAttribute('href'), l.textContent])).toEqual([
            ['/de-luyen/1', '1Übungstest 1Đã làm 2 lần72%Đạt'],
            ['/de-luyen/2', '2Übungstest 2Đã làm 1 lần48%Chưa đạt'],
            ['/de-luyen/3', '3Übungstest 3Đang làm'],
        ]);
        expect(within(screen.getByRole('region', { name: 'telc-Format A1' })).getByRole('link').textContent).toBe('1Übungstest 1Chưa làm');

        const b1 = screen.getByRole('region', { name: 'Goethe-Format B1' });
        expect(within(b1).getByRole('heading', { level: 3, name: 'Übungstest 1' })).toBeTruthy();
        expect(within(b1).getByText('1/3 mô-đun đạt')).toBeTruthy();
        // Thiếu mô-đun Schreiben thì không vẽ nút đó
        expect(within(b1).getAllByRole('link').map((l) => l.textContent)).toEqual(['Lesen 73% · Đạt', 'Hören Đang làm', 'Sprechen 30 phút']);

        const gap = (ten: RegExp) => screen.getByText(ten, { selector: 'summary > span' }).closest('details') as HTMLDetailsElement;
        expect(gap(/Luyện viết theo chứng chỉ/).open).toBe(false);
        expect(gap(/Luyện viết theo chứng chỉ/).textContent).toContain('2 đề');
        expect(gap(/Đề khác/).textContent).toContain('1 đề');

        // Cấp không có đề thi thử: khối viết mở sẵn
        fireEvent.click(within(screen.getByRole('group', { name: 'Lọc theo cấp' })).getByRole('button', { name: 'B2' }));
        expect(screen.queryByRole('region', { name: 'Goethe-Format A1' })).toBeNull();
        expect(gap(/Luyện viết theo chứng chỉ/).open).toBe(true);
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
