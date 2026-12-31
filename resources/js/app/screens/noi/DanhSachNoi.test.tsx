// G5 tuần 7, mục tự kiểm 9: danh sách đề nói.
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { giaNoiDung } from '../../../test/noiDungGia';
import { renderApp } from '../../../test/render';

const de = (id: number, title: string, doi = {}) => ({ id, title, level: 'A1', max_seconds: 30, attempts: 0, last: null, ...doi });
const ds = (data: unknown[]) => () => ({ json: { data } });

/** Chữ nhìn thấy được: bỏ phần chỉ dành cho trình đọc màn hình. */
const chuThay = (e: HTMLElement) => {
    const ban = e.cloneNode(true) as HTMLElement;
    ban.querySelectorAll('.sr-only').forEach((x) => x.remove());
    return ban.textContent;
};

describe('Bài nói: danh sách', () => {
    it('đề đã nói có điểm, đề nói dài ghi khoảng thời gian; bài nên nói tiếp ở khối đầu', async () => {
        giaNoiDung({
            'GET /api/v1/noi': ds([de(1, 'Mein Wochenende', { max_seconds: 20, attempts: 1, last: { overall: 60 } }), de(2, 'Sich vorstellen'), de(3, 'Mein Alltag', { kind: 'long', seconds: [180, 240] })]),
        });
        renderApp('/noi');
        expect(await screen.findByRole('heading', { level: 1, name: 'Bài nói' })).toBeTruthy();
        const a = await screen.findByRole('link', { name: 'Mein Wochenende, A1 · Tối đa 20 giây, 1 lượt · gần nhất 60/100' });
        expect(a.getAttribute('href')).toBe('/noi/1');
        expect(a.closest('li')!.querySelector('[data-ket-qua]')?.textContent).toBe('60/100');
        expect(screen.getByRole('link', { name: 'Mein Alltag, A1 · 3–4 phút' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Nói bài này: Sich vorstellen' }).getAttribute('href')).toBe('/noi/2');
        // Chưa có câu đọc theo và bộ đề thì không có lối vào
        expect(screen.queryByRole('link', { name: 'Đọc theo' })).toBeNull();
    });

    it('gợi ý của đề chỉ hiện ở khối đầu; mỗi dòng chỉ có tên đề, không có gợi ý, thời gian hay dải sóng', async () => {
        const chung = ['Thema und Aufbau', 'Abschluss'];
        giaNoiDung({ 'GET /api/v1/noi': ds([de(1, 'Mein Alltag', { points: ['aufstehen', 'Frühstück'] }), de(2, 'Kochen', { points: chung }), de(3, 'Fahrrad', { points: chung }), de(4, 'Ohne', { points: [] })]) });
        renderApp('/noi');
        const vung = await screen.findByRole('region', { name: 'Bài nói' });
        expect([1, 2, 3, 4].map((id) => chuThay(vung.querySelector<HTMLElement>(`a[href="/noi/${id}"]`)!))).toEqual(['Mein Alltag', 'Kochen', 'Fahrrad', 'Ohne']);
        expect([...document.querySelectorAll('[data-khoi-tiep] [data-goi-y] li')].map((x) => x.textContent)).toEqual(['aufstehen', 'Frühstück']);
        expect(document.querySelector('[data-song-tinh]')).toBeNull();
    });

    it('có câu đọc theo, bộ đề nói thì có lối vào ở dưới khối đầu', async () => {
        giaNoiDung({ 'GET /api/v1/noi': () => ({ json: { data: [de(1, 'Eins')], extra: { sentences: true, sets: true } } }) });
        renderApp('/noi');
        expect((await screen.findByRole('link', { name: 'Đọc theo' })).getAttribute('href')).toBe('/noi/doc-theo');
        expect(screen.getByRole('link', { name: 'Bộ đề nói' }).getAttribute('href')).toBe('/noi/bo-de');
    });

    it('đang xem cấp nào thì lối vào mở đúng cấp đó', async () => {
        giaNoiDung({ 'GET /api/v1/noi': () => ({ json: { data: [de(1, 'Eins'), de(2, 'Zwei', { level: 'A2' })], extra: { sentences: true, sets: true } } }) });
        renderApp('/noi?cap=A2');
        expect((await screen.findByRole('link', { name: 'Đọc theo' })).getAttribute('href')).toBe('/noi/doc-theo?cap=A2');
        expect(screen.getByRole('link', { name: 'Bộ đề nói' }).getAttribute('href')).toBe('/noi/bo-de?cap=A2');
    });

    it('chưa có đề thì có câu báo', async () => {
        giaNoiDung({ 'GET /api/v1/noi': ds([]) });
        renderApp('/noi');
        expect(await screen.findByText('Chưa có đề nói nào.')).toBeTruthy();
    });
});
