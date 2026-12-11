import { t } from '../i18n';

/** Lời giải thích của thẻ (việc từ, nghe, đọc C3); không có thì không vẽ gì. */
export function GiaiThich({ chu, className = 'mt-3' }: { chu: string | undefined; className?: string }) {
    if (!chu) return null;
    return (
        <p className={`${className} border-l-2 border-tim pl-3`}>
            <span className="block text-label font-semibold text-ink-2">{t('luyen.giaiThich')}</span>
            {chu}
        </p>
    );
}
