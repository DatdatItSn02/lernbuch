import { ClipboardCheck } from 'lucide-react';
import { Link } from 'react-router';
import type { ThamSoDe } from '../lib/deLuyen';
import { t } from '../i18n';

/**
 * Dải ở đầu màn của một phần khi đang làm đề luyện (G5 tuần 8). ghi: null trước khi nộp, true hay false theo câu trả lời của
 * máy chủ sau khi nộp.
 */
export function DaiDeLuyen({ d, ghi }: { d: ThamSoDe | null; ghi: boolean | null }) {
    if (!d) return null;
    const cau = ghi === null ? t('deLuyen.dangLamDe') : ghi ? t('deLuyen.daGhi') : t('deLuyen.khongGhi');
    return (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line bg-sunken px-5 py-3 md:px-8">
            <ClipboardCheck size={20} aria-hidden="true" className="shrink-0 text-tim" />
            <p role="status" className={`min-w-0 flex-1 ${ghi === true ? 'font-semibold' : ''}`}>
                {cau}
            </p>
            <Link to={`/de-luyen/${d.de}`} className="inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-2">
                {t('deLuyen.quayLai')}
            </Link>
        </div>
    );
}
