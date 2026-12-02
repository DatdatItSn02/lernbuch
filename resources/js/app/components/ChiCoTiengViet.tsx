import type { ReactNode } from 'react';
import { ngonNgu, t } from '../i18n';

/** Dòng chữ nhỏ báo nội dung bên dưới mới có tiếng Việt; giao diện tiếng Việt thì không hiện. */
export function DongChiCoTiengViet({ className = '' }: { className?: string }) {
    if (ngonNgu() === 'vi') return null;
    return <p className={`text-label text-ink-2 ${className}`}>{t('chung.chiCoTiengViet')}</p>;
}

/** Đoạn giải thích chỉ có tiếng Việt: giao diện khác tiếng Việt thì có dòng báo phía trên và lang="vi". */
export function GiaiThichViet({ className = '', children }: { className?: string; children: ReactNode }) {
    const khacViet = ngonNgu() !== 'vi';
    return (
        <>
            <DongChiCoTiengViet className="mt-1" />
            <p lang={khacViet ? 'vi' : undefined} className={className}>
                {children}
            </p>
        </>
    );
}
