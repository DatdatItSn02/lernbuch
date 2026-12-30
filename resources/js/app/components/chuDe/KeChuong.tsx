import { Check, Lock } from 'lucide-react';
import { xongMuc, type MucXem } from '../../lib/cayChuDe';
import { BiaLon } from './BiaLon';

/**
 * Kệ chương (máy tính, làm lại 26/12): mọi chương của một nhóm thành ô ảnh, bấm thì chương đó lên khung xem ở trên. Ô nào cũng là
 * ảnh bìa, số và tên ở dưới; chương đang xem có tên màu nhấn. Tiến độ chỉ vẽ khi đã học dở (chương chưa học
 * không có thanh rỗng), học hết thì có dấu tích, bị khoá thì có ổ khoá. Số chương đứng trước tên, không đè lên ảnh (30/12).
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
                                    nay ? '' : 'group-hover:shadow-raised'
                                }`}
                            >
                                <span className="absolute inset-0 transition-transform duration-500 ease-[var(--ease-out)] group-hover:scale-[1.04] motion-reduce:transition-none">
                                    <BiaLon b={m.bia} nhan={m.nhan} sizes="13rem" mo={m.khoa} />
                                </span>
                            </span>
                            <span className="mt-2.5 flex items-start gap-2">
                                <span lang={m.duc ? 'de' : undefined} title={m.phu ?? undefined} className={`min-w-0 flex-1 font-display leading-tight font-bold break-words ${nay ? 'text-pen' : ''}`}>
                                    {m.bia && (
                                        <span aria-hidden="true" className={`mr-1.5 tabular-nums ${nay ? 'text-pen' : 'text-ink-2'}`}>
                                            {m.nhan}
                                        </span>
                                    )}
                                    {m.ten}
                                </span>
                                <span className="sr-only">, {doc(m)}</span>
                                {m.khoa ? (
                                    <Lock size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-ink-2" />
                                ) : (
                                    xong && (
                                        <Check size={18} strokeWidth={3} aria-hidden="true" className="shrink-0 text-success-ink" />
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
