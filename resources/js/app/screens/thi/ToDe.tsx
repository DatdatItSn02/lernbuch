// Chế độ thi (đề thi thử đợt 26): tờ đề của phần Đọc và phần Viết. Chữ in trên tờ đề là tiếng Đức, như đề thật. Không tra từ,
// không bảng từ, không chấm từng câu; câu hỏi của một Teil hiện đủ, trả lời theo thứ tự nào cũng được.
import { ChevronUp } from 'lucide-react';
import { useId, useState, type ReactNode, type RefObject } from 'react';
import { DuoiO } from '../../components/ThanhNhap';
import { O_GO_DUC } from '../../lib/banPhim';
import { TEN_BIEU_MAU, tenCacCau } from '../../lib/thi/cauLenh';
import type { KhoiDoc, PhanBieuMau, PhanDoc, PhanThi, PhanVietTuDo } from '../../lib/thi/deThi';
import { BAI_TOI_DA, demTu } from '../../lib/viet';
import { so, t } from '../../i18n';
import { CauThi } from './CauThi';

/** Tên Teil đầu tờ đề; tiêu điểm về đây mỗi khi sang Teil khác. */
export function DauTeil({ p, tieuDe }: { p: PhanThi; tieuDe: RefObject<HTMLHeadingElement | null> }) {
    return (
        <header className="flex flex-wrap items-baseline gap-x-2.5">
            <h2 ref={tieuDe} tabIndex={-1} lang="de" className="font-display text-[1.3rem] leading-tight font-extrabold tracking-[-0.02em] outline-none">
                {p.teil ?? p.ten}
            </h2>
            {p.teil && p.ten && (
                <p lang="de" className="font-semibold text-ink-2">
                    {p.ten}
                </p>
            )}
        </header>
    );
}

export function CauLenh({ children }: { children: ReactNode }) {
    return (
        <p lang="de" className="mt-3 rounded-[10px] bg-sunken px-3.5 py-2.5 text-[0.9375rem]">
            {children}
        </p>
    );
}

/** Tờ đề: giấy trắng trong khung mực. coNgan: phần Đọc trên điện thoại chừa chỗ cho ngăn câu hỏi (mở thì chừa nhiều hơn). */
export function ToGiay({ children, chua = 'thuong' }: { children: ReactNode; chua?: 'thuong' | 'ngan-thu' | 'ngan-mo' }) {
    const duoi = chua === 'ngan-mo' ? 'pb-[calc(46dvh+6rem+env(safe-area-inset-bottom))]' : chua === 'ngan-thu' ? 'pb-[calc(10rem+env(safe-area-inset-bottom))]' : 'pb-[calc(6.5rem+env(safe-area-inset-bottom))]';
    return (
        <main data-to-de className={`lb-thi-troi flex-1 rounded-t-[16px] bg-sheet px-5 pt-[22px] text-ink ${duoi} min-[60rem]:rounded-[16px] min-[60rem]:px-8 min-[60rem]:pt-7 min-[60rem]:pb-8`}>
            {children}
        </main>
    );
}

/** Một khối văn bản của phần Đọc: tờ nhỏ có tên. Khối gồm các dòng "Nhãn: nội dung" (bảng tầng, loạt quảng cáo) thì kẻ dòng, nhãn đậm. */
function Khoi({ k }: { k: KhoiDoc }) {
    return (
        <section data-khoi className="mt-[18px] overflow-hidden rounded-md border-[1.5px] border-line">
            {k.dau && (
                <h3 lang="de" className="bg-sunken px-3.5 py-[7px] text-label font-bold text-ink-2">
                    {k.dau}
                </h3>
            )}
            {k.muc ? (
                <div lang="de" className="text-[1.0625rem] leading-[1.55]">
                    {k.chu.map((c, i) => {
                        const m = /^(.{1,40}?:) (.*)$/su.exec(c);
                        return (
                            <p key={i} className={`px-3.5 py-3 ${i > 0 ? 'border-t border-dashed border-line-strong' : ''}`}>
                                {m ? (
                                    <>
                                        <b className="font-bold">{m[1]}</b> {m[2]}
                                    </>
                                ) : (
                                    c
                                )}
                            </p>
                        );
                    })}
                </div>
            ) : (
                <div lang="de" className="grid gap-2 px-3.5 pt-3 pb-3.5 text-[1.0625rem] leading-[1.55] whitespace-pre-line">
                    {k.chu.map((c, i) => (
                        <p key={i}>{c}</p>
                    ))}
                </div>
            )}
        </section>
    );
}

/**
 * Phần Đọc. Điện thoại: bài đọc trên tờ đề, câu hỏi nằm trong ngăn dính đáy (mở sẵn, bấm đầu ngăn để thu lại) để vừa đọc vừa thấy
 * câu hỏi. Từ 960px: hai cột, bài trái, câu hỏi phải (dính).
 */
export function TeilDoc({ p, tl, onChon, tieuDe }: { p: PhanDoc; tl: Record<string, string>; onChon: (cau: number, o: string) => void; tieuDe: RefObject<HTMLHeadingElement | null> }) {
    const [mo, setMo] = useState(true);
    const id = useId();
    const dau = p.cau[0]?.so ?? 1;
    const cuoi = p.cau[p.cau.length - 1]?.so ?? dau;
    return (
        <div className="flex flex-1 flex-col min-[60rem]:mx-auto min-[60rem]:grid min-[60rem]:w-full min-[60rem]:max-w-[70rem] min-[60rem]:flex-none min-[60rem]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] min-[60rem]:items-start min-[60rem]:gap-4 min-[60rem]:px-4 min-[60rem]:pb-[5.5rem]">
            <ToGiay chua={mo ? 'ngan-mo' : 'ngan-thu'}>
                <DauTeil p={p} tieuDe={tieuDe} />
                <CauLenh>{p.lenh}</CauLenh>
                {p.khoi.map((k, i) => (
                    <Khoi key={i} k={k} />
                ))}
            </ToGiay>
            <aside
                data-ngan-cau
                data-mo={mo ? '' : undefined}
                className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-[18] flex max-h-[46dvh] flex-col rounded-t-[16px] border-t border-line bg-sheet text-ink shadow-[0_-10px_30px_-14px_oklch(10%_0.02_268/0.45)] min-[60rem]:sticky min-[60rem]:top-[4.75rem] min-[60rem]:bottom-auto min-[60rem]:z-auto min-[60rem]:max-h-[calc(100dvh-10.5rem)] min-[60rem]:rounded-[16px] min-[60rem]:border-0 min-[60rem]:shadow-none"
            >
                <button
                    type="button"
                    aria-expanded={mo}
                    aria-controls={id}
                    onClick={() => setMo((m) => !m)}
                    className="grid min-h-14 flex-none grid-cols-[minmax(0,1fr)_auto_24px] items-center gap-2.5 pr-3.5 pl-5 text-left font-display font-bold min-[60rem]:pointer-events-none min-[60rem]:grid-cols-[minmax(0,1fr)_auto]"
                >
                    <span lang="de">{tenCacCau(dau, cuoi)}</span>
                    <span aria-hidden="true" className="flex gap-1">
                        {p.cau.map((c) => (
                            <i key={c.id} className={`block size-3 rounded-[3px] border-[1.5px] ${tl[c.id] ? 'border-tim bg-tim' : 'border-line-strong'}`} />
                        ))}
                    </span>
                    <ChevronUp size={20} aria-hidden="true" className={`text-ink-2 transition-transform duration-300 min-[60rem]:hidden ${mo ? 'rotate-180' : ''}`} />
                    <span className="sr-only">{t('thi.daTraLoi', { x: so(p.cau.filter((c) => tl[c.id]).length), n: so(p.cau.length) })}</span>
                </button>
                <div id={id} className={`grid min-h-0 transition-[grid-template-rows] duration-400 ease-out motion-reduce:transition-none min-[60rem]:grid-rows-[1fr] ${mo ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                    <div className={`min-h-0 overflow-y-auto overscroll-contain ${mo ? '' : 'invisible min-[60rem]:visible'}`}>
                        <ol className="grid gap-[18px] px-5 pt-1 pb-5">
                            {p.cau.map((c) => (
                                <CauThi key={c.id} c={c} chon={tl[c.id]} onChon={(o) => onChon(c.id, o)} />
                            ))}
                        </ol>
                    </div>
                </div>
            </aside>
        </div>
    );
}

export function DeBai({ doan }: { doan: string[] }) {
    return (
        <div lang="de" className="mt-3.5 grid gap-2.5 text-[1.0625rem] leading-[1.55] whitespace-pre-line">
            {doan.map((d, i) => (
                <p key={i}>{d}</p>
            ))}
        </div>
    );
}

/** Viết, điền biểu mẫu: một tờ Formular, mỗi ô một dòng kẻ. */
export function TeilBieuMau({ p, tl, onGo, tieuDe }: { p: PhanBieuMau; tl: Record<string, string>; onGo: (o: string, chu: string) => void; tieuDe: RefObject<HTMLHeadingElement | null> }) {
    const id = useId();
    // Hàng phím ä ö ü ß (máy có chuột) gõ vào ô vừa có con trỏ
    const [oNay, setONay] = useState(p.o[0]?.id ?? '');
    return (
        <ToGiay>
            <DauTeil p={p} tieuDe={tieuDe} />
            <DeBai doan={p.de} />
            <section className="mt-[18px] overflow-hidden rounded-md border-[1.5px] border-ink">
                <h3 lang="de" className="bg-ink px-3.5 py-[9px] font-display text-[0.9375rem] font-bold tracking-[0.02em] text-sheet">
                    {TEN_BIEU_MAU}
                </h3>
                {p.o.map((o, k) => (
                    <label key={o.id} htmlFor={`${id}-${o.id}`} className={`grid gap-1 px-3.5 pt-2.5 pb-3 text-label font-semibold text-ink-2 ${k > 0 ? 'border-t border-line' : ''}`}>
                        <span lang="de">{o.label}</span>
                        <input
                            id={`${id}-${o.id}`}
                            {...O_GO_DUC}
                            value={tl[o.id] ?? ''}
                            maxLength={200}
                            onFocus={() => setONay(o.id)}
                            onChange={(e) => onGo(o.id, e.target.value)}
                            className="min-h-11 w-full rounded-none border-0 border-b-[1.5px] border-line-strong bg-transparent px-0.5 text-[1.0625rem] font-semibold text-ink outline-none focus:border-focus focus:shadow-[0_1.5px_0_var(--color-focus)]"
                        />
                    </label>
                ))}
            </section>
            <DuoiO oId={`${id}-${oNay}`} giaTri={Object.values(tl).join(' ')} />
        </ToGiay>
    );
}

/** Viết tự do: giấy kẻ dòng, đếm từ, bốn phím ä ö ü ß (máy chạm thì ở thanh nhập trên bàn phím). */
export function TeilVietTuDo({ p, chu, onGo, tieuDe }: { p: PhanVietTuDo; chu: string; onGo: (chu: string) => void; tieuDe: RefObject<HTMLHeadingElement | null> }) {
    const id = useId();
    return (
        <ToGiay>
            <DauTeil p={p} tieuDe={tieuDe} />
            <DeBai doan={p.de} />
            {p.y.length > 0 && (
                <ul lang="de" className="mt-3 grid gap-1.5">
                    {p.y.map((y, i) => (
                        <li key={i} className="grid grid-cols-[18px_minmax(0,1fr)] gap-1.5 font-semibold">
                            <i aria-hidden="true" className="mt-[0.55em] block size-[7px] rounded-[2px] bg-nhan-strong" />
                            <span>{y}</span>
                        </li>
                    ))}
                </ul>
            )}
            <div className="mt-4 overflow-hidden rounded-md border-[1.5px] border-line-strong bg-sheet focus-within:border-focus">
                <textarea
                    id={id}
                    {...O_GO_DUC}
                    autoCapitalize="sentences"
                    aria-label={t('thi.viet.baiCuaBan')}
                    value={chu}
                    maxLength={BAI_TOI_DA}
                    onChange={(e) => onGo(e.target.value)}
                    className="lb-thi-ke block min-h-[13.44rem] w-full resize-none border-0 bg-transparent px-3.5 text-[1.0625rem] leading-[1.92rem] outline-none"
                />
                <p className="border-t border-line bg-sunken px-3.5 py-2 text-label font-semibold text-ink-2 tabular-nums">{t('thi.viet.soTu', { x: so(demTu(chu)), n: so(p.soTu) })}</p>
            </div>
            <DuoiO oId={id} giaTri={chu} />
        </ToGiay>
    );
}
