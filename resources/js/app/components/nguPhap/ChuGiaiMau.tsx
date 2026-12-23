import type { MauBai } from '../../lib/soanMd';
import { t } from '../../i18n';

const O: Record<MauBai, string> = { verb: 'bg-gp-verb', nho: 'bg-but-da', der: 'bg-der', die: 'bg-die', das: 'bg-das' };

/** Dòng chú giải màu đầu bài ngữ pháp: chỉ các màu bài này có dùng. */
export function ChuGiaiMau({ mau, className = '' }: { mau: MauBai[]; className?: string }) {
    if (mau.length === 0) return null;
    return (
        <ul aria-label={t('nguPhap.chuGiai')} className={`flex flex-wrap gap-x-3.5 gap-y-1.5 text-label font-semibold text-ink-2 ${className}`}>
            {mau.map((m) => (
                <li key={m} className="inline-flex items-center gap-1.5">
                    <i aria-hidden="true" className={`size-3 rounded-[3px] ${O[m]}`} />
                    {m === 'verb' || m === 'nho' ? t(`nguPhap.mau.${m}`) : <span lang="de">{m}</span>}
                </li>
            ))}
        </ul>
    );
}
