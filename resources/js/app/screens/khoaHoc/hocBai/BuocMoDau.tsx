import { Check, Volume2 } from 'lucide-react';
import { ChuMd, VanBanMd } from '../../../components/VanBanMd';
import { chuDoc, type TongQuan } from '../../../lib/hocBai';
import { soanMd, tiengCua, tiengDich } from '../../../lib/soanMd';
import { useNghe } from '../../../lib/useNghe';
import { t } from '../../../i18n';

/** Câu tiếng Đức chạm vào là nghe: cả ô là nút. */
export function OCau({ chu, className = '', children }: { chu: string; className?: string; children: React.ReactNode }) {
    const { dang, phat, loi } = useNghe();
    return (
        <button
            type="button"
            onClick={() => void phat(chu)}
            aria-busy={dang !== null}
            aria-label={t('nguPhap.ngheCau', { cau: chu })}
            className={`lb-hang flex w-full items-center gap-3 rounded-md text-left ${className}`}
        >
            <span className="min-w-0 flex-1">
                {children}
                {loi && <span className="mt-1 block text-label text-danger-ink">{loi}</span>}
            </span>
            <Volume2 size={20} aria-hidden="true" className={`shrink-0 ${dang !== null ? 'animate-pulse' : 'opacity-60'}`} />
        </button>
    );
}

/** Mục tiêu của bài: mỗi điều sẽ làm được là một dòng, bấm là nghe câu tiếng Đức (30/12: không còn ô màu cao hết màn). Bài viết khác khuôn thì vẽ như thường. */
export function BuocMucTieu({ body }: { body: string }) {
    const muc = soanMd(body).flatMap((k) => (k.kieu === 'ds' ? k.muc : []));
    if (muc.length === 0) return <VanBanMd chu={body} lang="de" />;
    return (
        <ul className="divide-y divide-line rounded-lg border border-line bg-sheet shadow-sheet">
            {muc.map((m, i) => (
                <li key={i}>
                    <OCau chu={chuDoc(m.chu)} className="px-4 py-3.5 lg:px-5">
                        <span lang="de" className="block text-[1.125rem] leading-snug font-bold break-words">
                            <ChuMd chu={m.chu} />
                        </span>
                        {m.phu && (
                            <span lang={tiengDich(m.phu)} className="mt-0.5 block leading-snug text-ink-2">
                                {m.phu}
                            </span>
                        )}
                    </OCau>
                </li>
            ))}
        </ul>
    );
}

/** Überblick của chương: lời dẫn và những việc làm được bên trái, các câu hay dùng để nghe bên phải. */
export function BuocTongQuan({ tq }: { tq: TongQuan }) {
    return (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-8">
            <div>
                <VanBanMd chu={tq.dau} lang={tiengCua(tq.dau)} />
                <ul className="mt-5 grid gap-2.5">
                    {tq.lam.map((x) => (
                        <li key={x} lang={tiengCua(x)} className="flex items-start gap-3 font-semibold">
                            <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-sm bg-gp-meo-nen text-success-ink">
                                <Check size={15} strokeWidth={3} />
                            </span>
                            <span className="min-w-0">
                                <ChuMd chu={x} />
                            </span>
                        </li>
                    ))}
                </ul>
                {tq.tomTat && (
                    <p lang={tiengCua(tq.tomTat)} className="mt-5 text-label text-ink-2">
                        <ChuMd chu={tq.tomTat} />
                    </p>
                )}
            </div>
            <ul aria-label={t('hocBai.cauHayDung')} className="grid content-start gap-2 rounded-lg bg-box p-3 text-on-box lg:p-4">
                {tq.cau.map((c, i) => (
                    <li key={i} className={c.dap ? 'ml-8 lg:ml-10' : 'mr-8 lg:mr-10'}>
                        <OCau chu={chuDoc(c.chu)} className={`min-h-12 px-4 py-2.5 ${c.dap ? 'rounded-br-[4px] bg-nhan text-on-nhan' : 'rounded-bl-[4px] bg-on-box/12'}`}>
                            <span lang="de" className="block leading-snug font-semibold break-words">
                                <ChuMd chu={c.chu} />
                            </span>
                        </OCau>
                    </li>
                ))}
            </ul>
        </div>
    );
}
