import { type KhoiMd, manhMd, tachMd } from '../lib/md';

/** Chữ một dòng: đậm, nghiêng, đậm nghiêng (không dùng HTML). */
export function ChuMd({ chu }: { chu: string }) {
    return (
        <>
            {manhMd(chu).map((m, i) =>
                m.dam && m.nghieng ? (
                    <strong key={i}>
                        <em>{m.chu}</em>
                    </strong>
                ) : m.dam ? (
                    <strong key={i}>{m.chu}</strong>
                ) : m.nghieng ? (
                    <em key={i}>{m.chu}</em>
                ) : (
                    <span key={i}>{m.chu}</span>
                ),
            )}
        </>
    );
}

const O = 'border border-line px-3 py-1.5 align-top';

function Khoi({ k }: { k: KhoiMd }) {
    switch (k.kieu) {
        case 'doan':
            return (
                <p className="mt-3 break-words first:mt-0">
                    {k.dong.map((d, i) => (
                        <span key={i} className="block">
                            <ChuMd chu={d} />
                        </span>
                    ))}
                </p>
            );
        case 'ds': {
            const Ds = k.so ? 'ol' : 'ul';
            return (
                <Ds className={`mt-3 space-y-1 pl-5 first:mt-0 ${k.so ? 'list-decimal' : 'list-disc'}`}>
                    {k.muc.map((m, i) => (
                        <li key={i} className="break-words">
                            <ChuMd chu={m} />
                        </li>
                    ))}
                </Ds>
            );
        }
        case 'bang':
            return (
                <div className="mt-3 overflow-x-auto overflow-y-hidden first:mt-0">
                    <table className="border-collapse text-left">
                        {k.dau && (
                            <thead>
                                <tr>
                                    {k.dau.map((o, i) => (
                                        <th key={i} scope="col" className={`${O} bg-sunken font-semibold`}>
                                            <ChuMd chu={o} />
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                        )}
                        <tbody>
                            {k.hang.map((h, i) => (
                                <tr key={i}>
                                    {h.map((o, j) => (
                                        <td key={j} className={O}>
                                            <ChuMd chu={o} />
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            );
        case 'trich':
            return (
                <blockquote className="mt-3 border-l-[3px] border-line-strong py-0.5 pl-3 first:mt-0">
                    {k.con.map((c, i) => (
                        <Khoi key={i} k={c} />
                    ))}
                </blockquote>
            );
    }
}

/** Vẽ markdown nhỏ của nội dung khoá học (lib/md.ts): đoạn, danh sách, bảng cuộn ngang, trích dẫn. */
export function VanBanMd({ chu, lang, className = '' }: { chu: string; lang?: string; className?: string }) {
    return (
        <div lang={lang} className={className}>
            {tachMd(chu).map((k, i) => (
                <Khoi key={i} k={k} />
            ))}
        </div>
    );
}
