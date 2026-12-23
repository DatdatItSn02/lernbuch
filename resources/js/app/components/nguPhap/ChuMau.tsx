import type { ReactNode } from 'react';
import { butTrongCau } from '../../lib/soanMd';
import { manhMd, type ManhMd } from '../../lib/md';

/** Bút dạ quang (đợt 27): chỗ cần nhớ của một câu ví dụ hay một ô bảng, đánh dấu được cả một phần của từ. */
export function But({ children }: { children: ReactNode }) {
    return <mark className="rounded-[4px] bg-but-da box-decoration-clone px-[2px] font-bold text-ink">{children}</mark>;
}

/** "-en", "-n" (đuôi, dạng số nhiều) không bị ngắt dòng ngay sau gạch: chèn ký tự nối không hiện sau gạch đầu của đuôi. */
const giuDuoi = (s: string) => s.replace(/(^|[\s(,/→+¨])-(?=\p{L})/gu, '$1-\u2060');

/** Các mảnh chữ: đậm, nghiêng, đậm nghiêng; but[i] thì mảnh đó tô bút dạ quang. */
export function Manh({ manh, but }: { manh: ManhMd[]; but?: boolean[] }) {
    return (
        <>
            {manh.map((m, i) => {
                const chu = giuDuoi(m.chu);
                const dam = m.dam ? but?.[i] ? <But>{chu}</But> : <strong>{chu}</strong> : chu;
                return m.nghieng ? <em key={i}>{dam}</em> : <span key={i}>{dam}</span>;
            })}
        </>
    );
}

/**
 * Chữ một dòng (không dùng HTML). but: 'cau' tô chỗ đậm nằm trong câu ví dụ in nghiêng, 'het' tô mọi chỗ đậm (ô bảng), không có thì chỉ in đậm.
 */
export function ChuMd({ chu, but }: { chu: string; but?: 'cau' | 'het' }) {
    const manh = manhMd(chu);
    return <Manh manh={manh} but={but === 'het' ? manh.map((m) => m.dam) : but === 'cau' ? butTrongCau(manh) : undefined} />;
}
