// Khung của một bài làm (29/12, người dùng: "còn không gian dư trên giao diện, nhiều chữ gây nhàm chán"): Viết, Nói. Đề là khối tối có ảnh, trên
// máy tính đứng yên bên trái; chỗ làm bài bên phải, thấy cả hai mà không phải cuộn. Điện thoại: đề trên, chỗ làm dưới.
import { Check } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { Bia } from '../lib/bia';
import { rung } from '../lib/rung';
import { BiaLon } from './chuDe/BiaLon';
import { NutVe } from './NutVe';

export function KhungLam({ anh, ve, ten, langTen = 'de', nhan = [], de, tran = false, hep = false, children }: { anh: Bia | null; ve: { to: string; nhan: string }; ten: string; langTen?: string; /** Nhãn ngắn cạnh tên: cấp, kỳ thi, thời gian. */ nhan?: (string | null | undefined | false)[]; de?: ReactNode; /** Phần bên phải tự có các thẻ riêng, không nằm trong một khung. */ tran?: boolean; /** Cột đề hẹp lại, nhường chỗ cho nội dung (bài ngữ pháp có bảng). */ hep?: boolean; children: ReactNode }) {
    const cac = nhan.filter((x): x is string => !!x);
    return (
        <div data-khung-lam className={`lg:grid lg:items-start lg:gap-6 ${hep ? 'lg:grid-cols-[minmax(17rem,21rem)_minmax(0,1fr)]' : 'lg:grid-cols-[minmax(20rem,5fr)_minmax(0,8fr)]'}`}>
            <header data-canh className="overflow-hidden bg-box text-on-box md:rounded-lg lg:sticky lg:top-22 lg:flex lg:h-[max(30rem,calc(100dvh-7.5rem))] lg:max-h-[56rem] lg:flex-col">
                <div className="relative h-32 shrink-0 md:h-40 lg:h-auto lg:min-h-28 lg:flex-1 lg:shrink">
                    <BiaLon b={anh} nhan="" sizes="(min-width: 64rem) 34rem, 100vw" uuTien />
                    <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_40%,var(--color-box))]" />
                    <div className="absolute top-3 left-3">
                        <NutVe tren="canh" macDinh={ve.to} nhan={ve.nhan} />
                    </div>
                </div>
                <div className="relative -mt-4 min-h-0 px-5 pb-5 md:px-7 md:pb-7 lg:max-h-[78%] lg:shrink-0 lg:overflow-y-auto">
                    {cac.length > 0 && (
                        <ul className="flex flex-wrap gap-1.5 text-label font-semibold">
                            {cac.map((x) => (
                                <li key={x} className="rounded-[6px] bg-box-2 px-2 py-0.5 text-on-box-2 tabular-nums">
                                    {x}
                                </li>
                            ))}
                        </ul>
                    )}
                    <h1 lang={langTen} className="mt-2 text-headline leading-tight font-bold break-words hyphens-auto lg:text-[calc(1.875rem*var(--type-scale))]">
                        {ten}
                    </h1>
                    {de}
                </div>
            </header>
            <div className={tran ? 'min-w-0 md:mt-4 lg:mt-0' : 'min-w-0 bg-sheet md:mt-4 md:rounded-lg md:border md:border-line lg:mt-0 lg:min-h-[min(56rem,max(30rem,calc(100dvh-7.5rem)))]'}>{children}</div>
        </div>
    );
}

/** Đề nêu lại đúng các ý ở dưới ("Schreiben Sie ihm: gratulieren; zusagen; …"): bỏ phần liệt kê, vì mỗi ý đã là một ô. */
export function deGon(de: string, y: string[]): string {
    const ke = y.join('; ');
    const i = ke === '' ? -1 : de.indexOf(ke);
    if (i < 0) return de;
    return `${de.slice(0, i).trimEnd()} ${de.slice(i + ke.length).replace(/^\s*\.\s*/, '\n')}`.trim();
}

/** Đề bài và các ý phải có; chạm vào một ý để đánh dấu đã viết (nói) tới nó. Dấu chỉ để tự nhắc, không lưu. */
export function DeBai({ de, y, nhanY, them }: { de: string; y: string[]; nhanY: string; them?: ReactNode }) {
    const [xong, setXong] = useState<ReadonlySet<number>>(() => new Set());
    const bat = (i: number) => {
        rung('cham');
        setXong((cu) => {
            const moi = new Set(cu);
            if (!moi.delete(i)) moi.add(i);
            return moi;
        });
    };
    return (
        <>
            <p lang="de" className="mt-3 leading-relaxed whitespace-pre-line text-on-box lg:text-[1.0625rem]">
                {deGon(de, y)}
            </p>
            {y.length > 0 && (
                <ul lang="de" aria-label={nhanY} className="mt-3.5 grid gap-1.5">
                    {y.map((x, i) => {
                        const co = xong.has(i);
                        return (
                            <li key={x}>
                                <button
                                    type="button"
                                    aria-pressed={co}
                                    onClick={() => bat(i)}
                                    className={`flex min-h-11 w-full items-center gap-3 rounded-md px-3 py-2 text-left leading-snug font-semibold transition-colors duration-200 ${co ? 'bg-on-box/6 text-on-box-2 line-through decoration-on-box/40' : 'bg-on-box/12 hover:bg-on-box/18'}`}
                                >
                                    <span aria-hidden="true" className={`grid size-6 shrink-0 place-items-center rounded-[7px] ${co ? 'bg-nhan text-on-nhan' : 'border-2 border-on-box/40'}`}>
                                        {co && <Check size={15} strokeWidth={3.2} />}
                                    </span>
                                    <span className="min-w-0 break-words">{x}</span>
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
            {them}
        </>
    );
}

/** Phần phụ của đề (tiêu chí chấm, bài mẫu): gập sẵn. */
export function PhanGap({ ten, children }: { ten: string; children: ReactNode }) {
    return (
        <details className="mt-1.5 border-t border-on-box/15 first-of-type:mt-4">
            <summary className="lb-gap flex min-h-12 cursor-pointer items-center font-semibold">{ten}</summary>
            <div className="pb-3 text-on-box-2">{children}</div>
        </details>
    );
}
