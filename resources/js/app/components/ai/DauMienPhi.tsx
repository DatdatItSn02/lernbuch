import { Sparkles } from 'lucide-react';
import { t } from '../../i18n';
import { tGhep } from '../../i18n/ghep';
import type { TheTomTat } from '../../lib/noiDung';

/**
 * Dấu AI ngay sau từ trong danh sách: từ này đã có bài AI lưu sẵn, mở ra là đọc được, không trừ lượt. Dấu ẩn với trình đọc màn hình để tên liên kết
 * vẫn chỉ là từ; liên kết trỏ tới dấu bằng aria-describedby (moTaMienPhi) nên câu này được đọc ở phần mô tả.
 */
export function DauMienPhi({ the, id }: { the: Pick<TheTomTat, 'ai_explained'>; id: string }) {
    if (!the.ai_explained) return null;
    return <Sparkles size={17} id={id} aria-hidden="true" aria-label={t('ai.dauMienPhi')} data-dau-ai className="ml-2 inline-block align-[-0.15em] text-lua" />;
}

/** aria-describedby của liên kết: các phần mô tả đang có, thêm dấu AI khi từ có dấu. */
export const moTaMienPhi = (the: Pick<TheTomTat, 'ai_explained'>, id: string, san?: string) => [san, the.ai_explained && id].filter(Boolean).join(' ') || undefined;

/** Một dòng nói dấu đó nghĩa là gì; danh sách không có từ nào như vậy thì không vẽ. */
export function ChuThichMienPhi({ ds, className = 'mt-3' }: { ds: Pick<TheTomTat, 'ai_explained'>[]; className?: string }) {
    if (!ds.some((x) => x.ai_explained)) return null;
    return (
        <p data-chu-thich-ai className={`flex items-center gap-2 text-label text-ink-2 ${className}`}>
            <Sparkles size={18} aria-hidden="true" className="shrink-0 text-lua" />
            <span>{tGhep('ai.chuThichDau', { dam: <strong className="text-ink">{t('ai.dauMienPhi')}</strong> })}</span>
        </p>
    );
}
