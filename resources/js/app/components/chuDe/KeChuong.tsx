import { Check, Lock } from 'lucide-react';
import { xongMuc, type MucXem } from '../../lib/cayChuDe';
import { BiaLon } from './BiaLon';

/**
 * Kệ chương (máy tính, làm lại 26/12): mọi chương của một nhóm thành ô ảnh, bấm thì chương đó lên khung xem ở trên. Ô nào cũng là
 * ảnh bìa có số, tên ở dưới; chương đang xem có viền đậm quanh ảnh và ô số nền đậm. Tiến độ chỉ vẽ khi đã học dở (chương chưa học
 * không có thanh rỗng), học hết thì có dấu tích, bị khoá thì có ổ khoá. Ô số có viền hay bóng để tách khỏi ảnh cùng màu (27/12).
 */
export function KeChuong({ ds, k, onChon, doc }: { ds: MucXem[]; k: number; onChon: (k: number) => void; doc: (m: MucXem) => string }) {
    return (
        <ol className="grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-x-5 gap-y-7">
            {ds.map((m, i) => {
                const nay = i === k;
                const xong = xongMuc(m);
                return (
                    <li key={m.ma}>
                        <button type="button" aria-current={nay || undefined} onClick={() => onChon(i)} className="group block w-full rounded-md text-left">
                            <span
                                className={`relative block aspect-[16/10] overflow-hidden rounded-md transition-shadow duration-200 ${
                                    nay ? 'shadow-[0_0_0_3px_var(--color-paper),0_0_0_5px_var(--color-ink)]' : 'group-hover:shadow-raised'
                                }`}
                            >
                                <span className="absolute inset-0 transition-transform duration-500 ease-[var(--ease-out)] group-hover:scale-[1.04] motion-reduce:transition-none">
                                    <BiaLon b={m.bia} nhan={m.nhan} sizes="13rem" mo={m.khoa} />
                                </span>
                                {m.bia && (
                                    <span
                                        aria-hidden="true"
                                        className={`absolute top-2 left-2 grid h-7 min-w-7 place-items-center rounded-[8px] px-1.5 font-display text-label font-extrabold tabular-nums ${
                                            nay ? 'bg-ink text-paper shadow-[0_0_0_1.5px_var(--color-paper)]' : `shadow-[0_1px_5px_rgb(15_18_28/0.3)] ${xong ? 'bg-gp-meo-nen text-success-ink' : 'bg-paper text-ink'}`
                                        }`}
                                    >
                                        {m.nhan}
                                    </span>
                                )}
                            </span>
                            <span className="mt-2.5 flex items-start gap-2">
                                <span lang={m.duc ? 'de' : undefined} title={m.phu ?? undefined} className="min-w-0 flex-1 font-display leading-tight font-bold break-words">
                                    {m.ten}
                                </span>
                                <span className="sr-only">, {doc(m)}</span>
                                {m.khoa ? (
                                    <Lock size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-ink-2" />
                                ) : (
                                    xong && (
                                        <span aria-hidden="true" className="grid size-5.5 shrink-0 place-items-center rounded-[6px] bg-gp-meo-nen text-success-ink">
                                            <Check size={14} strokeWidth={3} />
                                        </span>
                                    )
                                )}
                            </span>
                            {!m.khoa && !xong && m.daHoc > 0 && (
                                <span aria-hidden="true" className="mt-2 block h-1.5 overflow-hidden rounded-sm bg-line">
                                    <span className="block h-full rounded-sm bg-nhan-strong" style={{ width: `${(m.daHoc / m.tong) * 100}%` }} />
                                </span>
                            )}
                        </button>
                    </li>
                );
            })}
        </ol>
    );
}
