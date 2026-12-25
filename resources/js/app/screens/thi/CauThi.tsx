// Chế độ thi (đề thi thử đợt 26): một câu chọn đáp án trên tờ đề (Nghe, Đọc) và cùng câu đó ở màn xem lại. Ô chọn là ô vuông có
// chữ a, b, c hoặc R, F; chọn thì ô đảo màu, dòng có nền và chữ đậm (không dùng dấu ✗ để khỏi lẫn với "sai").
import { Check, X } from 'lucide-react';
import { useRef, type KeyboardEvent } from 'react';
import type { KetQuaCauThi } from '../../lib/deLuyen';
import { tenCau } from '../../lib/thi/cauLenh';
import type { CauThi as Cau } from '../../lib/thi/deThi';
import { rung } from '../../lib/rung';
import { t } from '../../i18n';

/** Cách xếp các lựa chọn: đúng sai và danh sách cụm từ dài thì hai cột; lựa chọn có mã thì lưới năm cột chỉ in chữ cái. */
const lopLuoi = (c: Cau) => (c.coMa ? 'grid-cols-5' : c.kieu === 'rf' || c.o.length > 4 ? 'grid-cols-2' : 'grid-cols-1');

const O_KY_HIEU = 'grid size-[30px] shrink-0 place-items-center rounded-[7px] border-[1.5px] font-display text-[0.9375rem] font-bold not-italic transition-colors duration-150';

export function SoCau({ so, dangNghe = false }: { so: number; dangNghe?: boolean }) {
    return (
        <b data-dang-nghe={dangNghe ? '' : undefined} className={`-mt-px block size-[26px] rounded-sm text-center font-display text-[1.05rem] leading-[26px] font-extrabold tabular-nums transition-colors duration-300 ${dangNghe ? 'bg-nhan text-on-nhan' : ''}`}>
            {so}
        </b>
    );
}

/** Một câu đang làm: nhóm radio đúng chuẩn (Tab vào lựa chọn đang chọn, mũi tên đổi lựa chọn). */
export function CauThi({ c, chon, onChon, dangNghe = false }: { c: Cau; chon: string | undefined; onChon: (o: string) => void; dangNghe?: boolean }) {
    const nhom = useRef<HTMLDivElement>(null);
    const phim = (e: KeyboardEvent<HTMLDivElement>) => {
        const buoc = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
        if (buoc === 0) return;
        e.preventDefault();
        const nay = Math.max(0, c.o.indexOf(chon ?? ''));
        const ke = (nay + (chon === undefined ? (buoc > 0 ? 0 : c.o.length - 1) : buoc) + c.o.length) % c.o.length;
        onChon(c.o[ke]);
        nhom.current?.querySelectorAll<HTMLElement>('[role="radio"]')[ke]?.focus();
    };
    return (
        <li id={`thi-c-${c.id}`} data-cau={c.so} className="scroll-mt-36">
            <p className="grid grid-cols-[30px_minmax(0,1fr)] gap-1 font-semibold">
                <SoCau so={c.so} dangNghe={dangNghe} />
                <span lang="de">{c.q}</span>
            </p>
            <div ref={nhom} role="radiogroup" aria-label={tenCau(c.so)} lang="de" onKeyDown={phim} className={`mt-2 ml-[30px] grid gap-1.5 ${lopLuoi(c)}`}>
                {c.o.map((o, k) => {
                    const duoc = chon === o;
                    const gon = c.coMa && c.kyHieu[k] !== '0';
                    return (
                        <button
                            key={o}
                            type="button"
                            role="radio"
                            aria-checked={duoc}
                            aria-label={c.coMa ? o : undefined}
                            tabIndex={duoc || (chon === undefined && k === 0) ? 0 : -1}
                            onClick={() => {
                                rung('cham');
                                onChon(o);
                            }}
                            className={`group grid min-h-12 items-center rounded-[10px] border-[1.5px] text-left transition-colors duration-150 ${
                                gon ? 'justify-items-center px-1 py-2' : `grid-cols-[30px_minmax(0,1fr)] gap-2.5 py-2 pr-3 pl-2 ${c.coMa ? 'col-span-full' : ''}`
                            } ${duoc ? 'border-tim bg-tim-tint font-bold' : 'border-line bg-sheet'}`}
                        >
                            <i className={`${O_KY_HIEU} ${duoc ? 'border-tim bg-tim text-on-tim' : 'border-line-strong'}`}>{c.kyHieu[k]}</i>
                            {!gon && <span className="min-w-0">{o}</span>}
                        </button>
                    );
                })}
            </div>
        </li>
    );
}

/** Cùng câu đó ở màn xem lại: lựa chọn đúng (xanh, dấu tích), lựa chọn mình chọn sai (đỏ, dấu nhân), câu bỏ trống, câu dẫn chứng. */
export function CauXemLai({ c, chon, kq }: { c: Cau; chon: string | undefined; kq: KetQuaCauThi | undefined }) {
    const dapAn = kq?.answer;
    return (
        <li data-cau={c.so}>
            <p className="grid grid-cols-[30px_minmax(0,1fr)] gap-1 font-semibold">
                <SoCau so={c.so} />
                <span lang="de">{c.q}</span>
            </p>
            {/* Một cột cả với câu đúng sai: mỗi dòng còn mang nhãn "Đáp án", "Bạn chọn", hai cột thì chữ bị bóp */}
            <div className="mt-2 ml-[30px] grid gap-1.5">
                {c.o
                    // Danh sách dài (quảng cáo A đến J): chỉ hiện đáp án và lựa chọn của mình
                    .filter((o) => c.o.length <= 4 || o === dapAn || o === chon)
                    .map((o) => {
                        const k = c.o.indexOf(o);
                        const dung = o === dapAn;
                        const sai = !dung && o === chon;
                        return (
                            <p
                                key={o}
                                data-o={dung ? 'dung' : sai ? 'sai' : undefined}
                                className={`grid min-h-11 grid-cols-[30px_minmax(0,1fr)_auto] items-center gap-2.5 rounded-[10px] border-[1.5px] py-2 pr-3 pl-2 ${
                                    dung ? 'border-success-ink bg-gp-meo-nen' : sai ? 'border-danger-ink bg-danger-tint' : 'border-line bg-sheet'
                                }`}
                            >
                                <i className={`${O_KY_HIEU} ${dung ? 'border-success-ink bg-success-ink text-sheet' : sai ? 'border-danger-ink bg-danger-ink text-sheet' : 'border-line-strong'}`}>{c.kyHieu[k]}</i>
                                <span lang="de" className="min-w-0">
                                    {o}
                                </span>
                                {(dung || sai) && (
                                    <small className={`inline-flex items-center gap-1 text-[0.8125rem] font-bold whitespace-nowrap ${dung ? 'text-success-ink' : 'text-danger-ink'}`}>
                                        {dung ? <Check size={16} strokeWidth={3} aria-hidden="true" /> : <X size={16} strokeWidth={3} aria-hidden="true" />}
                                        {dung ? (chon === o ? t('thi.banDung') : t('thi.dapAn')) : t('thi.banChon')}
                                    </small>
                                )}
                            </p>
                        );
                    })}
            </div>
            {chon === undefined && <p className="mt-1.5 ml-[30px] text-label font-semibold text-gp-chu-y">{t('thi.chuaTraLoi')}</p>}
            {kq?.evidence && (
                <p lang="de" className="mt-2 ml-[30px] rounded-[8px] bg-gp-nho-nen px-3 py-2 text-[0.9375rem] text-gp-nho">
                    {kq.evidence}
                </p>
            )}
        </li>
    );
}
