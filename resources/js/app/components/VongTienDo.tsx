import { t } from '../i18n';

/**
 * Giao diện L, đợt 10: vòng tiến độ nhỏ của một chủ đề hay một mục. Chưa học: vòng rỗng; đang học: cung theo tỉ lệ;
 * học hết: hình tròn đặc có dấu tích. Màu lấy từ biến CSS; trình đọc màn hình đọc "{x}/{n} từ" hoặc "đã học hết".
 */
export function VongTienDo({ daHoc, tong, className = '' }: { daHoc: number; tong: number; className?: string }) {
    const x = Math.max(0, Math.min(daHoc, tong));
    const het = tong > 0 && x >= tong;
    const nhan = het ? t('chuDeL.daHocHet') : t('chuDeL.vong', { x, n: tong });
    const r = 8;
    const chuVi = 2 * Math.PI * r;
    const tiLe = tong > 0 ? x / tong : 0;
    return (
        <svg role="img" aria-label={nhan} width="22" height="22" viewBox="0 0 22 22" className={`shrink-0 ${className}`} data-vong={het ? 'het' : x > 0 ? 'dang' : 'rong'}>
            {het ? (
                <>
                    <circle cx="11" cy="11" r="10" fill="var(--color-tim)" />
                    <path d="M6.5 11.2l3 3 6-6.2" fill="none" stroke="var(--color-on-tim)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </>
            ) : (
                <>
                    <circle cx="11" cy="11" r={r} fill="none" stroke="var(--color-line-strong)" strokeWidth="2.5" />
                    {x > 0 && (
                        <circle
                            cx="11"
                            cy="11"
                            r={r}
                            fill="none"
                            stroke="var(--color-tim)"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeDasharray={`${Math.max(tiLe * chuVi, 2)} ${chuVi}`}
                            transform="rotate(-90 11 11)"
                        />
                    )}
                </>
            )}
        </svg>
    );
}
