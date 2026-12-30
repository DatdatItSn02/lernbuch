import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { KhoiNguPhap } from '../components/KhoiNguPhap';
import { VanBanMd } from '../components/VanBanMd';
import type { Khoi as KhoiNP } from './baiTap';
import { chuCanGiong, gomGiong } from './gomGiong';
import { maGiong } from './giongDoc';
import { tachTongQuan, tachTrang } from './hocBai';
import { BuocMucTieu, BuocTongQuan } from '../screens/khoaHoc/hocBai/BuocMoDau';
import { CAU_THU_LOA } from './thi/cauLenh';

const { nghe } = vi.hoisted(() => ({ nghe: vi.fn<(chu: string) => Promise<string>>(() => Promise.resolve('ok')) }));
vi.mock('./amThanh', async (goc) => ({ ...(await goc<typeof import('./amThanh')>()), nghe }));

const chu = (d: Parameters<typeof chuCanGiong>[0]) => chuCanGiong(d).map((x) => x.chu);
const AM = ['| Spelling | Sound | Examples |', '| --- | --- | --- |', '| **a** | long | Tag, Name · Mann (man) |', '| **o** | long | Apotheke [apoˈteːkə] · Suppe ↗ |'].join('\n');
const CHU_CAI = ['| Letter | Name | Letter | Name |', '| --- | --- | --- | --- |', '| **A** | ah | **B** | beh |', '| 12 | zwölf | | |'].join('\n');
const HOI = ['Szene im Café.', '', '| Wer | Deutsch | Englisch |', '| --- | --- | --- |', '| Lena | Hallo, *Jonas*! | Hi! |', '| Jonas | Guten Morgen (leise). | Morning. |', '| Kellnerin | Bitte schön. | Here you are. |'].join('\n');

describe('chữ cần file giọng', () => {
    it('chữ đọc nguyên văn dùng giọng chính', () => {
        expect(chuCanGiong({ k: 'cau', t: 'die Eltern (Pl.)' })).toEqual([{ giong: 'st3-f4', chu: 'die Eltern (Pl.)' }]);
    });

    it('lời thoại: mỗi người nói một giọng, giữ nguyên trong cả bài', () => {
        expect(chuCanGiong({ k: 'loi', s: [['Herr Demir', 'Guten Tag.'], ['Frau Weber', 'Guten Tag!'], ['Herr Demir', 'Wie geht es Ihnen?'], [null, 'Ende.']] })).toEqual([
            { giong: 'st3-m4', chu: 'Guten Tag.' },
            { giong: 'st3-f4', chu: 'Guten Tag!' },
            { giong: 'st3-m4', chu: 'Wie geht es Ihnen?' },
            { giong: 'st3-f1', chu: 'Ende.' },
        ]);
    });

    it('khối khoá học: hội thoại theo người nói, từ vựng, câu ví dụ của điểm ngữ pháp; khối khác không đọc gì', () => {
        expect(chuCanGiong({ k: 'khoi', l: 'dialogue', b: HOI })).toEqual([
            { giong: 'st3-f4', chu: 'Hallo, Jonas!' },
            { giong: 'st3-m4', chu: 'Guten Morgen .' },
            { giong: 'st3-f1', chu: 'Bitte schön.' },
        ]);
        expect(chu({ k: 'khoi', l: 'vocab', b: '| Deutsch | Englisch |\n| --- | --- |\n| der Tisch, -e | table |\n| gehen (ist) | to go |' })).toEqual(['der Tisch', 'gehen']);
        expect(chu({ k: 'khoi', l: 'grammar', b: '**1. Das Verb** steht auf Position 2.\n\n*Ich lerne heute Deutsch.*' })).toContain('Ich lerne heute Deutsch.');
        expect(chu({ k: 'khoi', l: 'culture', b: '*Ich lerne heute Deutsch.*' })).toEqual([]);
        expect(chu({ k: 'khoi', l: 'vocab', b: '' })).toEqual([]);
    });

    it('bài ngữ pháp: câu của khối ex (nhiều dòng đọc liền) và câu ví dụ trong Markdown; khối khác bỏ qua', () => {
        const khoi = [
            { t: 'h2', x: '1. Perfekt' },
            { t: 'md', x: 'so bildet man es:\n\n*Ich habe Brot gekauft.*' },
            { t: 'ex', x: 'Ich bin müde.\n Ich gehe ins Bett.' },
            { t: 'p', x: 'Nur Text.' },
        ] as KhoiNP[];
        expect(chu({ k: 'np', b: khoi })).toEqual(['Ich habe Brot gekauft.', 'Ich bin müde. Ich gehe ins Bett.']);
    });

    it('30/12: mục tiêu, câu hay dùng, bảng phát âm, bảng chữ cái, đoạn văn, bài đọc, câu bài tập', () => {
        expect(chu({ k: 'khoi', l: 'goals', b: '- Ich kann *Hallo* sagen. — *I can say hello.*\n- Ich kann zählen.' })).toEqual(['Ich kann Hallo sagen.', 'Ich kann zählen.']);
        expect(chu({ k: 'khoi', l: 'text', b: '> Ich stehe auf. Es ist kalt.' })).toEqual(['Ich stehe auf.', 'Es ist kalt.']);
        expect(chu({ k: 'mo', l: 'pronunciation', b: AM })).toEqual(expect.arrayContaining(['Tag', 'Mann', 'Apotheke', 'Suppe']));
        expect(chu({ k: 'mo', l: 'culture', b: AM })).toEqual([]);
        expect(new Set(chu({ k: 'khoi', l: 'grammar', b: CHU_CAI }))).toEqual(new Set(['A', 'B', 'zwölf']));
        expect(chu({ k: 'bai', d: ['## Titel', 'Eins kommt. Zwei geht.'] })).toEqual(['Titel', 'Eins kommt.', 'Zwei geht.']);
        expect(chu({ k: 'bt', l: 'fill', p: 'Ich ____ müde.', a: 'bin' })).toEqual(['Ich bin müde.']);
        expect(chu({ k: 'bt', l: 'fill', p: 'der Arzt', a: 'die Ärztin' })).toEqual([]);
    });

    it('bài mẫu: đọc từng câu; bộ đề nói bỏ tên người nói và khối ghi chú', () => {
        expect(chu({ k: 'mau', t: 'Hallo! Wie geht es?\nGut.' })).toEqual(['Hallo!', 'Wie geht es?', 'Gut.']);
        // Câu đọc theo: nút nghe đọc cả dòng, khung ghi âm đọc từng câu
        expect(chu({ k: 'doc', t: 'Hallo! Wie geht es?' })).toEqual(['Hallo! Wie geht es?', 'Hallo!', 'Wie geht es?']);
        expect(
            chu({
                k: 'noi',
                b: [
                    { k: 'text', l: 'answer', t: 'Ich heiße Mai. Ich komme aus Vietnam.' },
                    { k: 'dialogue', l: 'dialogue', turns: [{ s: 'A', t: 'Was machst du?' }] },
                    { k: 'qa', l: 'questions', i: [{ q: 'Wo wohnst du?', a: 'In Köln.' }] },
                    { k: 'group', l: 'group', title: 'Teil', b: [{ k: 'text', l: 'note', t: 'Achten Sie auf die Zeit.' }, { k: 'list', l: 'list', i: ['Punkt'] }] },
                ],
            }),
        ).toEqual(['Ich heiße Mai.', 'Ich komme aus Vietnam.', 'Was machst du?', 'Wo wohnst du?', 'In Köln.']);
    });
});

describe('danh sách file cần tạo', () => {
    it('mỗi chữ mỗi giọng một lần (gộp khoảng trắng), bỏ chữ không có chữ cái, luôn có câu thử loa', () => {
        const ds = gomGiong([
            { k: 'cau', t: 'Guten  Tag.' },
            { k: 'cau', t: ' Guten Tag. ' },
            { k: 'cau', t: '…' },
            { k: 'cau', t: '' },
            { k: 'loi', s: [['Omar', 'Guten Tag.']] },
        ]);
        expect(ds.map((x) => [x.giong, x.chu])).toEqual([
            ['st3-f4', CAU_THU_LOA],
            ['st3-f4', 'Guten Tag.'],
            ['st3-m4', 'Guten Tag.'],
        ]);
        expect(ds.every((x) => x.ma === maGiong(x.chu, x.giong))).toBe(true);
    });
});

describe('chữ gom được đúng bằng chữ màn hình cho nghe', () => {
    beforeEach(() => void nghe.mockClear());

    /** Bấm hết nút nghe của những gì đang vẽ, trả các chữ đã đọc. */
    async function bamHet(): Promise<string[]> {
        const nut = screen.getAllByRole('button');
        for (const n of nut) fireEvent.click(n);
        await waitFor(() => expect(nghe).toHaveBeenCalledTimes(nut.length));
        return nghe.mock.calls.map((c) => c[0]);
    }

    const THAN = [
        '**1. Formen** werden so gebildet:',
        '',
        '*Ich **habe** Brot gekauft.* (I bought bread.) *Wir sind nach Hause gegangen.*',
        '',
        '- *Er hat geschlafen.* — he slept',
        '- Nur ein Hinweis ohne Beispiel.',
        '',
        '> **Merke:** kurz.',
        '',
        '**2. Stellung**',
        '',
        '*Gestern habe ich gearbeitet.*',
    ].join('\n');

    it('điểm ngữ pháp của khoá học, cả bài lẫn từng trang của trình học', async () => {
        render(
            <>
                <VanBanMd chu={THAN} nguPhap />
                {tachTrang(THAN).map((x, i) => (
                    <VanBanMd key={i} chu={x} nguPhap boDiem />
                ))}
            </>,
        );
        const doc = await bamHet();
        expect(doc.length).toBeGreaterThan(4);
        expect(new Set(chu({ k: 'khoi', l: 'grammar', b: THAN }))).toEqual(new Set(doc));
    });

    it('mục tiêu, câu hay dùng của Überblick, bảng phát âm, bảng chữ cái (nút thêm 29 và 30/12)', async () => {
        const MUC = '- Ich kann *Hallo* sagen. — *I can say hello.*\n- Ich kann zählen. — *I can count.*';
        const TQ = 'Willkommen.\n\n| | |\n| --- | --- |\n| **Can-do** | grüßen · zählen |\n\n- Wie geht es dir? — Gut, danke!\n- Guten Tag!';
        const tq = tachTongQuan(TQ);
        expect(tq).not.toBeNull();
        render(
            <>
                <BuocMucTieu body={MUC} />
                <BuocTongQuan tq={tq!} />
                <VanBanMd chu={AM} am />
                <VanBanMd chu={CHU_CAI} nguPhap />
            </>,
        );
        const doc = await bamHet();
        expect(new Set([...chu({ k: 'khoi', l: 'goals', b: MUC }), ...chu({ k: 'mo', l: 'overview', b: TQ }), ...chu({ k: 'mo', l: 'pronunciation', b: AM }), ...chu({ k: 'khoi', l: 'grammar', b: CHU_CAI })])).toEqual(new Set(doc));
    });

    it('bài ngữ pháp có khối ví dụ và thân Markdown', async () => {
        const khoi = [
            { t: 'h2', x: '1. Perfekt' },
            { t: 'md', x: THAN },
            { t: 'ex', x: 'Ich bin müde.\n Ich gehe ins Bett.', who: 'ich' },
            { t: 'ex', x: 'Du bist da.', L: { en: 'You are there.' } },
        ] as KhoiNP[];
        render(<KhoiNguPhap khoi={khoi} langs={{ vi: true, en: true, zh: false }} />);
        expect(new Set(chu({ k: 'np', b: khoi }))).toEqual(new Set(await bamHet()));
    });
});
