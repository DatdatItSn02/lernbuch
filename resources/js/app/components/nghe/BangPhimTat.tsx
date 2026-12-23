import { t } from '../../i18n';

/** Danh sách phím tắt gập lại được (việc từ, nghe, đọc A1, A2): mỗi dòng là phím và việc. Máy chạm không có bàn phím rời thì ẩn. */
export function BangPhimTat({ ds }: { ds: [phim: string, viec: string][] }) {
    return (
        <details className="text-label text-ink-2 pointer-coarse:hidden">
            <summary className="lb-gap inline-flex min-h-11 cursor-pointer items-center font-semibold">{t('nghe.phimTat')}</summary>
            <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                {ds.map(([phim, viec]) => (
                    <div key={phim} className="contents">
                        <dt>
                            <kbd className="rounded-sm border border-current/40 px-1.5 font-sans tabular-nums">{phim}</kbd>
                        </dt>
                        <dd>{viec}</dd>
                    </div>
                ))}
            </dl>
        </details>
    );
}
