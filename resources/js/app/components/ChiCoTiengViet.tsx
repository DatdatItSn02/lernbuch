import type { ReactNode } from 'react';
import { ngonNgu, t } from '../i18n';

/** Dòng chữ nhỏ báo nội dung bên dưới mới có tiếng Việt; giao diện tiếng Việt thì không hiện. */
export function DongChiCoTiengViet({ className = '' }: { className?: string }) {
    if (ngonNgu() === 'vi') return null;
    return <p className={`text-label text-ink-2 ${className}`}>{t('chung.chiCoTiengViet')}</p>;
}

/**
 * Đoạn giải thích: viet = còn tiếng Việt (API báo trong vi của câu, chỉ khi giao diện khác tiếng Việt và chưa có bản dịch):
 * có dòng báo phía trên và lang="vi". Giải thích đã dịch hay vốn không phải tiếng Việt thì hiện thường.
 */
export function GiaiThichViet({ viet, className = '', children }: { viet: boolean; className?: string; children: ReactNode }) {
    return (
        <>
            {viet && <DongChiCoTiengViet className="mt-1" />}
            <p lang={viet ? 'vi' : undefined} className={className}>
                {children}
            </p>
        </>
    );
}
