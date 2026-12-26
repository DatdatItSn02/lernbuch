import { Bookmark, Lightbulb, ListChecks, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import type { LoaiGhiChu } from '../../lib/mauNguPhap';
import { t, type Khoa } from '../../i18n';

const HOP: Record<LoaiGhiChu | 'tom-tat' | 'nhac-lai' | 'loi-hay-gap', { nhan: Khoa; Icon: typeof Bookmark; nen: string; chu: string }> = {
    meo: { nhan: 'nguPhap.meo', Icon: Lightbulb, nen: 'bg-gp-meo-nen', chu: 'text-gp-meo' },
    'chu-y': { nhan: 'nguPhap.chuY', Icon: TriangleAlert, nen: 'bg-gp-chu-y-nen', chu: 'text-gp-chu-y' },
    nho: { nhan: 'nguPhap.nho', Icon: Bookmark, nen: 'bg-gp-nho-nen', chu: 'text-gp-nho' },
    'loi-hay-gap': { nhan: 'ai.loiHayGap', Icon: TriangleAlert, nen: 'bg-gp-chu-y-nen', chu: 'text-gp-chu-y' },
    'nhac-lai': { nhan: 'nguPhap.nhacLai', Icon: Bookmark, nen: 'bg-gp-nho-nen', chu: 'text-gp-nho' },
    'tom-tat': { nhan: 'nguPhap.tomTat', Icon: ListChecks, nen: 'bg-gp-nho-nen', chu: 'text-gp-nho' },
};

/** Ô ghi chú (đợt 27): Mẹo xanh lá, Chú ý (và Lỗi hay gặp) cam, Nhớ xanh dương, luôn có hình và nhãn chữ; không có loại thì ô nền chìm. */
export function HopGhiChu({ loai, lang, children }: { loai: keyof typeof HOP | null; lang?: string; children: ReactNode }) {
    if (!loai) {
        return (
            <aside lang={lang} className="mt-3.5 rounded-[12px] bg-sunken px-4 py-3 first:mt-0">
                {children}
            </aside>
        );
    }
    const { nhan, Icon, nen, chu } = HOP[loai];
    return (
        <aside data-ghi-chu={loai} className={`mt-3.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 rounded-[12px] px-3.5 py-3 first:mt-0 ${nen}`}>
            <span className={`mt-0.5 grid size-8 place-items-center rounded-[8px] bg-sheet ${chu}`}>
                <Icon size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0">
                <p className={`font-display font-bold ${chu}`}>{t(nhan)}</p>
                <div lang={lang} className="mt-0.5">
                    {children}
                </div>
            </div>
        </aside>
    );
}
