import type { ReactNode } from 'react';
import { ChuMd } from './ChuMau';
import { KhungCuon } from './KhungCuon';
import { bangDoc, coBut, mauO, type BangMau, type LoaiCot } from '../../lib/mauNguPhap';
import { tiengCua } from '../../lib/soanMd';

const MAU_DAU: Record<Exclude<LoaiCot, null>, string> = {
    verb: 'bg-gp-verb-nen text-gp-verb',
    der: 'bg-der-nen text-der',
    die: 'bg-die-nen text-die',
    das: 'bg-das-nen text-das',
};
const MAU_THAN: Record<Exclude<LoaiCot, null>, string> = {
    verb: 'bg-gp-verb-nen font-semibold text-gp-verb',
    der: 'font-semibold text-der',
    die: 'font-semibold text-die',
    das: 'font-semibold text-das',
};

type Props = { b: BangMau; mau: boolean; lang?: string; veChu?: (o: string) => ReactNode };

/**
 * Bảng của bài học (đợt 27): khung bo, hàng tiêu đề nền mơ nhạt, hàng chẵn nền nhạt, cột đầu là nhãn đậm. mau (bài ngữ pháp): cột động từ, cột và nhãn
 * theo giống có màu, chỗ đậm trong ô tô bút dạ quang; veChu: cách vẽ chữ khác Markdown (bài soạn theo khối). Bảng rộng mà ít hàng (giống × hai cách)
 * thì trên điện thoại đổi hàng thành cột cho vừa màn, từ md trở lên giữ dạng quen thuộc.
 */
export function BangMd(p: Props) {
    const doc = bangDoc(p.b);
    if (!doc) return <Bang {...p} />;
    return (
        <>
            <Bang {...p} b={doc} className="md:hidden" />
            <Bang {...p} className="max-md:hidden" />
        </>
    );
}

function Bang({ b, mau, lang, veChu, className }: Props & { className?: string }) {
    const n = b.daiCot.length;
    const dinh = n >= 4 && b.nhanHang;
    // Cột ngắn không xuống dòng; cột dài có bề ngang tối thiểu để không thành một dải chữ hẹp
    const cot = (j: number) => {
        if (b.daiCot[j] <= 13) return 'whitespace-nowrap';
        if (n <= 2) return '';
        return n === 3 ? 'min-[22.5rem]:min-w-26' : 'min-w-28';
    };
    const O = `${n >= 4 ? 'px-2' : 'px-2.5'} py-2.5 align-top md:px-3.5`;
    // Bài ngữ pháp trộn tiếng Đức với lời giảng tiếng Anh: gắn tiếng cho từng ô để đọc đúng giọng và ngắt từ đúng chỗ
    const tieng = (o: string) => (mau && !veChu ? tiengCua(o) : undefined);
    const GHIM = dinh ? 'sticky left-0 z-1 shadow-[1px_0_0_var(--color-line)]' : '';
    return (
        <KhungCuon lang={lang} className={className}>
            <table className="w-full border-collapse text-left hyphens-auto [hyphenate-limit-chars:10_4_4]">
                {b.dau && (
                    <thead>
                        <tr>
                            {b.dau.map((o, j) => {
                                const m = mau ? b.cot.dau[j] : null;
                                return (
                                    <th
                                        key={j}
                                        scope="col"
                                        lang={tieng(o)}
                                        className={`${O} text-label leading-snug font-bold ${cot(j)} ${m ? MAU_DAU[m] : 'bg-tim-tint text-ink'} ${j === 0 ? GHIM : ''}`}
                                    >
                                        {veChu ? veChu(o) : <ChuMd chu={o} />}
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>
                )}
                <tbody>
                    {b.hang.map((h, i) => {
                        const g = mau ? b.giongHang[i] : null;
                        return (
                            <tr key={i} className={`border-t border-line bg-sheet even:bg-paper ${b.dau ? '' : 'first:border-t-0'}`}>
                                {h.map((o, j) => {
                                    const m = mau ? mauO(b, o, j) : null;
                                    const lop = `${O} ${cot(j)} ${m ? MAU_THAN[m] : ''}`;
                                    const chu = veChu ? veChu(o) : <ChuMd chu={o} but={mau && coBut(b, o, j) ? 'het' : undefined} />;
                                    if (j > 0 || !b.nhanHang) {
                                        return (
                                            <td key={j} lang={tieng(o)} className={`${lop} ${g && b.mauCaHang ? MAU_THAN[g] : ''}`}>
                                                {chu}
                                            </td>
                                        );
                                    }
                                    return (
                                        <th
                                            key={j}
                                            scope="row"
                                            lang={tieng(o)}
                                            className={`${lop} font-semibold ${m ? '' : g ? (b.mauCaHang ? MAU_DAU[g] : MAU_THAN[g]) : 'text-ink-2 [&_strong]:text-ink'} ${dinh && !m && !(g && b.mauCaHang) ? 'bg-inherit' : ''} ${GHIM}`}
                                        >
                                            {chu}
                                        </th>
                                    );
                                })}
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </KhungCuon>
    );
}

/** Bảng chỉ có một hàng tiêu đề (in | an | auf | …): dãy ô chữ xuống dòng được. */
export function DayChu({ cac }: { cac: string[] }) {
    return (
        <ul className="mt-3.5 flex flex-wrap gap-1.5 first:mt-0">
            {cac.map((o, i) => (
                <li key={i} className="rounded-[8px] border border-line bg-sheet px-3 py-1.5 font-semibold">
                    <ChuMd chu={o} />
                </li>
            ))}
        </ul>
    );
}
