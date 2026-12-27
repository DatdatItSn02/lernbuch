import type { ReactNode } from 'react';
import type { DeVietTomTat } from '../../lib/viet';

/** Số dòng kẻ trống trên tờ giấy: đề càng dài thì càng nhiều dòng. */
export function soDongKe(tu: number): number {
    return tu <= 40 ? 2 : tu <= 100 ? 3 : tu <= 160 ? 4 : 5;
}

/** Bề ngang (phần trăm) của các dòng chữ đã viết, vẽ thay cho bài đã nộp. */
const NET = [96, 88, 100, 74, 92];

/** Tờ giấy (27/12): nền giấy, góc trên bên phải gấp lại. */
export function ToGiay({ children, className = '' }: { children: ReactNode; className?: string }) {
    return (
        <span className={`relative flex flex-col rounded-md rounded-tr-none border border-line bg-sheet ${className}`}>
            <span
                aria-hidden="true"
                className="absolute -top-px -right-px size-6 rounded-bl-[5px] border-b border-l border-line bg-[linear-gradient(to_top_right,var(--color-sunken)_50%,var(--color-paper)_51%)]"
            />
            {children}
        </span>
    );
}

/**
 * Phần giữa của tờ giấy: cho thấy phải viết gì. Biểu mẫu là các ô có nhãn, kẻ từng chữ như tờ khai giấy (không giống
 * ô nhập của web, để không ai bấm vào đây mà gõ), viết lại câu là câu gốc và từ cho sẵn, đề tự do là các ý rồi
 * tới dòng kẻ. Đã viết thì dòng kẻ có nét mực. Chỉ là hình minh hoạ ở danh sách; ở khối đầu (to) thì là chữ để đọc.
 */
export function MatGiay({ d, to = false }: { d: DeVietTomTat; to?: boolean }) {
    const y = d.preview ?? [];
    const daViet = d.last !== null;
    const chu = to ? 'leading-snug' : 'truncate text-label';

    if (d.kind === 'form') {
        return (
            <span aria-hidden={to ? undefined : true} lang={to ? 'de' : undefined} data-giay="form" className={`grid ${to ? 'gap-2.5 grid-cols-2 gap-x-3 sm:gap-x-4' : 'gap-2'}`}>
                {y.slice(0, to ? 6 : daViet ? 2 : 3).map((nhan) => (
                    <span key={nhan} className="flex min-w-0 flex-col justify-end">
                        <span className={`text-label text-ink-2 ${to ? 'break-words hyphens-auto' : 'truncate leading-tight'}`}>{nhan}</span>
                        <span
                            aria-hidden="true"
                            className={`mt-1 flex items-center border border-line-strong/45 bg-[repeating-linear-gradient(to_right,transparent_0_13px,color-mix(in_oklab,var(--color-line-strong)_38%,transparent)_13px_14px)] px-1 ${to ? 'h-6' : 'h-4.5'}`}
                        >
                            {daViet && <i className="h-[3px] w-3/5 rounded-sm bg-der/70" />}
                        </span>
                    </span>
                ))}
            </span>
        );
    }

    if (d.kind === 'rewrite') {
        const [cau, tu] = y;
        return (
            <span aria-hidden={to ? undefined : true} lang={to ? 'de' : undefined} data-giay="rewrite" className="block">
                <span className={`${to ? 'block leading-snug' : 'line-clamp-3 text-label'} text-ink-2`}>{cau}</span>
                {tu && <span className={`mt-2 inline-block rounded-sm bg-but-da px-1.5 font-bold ${to ? '' : 'text-label'}`}>{tu}</span>}
                <Ke n={1} daViet={daViet} />
            </span>
        );
    }

    return (
        <span aria-hidden={to ? undefined : true} lang={to ? 'de' : undefined} data-giay="free" className="block">
            <span className={`grid ${to ? 'gap-1.5' : 'gap-0.5'}`}>
                {y.slice(0, to ? 6 : 3).map((x) => (
                    <span key={x} className={`flex min-w-0 gap-2 text-ink-2 ${to ? 'items-start' : 'items-center'}`}>
                        <i aria-hidden="true" className={`size-1.5 shrink-0 rounded-[2px] bg-nhan-strong ${to ? 'mt-[0.5em]' : ''}`} />
                        <span className={`min-w-0 ${chu}`}>{x}</span>
                    </span>
                ))}
            </span>
            <Ke n={soDongKe(d.min_words) - (daViet && !to ? 1 : 0)} daViet={daViet} />
        </span>
    );
}

function Ke({ n, daViet }: { n: number; daViet: boolean }) {
    return (
        <span aria-hidden="true" data-ke={n} className="mt-1.5 block">
            {Array.from({ length: n }, (_, i) => (
                <span key={i} className="flex h-5 items-end border-b border-line-strong/40 pb-1">
                    {daViet && <i className="h-[3px] rounded-sm bg-der/70" style={{ width: `${i === n - 1 ? 46 : NET[i % NET.length]}%` }} />}
                </span>
            ))}
        </span>
    );
}
