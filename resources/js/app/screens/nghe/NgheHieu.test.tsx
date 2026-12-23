// G5 tuần 8, mục tự kiểm 9, 12: màn Nghe hiểu (trình phát, câu hỏi chấm ở máy chủ, dải đề luyện); link ở danh sách bài nghe.
import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { quenDaTai } from '../../lib/useApi';
import type { Tuyen } from '../../../test/fakeApi';
import { fakeSpeech } from '../../../test/fakeSpeech';
import { giaNoiDung } from '../../../test/noiDungGia';
import { renderApp } from '../../../test/render';
import { chonO, kiemTheo, lamCau, lamCauThi } from '../../../test/tungCau';

const CAU = [
    { id: 31, kind: 'detail', question: 'Was möchte die Person?', options: ['einen Tee', 'einen Kaffee', 'ein Wasser'] },
    { id: 32, kind: 'main', question: 'Welche Tageszeit ist es?', options: ['Morgen', 'Abend'] },
];
const baiMau = (doi = {}) => ({
    id: 5,
    title: 'Im Café',
    level: 'A1',
    kind: 'file',
    timed: true,
    passed: 0,
    own: false,
    audio_url: '/audio/nghe/cafe.wav',
    video_id: null,
    segments: [{ id: 11, start_ms: 0, end_ms: 3000, text: 'Guten Morgen.' }],
    segment_count: 1,
    progress: {},
    transcript: null,
    questions: CAU,
    ...doi,
});
const tuyenBai = (doi = {}): Tuyen => () => ({ json: { data: baiMau(doi) } });
const ketQua = (them = {}): Tuyen => () => ({
    json: {
        data: {
            correct: 1,
            total: 2,
            results: [
                { question_id: 31, correct: true, answer: 'einen Kaffee', evidence: 'Ich hätte gern einen Kaffee.' },
                { question_id: 32, correct: false, answer: 'Morgen', evidence: null },
            ],
            ...them,
        },
    },
});
const KIEM = { 'POST /api/v1/nghe/5/kiem-cau': kiemTheo(ketQua()) };
const lamHet = async () => {
    await lamCau(chonO('einen Kaffee'));
    await lamCau(chonO('Abend'));
};

describe('Nghe hiểu', () => {
    beforeEach(() => {
        vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
        vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    });
    afterEach(() => vi.restoreAllMocks());

    it('tiêu đề, trình phát có điều khiển, không lộ lời thoại; nộp, kết quả từng câu', async () => {
        const goi = giaNoiDung({ ...KIEM, 'GET /api/v1/nghe/5': tuyenBai(), 'POST /api/v1/nghe/5/tra-loi': ketQua() });
        const { container } = renderApp('/nghe/5/cau-hoi');
        const h1 = await screen.findByRole('heading', { level: 1 });
        expect(h1.textContent).toBe('Im Café');
        expect(h1.getAttribute('lang')).toBe('de');
        expect(screen.getByRole('link', { name: 'Câu hỏi' }).getAttribute('aria-current')).toBe('page');
        expect(container.querySelector('audio')?.hasAttribute('controls')).toBe(true);
        expect(container.textContent).not.toContain('Guten Morgen.');
        expect(screen.queryByText(/Bạn đang làm một đề luyện/)).toBeNull();

        await lamHet();
        expect(await screen.findByRole('heading', { name: '1/2 câu đúng' })).toBeTruthy();
        expect(goi.find((g) => g.url.endsWith('/tra-loi'))?.body).toEqual({
            answers: [
                { question_id: 31, choice: 'einen Kaffee' },
                { question_id: 32, choice: 'Abend' },
            ],
        });
        expect(screen.getByText('Welche Tageszeit ist es?')).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Xem trong bài' })).toBeNull();
    });

    it('đợt 27e: năm mốc tốc độ cho bài file và bài giọng máy; không còn câu hướng dẫn dưới tên bài; mở từ bài đang học thì về được bài đó', async () => {
        giaNoiDung({ 'GET /api/v1/nghe/5': tuyenBai() });
        const { container, unmount } = renderApp('/nghe/5/cau-hoi?ve=%2Fkhoa-hoc%2FK05%2FS02%2Fhoc%3Fb%3D3');
        expect((await screen.findByRole('link', { name: 'Về bài đang học' })).getAttribute('href')).toBe('/khoa-hoc/K05/S02/hoc?b=3');
        expect(screen.queryByText(/Nghe lại bao nhiêu lần/)).toBeNull();
        fireEvent.click(await screen.findByRole('radio', { name: '1,5×' }));
        expect(container.querySelector('audio')?.playbackRate).toBe(1.5);
        unmount();

        const s = fakeSpeech();
        quenDaTai();
        giaNoiDung({ 'GET /api/v1/nghe/5': tuyenBai({ kind: 'tts', audio_url: null }) });
        renderApp('/nghe/5/cau-hoi');
        await screen.findByRole('button', { name: 'Phát' });
        expect(screen.getByRole('radio', { name: '1,5×' }).getAttribute('aria-checked')).toBe('true');
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Phát' })));
        expect(s.spoken.map((u) => [u.text, u.rate])).toEqual([['Guten Morgen.', 1.35]]);
        await act(async () => fireEvent.click(screen.getByRole('radio', { name: '0,5×' })));
        expect(s.spoken.map((u) => u.rate)).toEqual([1.35, 0.5]);
        vi.unstubAllGlobals();
    });

    it('bài không có câu hỏi: câu báo, không có trình phát', async () => {
        giaNoiDung({ 'GET /api/v1/nghe/5': tuyenBai({ questions: undefined }) });
        const { container } = renderApp('/nghe/5/cau-hoi');
        expect(await screen.findByText('Bài này chưa có câu hỏi nghe hiểu.')).toBeTruthy();
        expect(container.querySelector('audio')).toBeNull();
    });

    it('trong đề luyện: dải đề, thân có tham số đề, recorded true đổi câu', async () => {
        const goi = giaNoiDung({ ...KIEM, 'GET /api/v1/nghe/5': tuyenBai(), 'POST /api/v1/nghe/5/tra-loi': ketQua({ exam: { recorded: true } }) });
        renderApp('/nghe/5/cau-hoi?de=3&luot=40&phan=8');
        await screen.findByRole('heading', { level: 1 });
        expect(screen.getByText(/Bạn đang làm một đề luyện/)).toBeTruthy();
        // Lời thoại là đáp án: làm trong đề thì không có hàng tab, cũng không có nút rời đề
        expect(screen.queryByRole('navigation', { name: 'Cách luyện' })).toBeNull();
        expect(screen.queryByRole('link', { name: 'Về danh sách bài nghe' })).toBeNull();
        // Đợt 20: không lộ đáp án từng câu, chỉ thấy sau khi nộp cả phần
        await lamCauThi(chonO('einen Kaffee'));
        expect(await screen.findByRole('heading', { name: 'Welche Tageszeit ist es?' })).toBeTruthy();
        expect(screen.queryByText('Đúng')).toBeNull();
        expect(screen.queryByText('Ich hätte gern einen Kaffee.')).toBeNull();
        await lamCauThi(chonO('Abend'));
        expect(await screen.findByText('Đã ghi kết quả phần này vào đề.')).toBeTruthy();
        expect(goi.some((g) => g.url.endsWith('/kiem-cau'))).toBe(false);
        expect(goi.find((g) => g.url.endsWith('/tra-loi'))?.body).toMatchObject({
            answers: [
                { question_id: 31, choice: 'einen Kaffee' },
                { question_id: 32, choice: 'Abend' },
            ],
        });
        expect(screen.getByRole('heading', { name: '1/2 câu đúng' })).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Làm lại' })).toBeNull();
        expect(goi.find((g) => g.url.endsWith('/tra-loi'))?.body).toMatchObject({ exam_attempt: 40, exam_part: 8 });
    });

    it('trong đề luyện: nộp lỗi thì báo, bấm gửi lại vẫn đủ câu, không trùng', async () => {
        let lan = 0;
        const goi = giaNoiDung({
            'GET /api/v1/nghe/5': tuyenBai(),
            'POST /api/v1/nghe/5/tra-loi': (b, u) => (++lan === 1 ? { status: 500, json: null } : ketQua({ exam: { recorded: true } })(b, u)),
        });
        renderApp('/nghe/5/cau-hoi?de=3&luot=40&phan=8');
        await screen.findByRole('heading', { level: 1 });
        await lamCauThi(chonO('einen Kaffee'));
        await screen.findByRole('heading', { name: 'Welche Tageszeit ist es?' });
        await lamCauThi(chonO('Abend'));
        fireEvent.click(await screen.findByRole('button', { name: 'Gửi lại' }));
        expect(await screen.findByText('Đã ghi kết quả phần này vào đề.')).toBeTruthy();
        const gui = goi.filter((g) => g.url.endsWith('/tra-loi'));
        expect((gui[1].body as { answers: unknown[] }).answers).toHaveLength(2);
    });

    it('đợt 27i: tab Câu hỏi chỉ có ở bài có câu hỏi, giữ đường về của bài đang học', async () => {
        const ve = encodeURIComponent('/khoa-hoc/K05/S02/hoc?b=3');
        giaNoiDung({ 'GET /api/v1/nghe/5': tuyenBai() });
        const { unmount } = renderApp(`/nghe/5?ve=${ve}`);
        const tab = within(await screen.findByRole('navigation', { name: 'Cách luyện' }));
        expect(tab.getByRole('link', { name: 'Câu hỏi' }).getAttribute('href')).toBe(`/nghe/5/cau-hoi?ve=${ve}`);
        fireEvent.click(tab.getByRole('link', { name: 'Câu hỏi' }));
        expect(await screen.findByRole('heading', { name: 'Was möchte die Person?' })).toBeTruthy();
        unmount();

        quenDaTai();
        giaNoiDung({ 'GET /api/v1/nghe/5': tuyenBai({ questions: [] }) });
        renderApp('/nghe/5');
        await screen.findByRole('navigation', { name: 'Cách luyện' });
        expect(screen.queryByRole('link', { name: 'Câu hỏi' })).toBeNull();
    });
});
