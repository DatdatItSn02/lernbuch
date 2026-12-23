import { ChuMd } from './ChuMau';
import type { ThuatNgu } from '../../lib/soanMd';
import { t } from '../../i18n';

const MAU = { der: 'text-der', die: 'text-die', das: 'text-das' } as const;

/** Bảng thuật ngữ của bài (dòng "Fachwörter: das **Attribut**, -e (attribute) · …" ở B2 trở lên): từ với mạo từ có màu, nghĩa bên cạnh. */
export function ThuatNguMd({ cac }: { cac: ThuatNgu[] }) {
    return (
        <section aria-label={t('nguPhap.thuatNgu')} className="mt-3.5 rounded-[12px] border border-line bg-sheet px-4 py-3 first:mt-0">
            <p className="font-display font-bold">{t('nguPhap.thuatNgu')}</p>
            <dl className="mt-1 md:columns-2 md:gap-x-8">
                {cac.map((x, i) => (
                    <div key={i} className="break-inside-avoid border-t border-line py-1.5 first:border-t-0">
                        <dt lang="de" className="font-semibold break-words">
                            {x.mao && <span className={MAU[x.mao]}>{x.mao} </span>}
                            {x.tu}
                            {x.duoi && <span className="font-normal text-ink-2">, {x.duoi}</span>}
                        </dt>
                        {x.nghia && (
                            <dd className="text-label text-ink-2">
                                <ChuMd chu={x.nghia} />
                            </dd>
                        )}
                    </div>
                ))}
            </dl>
        </section>
    );
}
