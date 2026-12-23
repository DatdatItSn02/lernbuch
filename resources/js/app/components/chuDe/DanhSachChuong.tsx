import { Check, Lock } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { biaChuDeVua } from '../../lib/bia';
import { demMuc, nhanMuc } from '../../lib/cayChuDe';
import { tachTen, type NhomChuDe } from '../../lib/noiDung';
import { t } from '../../i18n';
import { AnhBia } from '../AnhBia';

/**
 * Mọi chương của một nhóm (đợt 27g), mỗi chương một dòng: ảnh nhỏ, số, tên, thanh tiến độ. Nằm trong phiếu "Tất cả chương" trên điện
 * thoại, là cột trái trên máy tính. Nhóm chưa chương nào có ảnh thì ô ảnh đã mang số, dòng không ghi số lần nữa.
 */
export function DanhSachChuong({ nhom, k, onChon, laCau }: { nhom: NhomChuDe; k: number; onChon: (k: number) => void; laCau: boolean }) {
    const coAnh = nhom.parents.some((p) => biaChuDeVua(p.slug) !== null);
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
            {nhom.parents.map((p, i) => {
                const [ten, sau] = tachTen(p.name, '·');
                const { daHoc, tong } = demMuc(p);
                const nay = i === k;
                const nhan = nhanMuc(p.slug, i);
                const xong = tong > 0 && daHoc >= tong;
                return (
                    <li key={p.slug}>
                        <button
                            type="button"
                            aria-current={nay || undefined}
                            onClick={() => onChon(i)}
                            className={`lb-hang flex min-h-14 w-full items-center gap-3 rounded-md py-1.5 pr-2.5 pl-1.5 text-left ${nay ? 'bg-tim-tint' : 'hover:bg-sunken'}`}
                        >
                            <AnhBia b={biaChuDeVua(p.slug)} chu={coAnh ? null : nhan} className="size-11 rounded-[9px]" />
                            {coAnh && (
                                <span aria-hidden="true" className={`w-[1.4em] shrink-0 text-right font-display font-extrabold tabular-nums ${nay ? 'text-ink' : 'text-ink-2'}`}>
                                    {nhan}
                                </span>
                            )}
                            <span lang={sau ? 'de' : undefined} title={sau ?? undefined} className="min-w-0 flex-1 font-display leading-tight font-bold break-words">
                                {ten}
                            </span>
                            <span className="sr-only">, {t(laCau ? 'chuDeL.daHocCauSr' : 'chuDeL.daHocSr', { x: daHoc, n: tong })}</span>
                            {p.topics.every((cd) => cd.locked) ? (
                                <Lock size={18} aria-hidden="true" className="shrink-0 text-ink-2" />
                            ) : xong ? (
                                <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-[8px] bg-gp-meo-nen text-success-ink">
                                    <Check size={16} strokeWidth={3} />
                                </span>
                            ) : (
                                <span aria-hidden="true" className={`h-1.5 w-14 shrink-0 overflow-hidden rounded-sm ${nay ? 'bg-ink/15' : 'bg-line'}`}>
                                    <span className="block h-full rounded-sm bg-nhan-strong" style={{ width: `${tong > 0 ? (daHoc / tong) * 100 : 0}%` }} />
                                </span>
                            )}
                        </button>
                    </li>
                );
            })}
        </ol>
    );
}
