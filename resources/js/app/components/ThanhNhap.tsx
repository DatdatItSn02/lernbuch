// Giao diện L, đợt 18a (docs/viec-giao-dien-l-dot-18.md mục 3; bản mẫu design/mau/luyen-tap.html màn 1): thanh nhập nằm sát
// trên bàn phím của máy chạm: phím ä ö ü ß, phím chữ hoa và nút chính của bước. Một thanh cho cả app, nhận mọi ô có data-go-duc.
import { ArrowBigUp } from 'lucide-react';
import { useEffect, useState, useSyncExternalStore, type RefObject, type SyntheticEvent } from 'react';
import { chenVaoO, coDauTiengViet, khoNut, mayCham, useBanPhim, type NutNhap, type OGo } from '../lib/banPhim';
import { t } from '../i18n';

const KY_TU = ['ä', 'ö', 'ü', 'ß'] as const;
const HOA: Record<string, string> = { ä: 'Ä', ö: 'Ö', ü: 'Ü', ß: 'ẞ' };
const PHIM =
    'grid h-11 w-11 min-w-9 place-items-center rounded-md border border-b-[3px] border-line bg-paper text-title font-bold transition-[translate] duration-100 hover:bg-sunken active:translate-y-0.5 active:border-b';

/** Bấm phím không được làm ô gõ mất con trỏ (bàn phím sẽ đóng). */
const giuO = { onPointerDown: (e: SyntheticEvent) => e.preventDefault(), onMouseDown: (e: SyntheticEvent) => e.preventDefault() };

/** Bốn phím ký tự và phím chữ hoa (gõ một chữ xong tự tắt). */
function PhimDuc({ o }: { o: () => OGo | null }) {
    const [hoa, setHoa] = useState(false);
    return (
        <div role="group" aria-label={t('oGo.kyTu')} className="flex min-w-0 gap-1.5">
            {KY_TU.map((k) => {
                const chu = hoa ? HOA[k] : k;
                return (
                    <button
                        key={k}
                        type="button"
                        tabIndex={-1}
                        lang="de"
                        {...giuO}
                        onClick={() => {
                            chenVaoO(o(), chu);
                            setHoa(false);
                        }}
                        aria-label={t('luyen.goChu', { chu })}
                        className={PHIM}
                    >
                        {chu}
                    </button>
                );
            })}
            <button
                type="button"
                tabIndex={-1}
                {...giuO}
                onClick={() => setHoa((h) => !h)}
                aria-pressed={hoa}
                aria-label={t('oGo.chuHoa')}
                className={`${PHIM} ${hoa ? 'border-tim bg-tim text-on-tim hover:bg-tim' : ''}`}
            >
                <ArrowBigUp size={20} aria-hidden="true" />
            </button>
        </div>
    );
}

/**
 * Dưới mỗi ô gõ tiếng Đức: hàng phím ký tự (máy có chuột; máy chạm đã có thanh nhập) và câu nhắc khi câu trả lời có dấu
 * tiếng Việt. Không tự sửa chữ, không chặn chấm.
 */
export function DuoiO({ oRef, oId, giaTri, khoa = false }: { oRef?: RefObject<OGo | null>; /** Màn có nhiều ô: tìm ô theo id. */ oId?: string; giaTri: string; khoa?: boolean }) {
    if (khoa) return null;
    return (
        <>
            <div data-hang-phim className="mt-2 pointer-coarse:hidden">
                <PhimDuc o={() => (oRef ? oRef.current : oId ? (document.getElementById(oId) as OGo | null) : null)} />
            </div>
            {coDauTiengViet(giaTri) && (
                <p role="status" data-nhac-ban-phim className="mt-2 rounded-sm bg-tim-tint px-3 py-2 text-label">
                    {t('oGo.nhacBanPhim')}
                </p>
            )}
        </>
    );
}

const CHO_AN_MS = 200;
const laOGo = (x: EventTarget | null): x is OGo => (x instanceof HTMLInputElement || x instanceof HTMLTextAreaElement) && x.dataset.goDuc !== undefined;

/** Ô gõ kế tiếp trên màn (phiếu bài, câu hỏi bài đọc, biểu mẫu). */
function oKe(o: OGo): OGo | null {
    const ds = [...document.querySelectorAll<OGo>('[data-go-duc]')].filter((x) => !x.readOnly && !x.disabled);
    return ds[ds.indexOf(o) + 1] ?? null;
}

export function ThanhNhap() {
    const cao = useBanPhim();
    const nut = useSyncExternalStore(khoNut.theo, khoNut.xem);
    const [o, setO] = useState<{ o: OGo; ke: OGo | null } | null>(null);
    const hien = o !== null && (cao > 0 || mayCham());

    useEffect(() => {
        let hen: ReturnType<typeof setTimeout> | undefined;
        const vao = (e: FocusEvent) => {
            clearTimeout(hen);
            if (laOGo(e.target)) setO({ o: e.target, ke: oKe(e.target) });
            else hen = setTimeout(() => setO(null), CHO_AN_MS);
        };
        // Chờ một nhịp rồi mới ẩn: bấm nút khác trên màn làm ô mất tiêu điểm trước khi nút nhận cú bấm, ẩn ngay thì màn xê dịch
        // và cú bấm rơi ra ngoài nút
        const ra = (e: FocusEvent) => {
            if (!laOGo(e.target) || laOGo(e.relatedTarget)) return;
            clearTimeout(hen);
            hen = setTimeout(() => setO(null), CHO_AN_MS);
        };
        document.addEventListener('focusin', vao);
        document.addEventListener('focusout', ra);
        return () => {
            clearTimeout(hen);
            document.removeEventListener('focusin', vao);
            document.removeEventListener('focusout', ra);
        };
    }, []);

    // Ẩn thanh điều hướng và nút đáy của màn (data-an-khi-go) trong lúc gõ; đưa ô vào giữa phần còn thấy khi bàn phím đã mở
    useEffect(() => {
        if (!hien || !o) return;
        const goc = document.documentElement;
        goc.dataset.dangGo = '';
        const hen = setTimeout(() => o.o.scrollIntoView?.({ block: 'center' }), 250);
        // Ô bị gỡ khỏi trang (sang câu khác) hay bị khoá sau khi chấm mà màn không khai nút: trình duyệt không bắn focusout
        const canh = new MutationObserver(() => {
            if (!o.o.isConnected || ((o.o.readOnly || o.o.disabled) && !khoNut.xem())) setO(null);
        });
        canh.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['readonly', 'disabled'] });
        return () => {
            canh.disconnect();
            delete goc.dataset.dangGo;
            clearTimeout(hen);
        };
    }, [hien, o]);

    if (!hien || !o) return null;
    const macDinh: NutNhap = o.ke
        ? { nhan: t('oGo.oTiep'), onClick: () => o.ke?.focus() }
        : { nhan: t('oGo.xong'), onClick: () => o.o.blur() };
    const n = nut ?? macDinh;
    return (
        <div
            data-thanh-nhap
            className="fixed inset-x-0 bottom-[var(--day-ban-phim,0px)] z-30 border-t border-line bg-sheet pb-[env(safe-area-inset-bottom)] text-ink"
        >
            <div className="mx-auto flex max-w-[640px] items-center justify-between gap-2 px-2.5 py-2">
                <PhimDuc o={() => o.o} />
                <button
                    type="button"
                    tabIndex={-1}
                    {...giuO}
                    onClick={n.onClick}
                    disabled={n.disabled}
                    className="min-h-11 shrink-0 rounded-md bg-nhan px-3 font-bold whitespace-nowrap min-[360px]:px-4 text-on-nhan transition-colors duration-200 hover:bg-nhan-strong disabled:bg-sunken disabled:text-ink-2"
                >
                    {n.nhan}
                </button>
            </div>
        </div>
    );
}
