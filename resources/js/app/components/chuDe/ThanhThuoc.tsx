import type { TienDoChuDe } from '../../lib/hoc';
import { so, t } from '../../i18n';

/** Số từ đã thuộc (mức 4, 5), đang học (mức 1 đến 3), chưa học của một chủ đề hay bộ thẻ. */
export function baMuc(tienDo: TienDoChuDe): { thuoc: number; hoc: number; moi: number; tong: number } {
    const [moi = 0, a = 0, b = 0, c = 0, d = 0, e = 0] = tienDo.levels;
    return { thuoc: d + e, hoc: a + b + c, moi, tong: moi + a + b + c + d + e };
}

/** Thanh ba màu của một chủ đề (đợt 27g) và ba con số: đã thuộc, đang học, chưa học. Thay cho các dòng chữ tả tiến độ. */
export function ThanhThuoc({ tienDo, className = '', toi = false }: { tienDo: TienDoChuDe; className?: string; /** Nằm trên khối tối. */ toi?: boolean }) {
    const { thuoc, hoc, moi, tong } = baMuc(tienDo);
    if (tong === 0) return null;
    const phan = [
        { ma: 'thuoc', n: thuoc, mau: toi ? 'bg-nhan' : 'bg-pen dark:bg-nhan', chu: t('chuDeL.thuoc') },
        { ma: 'hoc', n: hoc, mau: toi ? 'bg-nhan/50' : 'bg-nhan dark:bg-nhan/50', chu: t('chuDeL.dangHoc') },
        { ma: 'moi', n: moi, mau: toi ? 'bg-on-box/20' : 'bg-line', chu: t('chuDeL.chuaHoc') },
    ];
    return (
        <div className={className}>
            <div role="img" aria-label={t('chuDeL.baMuc', { n: so(tong), thuoc: so(thuoc), hoc: so(hoc), moi: so(moi), den: so(tienDo.due) })} className="flex h-2.5 gap-0.5 overflow-hidden rounded-[5px]">
                {phan
                    .filter((p) => p.n > 0)
                    .map((p) => (
                        <span key={p.ma} data-phan={p.ma} className={`min-w-1.5 rounded-[2px] ${p.mau} transition-[flex-grow] duration-400 motion-reduce:transition-none`} style={{ flexGrow: p.n, flexBasis: 0 }} />
                    ))}
            </div>
            <ul aria-hidden="true" className={`mt-2 flex flex-wrap gap-x-4 gap-y-1 text-label font-semibold ${toi ? 'text-on-box-2' : 'text-ink-2'}`}>
                {phan.map((p) => (
                    <li key={p.ma} className="flex items-center gap-1.5">
                        <span className={`size-2.5 rounded-[3px] ${p.mau}`} />
                        <b className={`tabular-nums ${toi ? 'text-on-box' : 'text-ink'}`}>{so(p.n)}</b>
                        {p.chu}
                    </li>
                ))}
            </ul>
        </div>
    );
}
