import { Check, Lock } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { xongMuc, type MucXem } from '../../lib/cayChuDe';
import { AnhBia } from '../AnhBia';

/**
 * Mọi chương của một nhóm (đợt 27g), mỗi chương một dòng: ảnh nhỏ, số, tên, thanh tiến độ. Nằm trong phiếu "Tất cả chương" trên điện
 * thoại, là cột trái trên máy tính. Nhóm chưa chương nào có ảnh thì ô ảnh đã mang số, dòng không ghi số lần nữa.
 */
export function DanhSachChuong({ ds, k, onChon, doc }: { ds: MucXem[]; k: number; onChon: (k: number) => void; doc: (m: MucXem) => string }) {
    const coAnh = ds.some((m) => m.bia !== null);
    // Danh sách dài hơn khung: đưa chương đang chọn vào tầm nhìn, chỉ cuộn khung chứa danh sách, không cuộn trang
    const khung = useRef<HTMLOListElement>(null);
    useEffect(() => {
        const nay = khung.current?.children[k] as HTMLElement | undefined;
        const cuon = khung.current?.closest<HTMLElement>('[data-cuon]');
        if (!nay || !cuon || cuon.scrollHeight <= cuon.clientHeight) return;
        const tren = nay.getBoundingClientRect().top - cuon.getBoundingClientRect().top;
        if (tren < 0 || tren + nay.offsetHeight > cuon.clientHeight) cuon.scrollTop += tren - (cuon.clientHeight - nay.offsetHeight) / 2;
    }, [k]);
    return (
        <ol ref={khung} className="grid gap-0.5">
            {ds.map((m, i) => {
                const nay = i === k;
                return (
                    <li key={m.ma}>
                        <button
                            type="button"
                            aria-current={nay || undefined}
                            onClick={() => onChon(i)}
                            className={`lb-hang flex min-h-14 w-full items-center gap-3 rounded-md py-1.5 pr-2.5 pl-1.5 text-left ${nay ? 'bg-tim-tint' : 'hover:bg-sunken'}`}
                        >
                            <AnhBia b={m.bia} chu={coAnh ? null : m.nhan} className="size-11 rounded-[9px]" />
                            {coAnh && (
                                <span aria-hidden="true" className={`w-[1.4em] shrink-0 text-right font-display font-extrabold tabular-nums ${nay ? 'text-ink' : 'text-ink-2'}`}>
                                    {m.nhan}
                                </span>
                            )}
                            <span lang={m.duc ? 'de' : undefined} title={m.phu ?? undefined} className="min-w-0 flex-1 font-display leading-tight font-bold break-words">
                                {m.ten}
                            </span>
                            <span className="sr-only">, {doc(m)}</span>
                            {m.khoa ? (
                                <Lock size={18} aria-hidden="true" className="shrink-0 text-ink-2" />
                            ) : xongMuc(m) ? (
                                <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-[8px] bg-gp-meo-nen text-success-ink">
                                    <Check size={16} strokeWidth={3} />
                                </span>
                            ) : (
                                <span aria-hidden="true" className={`h-1.5 w-14 shrink-0 overflow-hidden rounded-sm ${nay ? 'bg-ink/15' : 'bg-line'}`}>
                                    <span className="block h-full rounded-sm bg-nhan-strong" style={{ width: `${m.tong > 0 ? (m.daHoc / m.tong) * 100 : 0}%` }} />
                                </span>
                            )}
                        </button>
                    </li>
                );
            })}
        </ol>
    );
}
