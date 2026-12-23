import { useEffect, useState, type MouseEvent, type RefObject } from 'react';

type Muc = { id: string; chu: string };

const giong = (a: Muc[], b: Muc[]) => a.length === b.length && a.every((x, i) => x.id === b[i].id && x.chu === b[i].chu);

/**
 * Mục lục của một trang dài (giao diện L, đợt 5a; đang dùng ở Cài đặt): gom mọi h2 có id dưới goc thành dải link nhảy tới
 * từng mục; nội dung đổi (mục hiện thêm sau khi tải) thì gom lại. Ít hơn 3 mục thì không vẽ gì.
 */
export function MucLucTrang({ goc, nhan }: { goc: RefObject<HTMLElement | null>; nhan: string }) {
    const [ds, setDs] = useState<Muc[]>([]);

    useEffect(() => {
        const el = goc.current;
        if (!el) return;
        const gom = () => {
            const moi = [...el.querySelectorAll<HTMLHeadingElement>('h2[id]')].map((h) => ({ id: h.id, chu: (h.textContent ?? '').trim() })).filter((m) => m.chu !== '');
            setDs((cu) => (giong(cu, moi) ? cu : moi));
        };
        gom();
        const theoDoi = new MutationObserver(gom);
        theoDoi.observe(el, { childList: true, subtree: true });
        return () => theoDoi.disconnect();
    }, [goc]);

    if (ds.length < 3) return null;

    const nhay = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
        e.preventDefault();
        const dich = document.getElementById(id);
        if (!dich) return;
        dich.tabIndex = -1;
        dich.scrollIntoView?.({ block: 'start' });
        dich.focus({ preventScroll: true });
    };

    return (
        <nav aria-label={nhan} data-muc-luc className="mt-4">
            <ul className="flex gap-1.5 overflow-x-auto overflow-y-hidden pb-1 md:flex-wrap">
                {ds.map((m) => (
                    <li key={m.id} className="shrink-0">
                        <a
                            href={`#${m.id}`}
                            onClick={(e) => nhay(e, m.id)}
                            className="inline-flex min-h-11 items-center rounded-pill border border-line px-3 text-label font-semibold whitespace-nowrap text-ink-2 transition-colors duration-200 hover:border-line-strong hover:text-ink"
                        >
                            {m.chu}
                        </a>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
