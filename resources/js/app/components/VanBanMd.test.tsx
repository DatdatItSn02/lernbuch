import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { VanBanMd } from './VanBanMd';
import { fakeSpeech } from '../../test/fakeSpeech';

afterEach(() => vi.unstubAllGlobals());

describe('VanBanMd', () => {
    it('ra đúng thẻ: bảng có thead và khung cuộn ngang, ô đầu hàng là nhãn, danh sách, khối trích, đậm, nghiêng', () => {
        const { container } = render(<VanBanMd chu={'| A | B |\n|---|---|\n| *x* | **y** |\n\n- eins\n1. zwei\n\n> Zitat'} lang="de" />);
        expect(container.firstElementChild?.getAttribute('lang')).toBe('de');
        expect(container.querySelector('.overflow-x-auto > table > thead th')?.textContent).toBe('A');
        expect(container.querySelector('th[scope="row"] em')?.textContent).toBe('x');
        expect(container.querySelector('td strong')?.textContent).toBe('y');
        expect(container.querySelector('ul > li')?.textContent).toBe('eins');
        expect(container.querySelector('ol > li')?.textContent).toBe('1zwei');
        expect(container.querySelector('aside p')?.textContent).toBe('Zitat');
        // Nội dung thường: không tô màu, không tô bút dạ quang
        expect(container.querySelector('mark')).toBeNull();
    });

    it('chữ có thẻ HTML hiện thành chữ, không thành phần tử', () => {
        const { container } = render(<VanBanMd chu={'<script>alert(1)</script> <b>x</b>'} />);
        expect(container.querySelector('script, b')).toBeNull();
        expect(container.textContent).toBe('<script>alert(1)</script> <b>x</b>');
    });

    it('bảng phát âm: cột cuối là ví dụ thì thành ô bấm nghe; cột cuối là nghĩa hay chỗ nhấn thì để nguyên bảng', () => {
        const bang = (dau: string, o: string) => `| ${dau} |\n|---|---|---|\n| ${o} |`;
        const { container, rerender } = render(<VanBanMd am chu={bang('Spelling | Sound | Examples', '**z** | ts | Zeit, zehn')} />);
        expect(container.querySelectorAll('[data-luoi-am] button')).toHaveLength(2);
        rerender(<VanBanMd am chu={bang('Cách viết | Âm | Ví dụ', '**z** | ts | Zeit, zehn')} />);
        expect(container.querySelectorAll('[data-luoi-am] button')).toHaveLength(2);
        for (const dau of ['Short | Long | Meaning', 'Ngắn | Dài | Nghĩa', 'Pattern | Example | Stress']) {
            rerender(<VanBanMd am chu={bang(dau, '**Bitte** | **bieten** | please — to offer')} />);
            expect(container.querySelector('[data-luoi-am]')).toBeNull();
            expect(container.querySelector('table')?.textContent).toContain('please — to offer');
        }
    });

    it('mục tiêu bài học: nghĩa tiếng Anh xuống dòng nhỏ dưới câu tiếng Đức', () => {
        render(<VanBanMd chu={'- Ich kann grüßen. — *I can greet people.*\n- Ohne Übersetzung.'} lang="de" />);
        const [a, b] = screen.getAllByRole('listitem');
        expect(within(a!).getByText('I can greet people.').getAttribute('lang')).toBe('en');
        expect(a!.textContent).toBe('Ich kann grüßen.I can greet people.');
        expect(b!.textContent).toBe('Ohne Übersetzung.');
    });
});

// Giao diện L đợt 27 (docs/viec-giao-dien-l-dot-27.md mục 4)
describe('VanBanMd: bài ngữ pháp có màu', () => {
    const BANG_NGOI =
        '| | heißen (to be called) | sein | Example |\n|---|---|---|---|\n| ich | heiße | **bin** | Ich **bin** Linh. |\n| du | heißt | bist | Du bist da. |';

    it('điểm có số thành tiêu đề; câu ví dụ thành dòng riêng, chỗ đậm tô bút dạ quang; lời giảng giữ trong đoạn', () => {
        const { container } = render(<VanBanMd chu={'**2. Negation: *nicht*.** goes at the end: *Ich komme **nicht**.* (not today)'} nguPhap cap={2} />);
        expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('2Negation: nicht');
        expect(container.querySelector('p')?.textContent).toBe('Goes at the end:');
        const dong = container.querySelector('[data-vi-du]')!;
        expect(dong.querySelector('[lang="de"]')?.textContent).toBe('Ich komme nicht.');
        expect(dong.querySelector('mark')?.textContent).toBe('nicht');
        expect(dong.textContent).toContain('not today');
    });

    it('boDiem: tên điểm đầu đã là tiêu đề của màn thì không hiện lại', () => {
        const { container } = render(<VanBanMd chu={'**1. Sie.** Erste Seite.'} nguPhap boDiem />);
        expect(screen.queryByRole('heading')).toBeNull();
        expect(container.textContent).toBe('Erste Seite.');
    });

    it('bảng chia theo ngôi: cột động từ có màu, cột ví dụ thì không, chỗ đậm tô bút dạ quang, tiếng của ô', () => {
        render(<VanBanMd chu={BANG_NGOI} nguPhap />);
        const cot = screen.getAllByRole('columnheader');
        expect(cot.map((c) => c.className.includes('text-gp-verb'))).toEqual([false, true, true, false]);
        const o = within(screen.getByRole('row', { name: /^ich/ })).getAllByRole('cell');
        expect(o.map((c) => c.className.includes('text-gp-verb'))).toEqual([true, true, false]);
        expect(o[1]!.querySelector('mark')?.textContent).toBe('bin');
        expect(o[2]!.getAttribute('lang')).toBe('de');
    });

    it('bảng vị trí có động từ in đậm: câu hỏi có động từ ở vị trí 1 thì ô vị trí 1 mang màu, "du" ở cột 2 thì không', () => {
        render(<VanBanMd chu={'| Position 1 | Position 2 | End |\n|---|---|---|\n| Ich | **stehe** | **auf**. |\n| **Stehst** | du | **auf**? |'} nguPhap />);
        const hoi = screen.getByRole('row', { name: /^Stehst/ });
        expect(within(hoi).getByRole('rowheader').className).toContain('text-gp-verb');
        expect(
            within(hoi)
                .getAllByRole('cell')
                .map((c) => c.className.includes('text-gp-verb')),
        ).toEqual([false, true]);
        expect(hoi.querySelector('mark')).toBeNull();
    });

    it('bảng giống × hai cách: bản đổi hàng thành cột cho điện thoại, bản thường từ md; màu theo giống', () => {
        const { container } = render(
            <VanBanMd
                chu={
                    '| | masculine | feminine | neuter | plural |\n|---|---|---|---|---|\n| **Nominative** | der rot**e** Rock | die rot**e** Jacke | das rot**e** Kleid | die rot**en** Schuhe |\n| **Accusative** | den rot**en** Rock | die rot**e** Jacke | das rot**e** Kleid | die rot**en** Schuhe |'
                }
                nguPhap
            />,
        );
        const [doc, ngang] = [...container.querySelectorAll('table')];
        expect(doc!.closest('.md\\:hidden')).not.toBeNull();
        expect(ngang!.closest('.max-md\\:hidden')).not.toBeNull();
        expect([...doc!.querySelectorAll('thead th')].map((x) => x.textContent)).toEqual(['', 'Nominative', 'Accusative']);
        expect([...doc!.querySelectorAll('tbody tr')].map((x) => x.textContent)).toEqual([
            'masculineder rote Rockden roten Rock',
            'femininedie rote Jackedie rote Jacke',
            'neuterdas rote Kleiddas rote Kleid',
            'pluraldie roten Schuhedie roten Schuhe',
        ]);
        expect(doc!.querySelector('tbody td')!.className).toContain('text-der');
        expect([...ngang!.querySelectorAll('thead th')].map((x) => x.className.match(/text-(der|die|das|ink)\b/)?.[1])).toEqual([
            'ink',
            'der',
            'die',
            'das',
            'ink',
        ]);
    });

    it('khối trích: Tipp, Achtung, Merke thành ô có nhãn theo tiếng giao diện, bỏ chữ nhận dạng; không có nhãn thì ô thường', () => {
        const { container } = render(
            <VanBanMd chu={'> **Tipp:** use *du*.\n\n> **Achtung!** Nicht so.\n\n> Merke: der Tisch.\n\n> Contractions: **vom**.'} nguPhap />,
        );
        expect([...container.querySelectorAll('aside')].map((x) => [x.getAttribute('data-ghi-chu'), x.textContent])).toEqual([
            ['meo', 'MẹoUse du.'],
            ['chu-y', 'Chú ýNicht so.'],
            ['nho', 'NhớDer Tisch.'],
            [null, 'Contractions: vom.'],
        ]);
    });

    it('nút nghe đọc cả câu, không đọc dấu *; máy không có giọng Đức thì báo dưới câu', async () => {
        const s = fakeSpeech();
        const { unmount } = render(<VanBanMd chu={'*Ich kaufe **einen** Salat. — Sie trinkt Tee.*'} nguPhap />);
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Nghe: Ich kaufe einen Salat.' })));
        expect(s.spoken.map((u) => u.text)).toEqual(['Ich kaufe einen Salat.']);
        expect(screen.getByRole('button', { name: 'Nghe: Sie trinkt Tee.' })).toBeTruthy();
        unmount();

        fakeSpeech([]);
        render(<VanBanMd chu={'*Ich komme.*'} nguPhap />);
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Nghe: Ich komme.' })));
        expect((await screen.findByRole('status')).textContent).not.toBe('');
    });

    it('thuật ngữ và tóm tắt ở bài B2: bảng thuật ngữ có mạo từ màu, ô Tóm tắt', () => {
        render(<VanBanMd chu={'*Fachwörter: das **Attribut**, -e (attribute) · **subjektiv** (subjective).*\n\n*In short: es can be a pronoun.*'} nguPhap />);
        const tn = screen.getByRole('region', { name: 'Thuật ngữ' });
        expect(
            within(tn)
                .getAllByRole('term')
                .map((x) => x.textContent),
        ).toEqual(['das Attribut, -e', 'subjektiv']);
        expect(
            within(tn)
                .getAllByRole('definition')
                .map((x) => x.textContent),
        ).toEqual(['attribute', 'subjective']);
        expect(tn.querySelector('.text-das')?.textContent).toBe('das ');
        expect(document.querySelector('[data-ghi-chu="tom-tat"]')?.textContent).toBe('Tóm tắtes can be a pronoun.');
    });
});
