// Chế độ thi (đề thi thử đợt 26): các màn một tấm giấy giữa khung mực: đầu mỗi phần thi (quãng nghỉ, đồng hồ chưa chạy), chờ AI chấm
// Viết và Nói, tự chấm theo bài mẫu (phần AI không chấm được), và bảng trả lời trong phiếu.
import { ArrowRight, Check, Pause, Play } from 'lucide-react';
import { useRef, useState, type RefObject } from 'react';
import { AnhPhu } from '../../components/OAnh';
import { bia } from '../../lib/bia';
import type { KyNang, MucDuc } from '../../lib/deLuyen';
import { TEN_PHAN_THI } from '../../lib/thi/cauLenh';
import { loaiTuDo, type DeThi, type MoDun, type PhanThi, type PhanTuDo } from '../../lib/thi/deThi';
import { daLamPhan, diemXemTruoc, soOTuCham, type AiTT, type BaiThi, type TuChamTT } from '../../lib/thi/trangThai';
import { demTu } from '../../lib/viet';
import { so, t } from '../../i18n';
import { NUT_GIAY_CHINH, NUT_GIAY_MUC, NUT_THI_CHINH, phutGiay, TamGiay } from './KhungThi';

/** Ảnh của từng kỹ năng (ảnh bìa có sẵn của trang Kỹ năng). */
export const ANH_KY_NANG: Record<KyNang, string> = { listen: 'lt-nghe', read: 'lt-doc', write: 'lt-viet', speak: 'lt-noi' };

/** Một dòng tên Teil theo lối tờ đề: "Teil 1 · Kurze Gespräche". */
export const tenTeil = (p: PhanThi) => (p.teil && p.ten ? `${p.teil} · ${p.ten}` : (p.teil ?? p.ten));

/** Ảnh nhỏ hay dải ảnh của một kỹ năng; ảnh lỗi thì chỉ còn nền. */
export function AnhKyNang({ kyNang, sizes, className }: { kyNang: KyNang | 'de'; sizes: string; className: string }) {
    const b = bia(kyNang === 'de' ? 'lt-thi' : ANH_KY_NANG[kyNang]);
    const [loi, setLoi] = useState(false);
    return (
        <span aria-hidden="true" className={`relative block overflow-hidden bg-sunken ${className}`} style={b ? { backgroundColor: b.mau } : undefined}>
            {b && !loi && <AnhPhu b={b} sizes={sizes} uuTien onLoi={() => setLoi(true)} />}
        </span>
    );
}

/** Lời nhắc ngắn cạnh tên Teil ở tấm đầu phần thi: nghe mấy lần, nói bao lâu, viết khoảng bao nhiêu từ. */
function nhacTeil(p: PhanThi): string | null {
    if (p.skill === 'listen') return t('thi.vao.nghe', { n: p.lan });
    if (p.skill === 'speak') return p.giay >= 90 ? t('thi.vao.noiPhut', { n: so(Math.round(p.giay / 60)) }) : t('thi.vao.noiGiay', { n: so(p.giay) });
    if (p.skill === 'write' && p.kieu === 'free') return t('thi.vao.vietTu', { n: so(p.soTu) });
    if (p.skill === 'write' && p.kieu === 'rewrite') return t('thi.vao.vietCau', { n: so(p.cau.length) });
    return null;
}

/** Tấm đầu mỗi phần thi: ảnh của kỹ năng, tên phần thi, số phút, từng Teil. Đồng hồ bắt đầu khi bấm nút. */
export function DauPhanThi({ de, m, truoc, onBatDau, tieuDe }: { de: DeThi; m: MoDun; truoc: KyNang | null; onBatDau: () => void; tieuDe: RefObject<HTMLHeadingElement | null> }) {
    const ten = t(`deLuyen.kyNang.${m.skill}`);
    return (
        <TamGiay className="overflow-hidden pt-0">
            <AnhKyNang kyNang={m.skill} sizes="(min-width: 480px) 460px, 100vw" className="-mx-5 mb-[18px] h-[124px]" />
            {truoc && (
                <p className="mb-3 inline-flex items-center gap-2 rounded-[8px] bg-gp-meo-nen py-1.5 pr-3 pl-2.5 text-[0.9375rem] font-bold text-success-ink">
                    <Check size={20} aria-hidden="true" />
                    {t('thi.vao.daNop', { ten: t(`deLuyen.kyNang.${truoc}`) })}
                </p>
            )}
            <h1 ref={tieuDe} tabIndex={-1} lang="de" className="font-display text-[2.3rem] leading-[1.12] font-extrabold tracking-[-0.02em] outline-none">
                {TEN_PHAN_THI[m.skill]}
            </h1>
            <p className="mt-0.5 font-semibold text-ink-2 tabular-nums">{m.phut !== null ? t('thi.vao.tenPhut', { ten, n: so(m.phut) }) : de.moDun.length > 1 ? t('thi.vao.tenCaDe', { ten, n: so(de.phut) }) : t('thi.vao.tenPhut', { ten, n: so(de.phut) })}</p>
            <ol className="mt-[18px] mb-[22px] border-t border-line">
                {m.phan.map((pi) => {
                    const p = de.phan[pi];
                    const nhac = nhacTeil(p);
                    return (
                        <li key={p.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-baseline gap-2.5 border-b border-line py-2.5">
                            {p.teil && (
                                <b lang="de" className="font-display text-[0.9375rem] font-extrabold">
                                    {p.teil}
                                </b>
                            )}
                            <span lang="de" className={p.teil ? '' : 'col-span-2'}>
                                {p.ten}
                            </span>
                            {nhac && <em className="text-label font-semibold whitespace-nowrap text-ink-2 not-italic">{nhac}</em>}
                        </li>
                    );
                })}
            </ol>
            <button type="button" onClick={onBatDau} className={`${NUT_GIAY_CHINH} w-full`}>
                {t('thi.vao.batDau', { ten })}
                <ArrowRight size={20} aria-hidden="true" />
            </button>
        </TamGiay>
    );
}

/** Chờ AI chấm Viết và Nói: mỗi phần một dòng, xong thì dấu tích; phần AI không chấm được sẽ sang tự chấm. */
export function DangCham({ ds, ai, coMay, tieuDe }: { ds: PhanThi[]; ai: Record<string, AiTT>; coMay: boolean; tieuDe: RefObject<HTMLHeadingElement | null> }) {
    return (
        <TamGiay>
            <h1 ref={tieuDe} tabIndex={-1} className="font-display text-[1.75rem] leading-[1.12] font-extrabold tracking-[-0.02em] outline-none">
                {t(`thi.cham.aiDang.${loaiTuDo(ds.map((p) => p.skill)) ?? 'ca'}`)}
            </h1>
            {coMay && <p className="mt-1 text-ink-2">{t('thi.cham.mayXong')}</p>}
            <ol className="mt-[18px] mb-3.5 border-t border-line">
                {ds.map((p) => {
                    const o = ai[p.id];
                    return (
                        <li key={p.id} data-o={o} className={`grid min-h-12 grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5 border-b border-line ${o === 'xong' || o === 'cho' ? '' : 'text-ink-2'}`}>
                            <b lang="de" className="font-display font-bold">
                                {`${TEN_PHAN_THI[p.skill]} · ${p.teil ?? p.ten}`}
                            </b>
                            {o === 'xong' ? (
                                <span className="text-success-ink">
                                    <Check size={20} strokeWidth={3} aria-hidden="true" />
                                    <span className="sr-only">{t('thi.cham.daCham')}</span>
                                </span>
                            ) : o === 'cho' ? (
                                <span aria-hidden="true" className="lb-thi-song lb-thi-song-nho flex h-[18px] items-end gap-[3px]">
                                    <i />
                                    <i />
                                    <i />
                                </span>
                            ) : (
                                <span className="text-label font-semibold">{t('deLuyen.tuCham')}</span>
                            )}
                        </li>
                    );
                })}
            </ol>
            <p role="status" className="text-label text-ink-2">
                {t('thi.cham.choNuaPhut')}
            </p>
        </TamGiay>
    );
}

const MUC: readonly MucDuc[] = [0, 1, 2];
const CHU_MUC: Record<MucDuc, 'thi.cham.muc0' | 'thi.cham.muc1' | 'thi.cham.muc2'> = { 0: 'thi.cham.muc0', 1: 'thi.cham.muc1', 2: 'thi.cham.muc2' };
const NHAN_O = 'text-label font-bold text-ink-2';
const KHUNG_BAI = 'rounded-[10px] border-[1.5px] px-3.5 py-3 leading-[1.55] whitespace-pre-line';

/** Nghe lại bản ghi của mình ở bước tự chấm (bản ghi chỉ còn khi chưa tải lại trang). */
function NgheBanGhi({ url, giay }: { url: string | null; giay: number }) {
    const audio = useRef<HTMLAudioElement>(null);
    const [dang, setDang] = useState(false);
    if (!url) return <p className={`${KHUNG_BAI} border-line text-ink-2`}>{giay > 0 ? t('thi.cham.banGhiMat') : t('thi.cham.khongGhi')}</p>;
    return (
        <>
            <audio ref={audio} src={url} preload="auto" onPlay={() => setDang(true)} onPause={() => setDang(false)} onEnded={() => setDang(false)} className="hidden" />
            <button
                type="button"
                onClick={() => (dang ? audio.current?.pause() : void audio.current?.play().catch(() => setDang(false)))}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md border-[1.5px] border-line-strong bg-sheet px-4 font-bold tabular-nums transition-colors duration-200 hover:bg-sunken"
            >
                {dang ? <Pause size={20} aria-hidden="true" /> : <Play size={20} aria-hidden="true" />}
                {dang ? t('ghiNghe.thoi') : t('thi.cham.ngheLai', { x: phutGiay(giay) })}
            </button>
        </>
    );
}

/** Tự chấm một phần Viết tự do hay Nói: bài của mình cạnh bài mẫu, đánh dấu các ý đã có, chọn mức tiếng Đức. */
export function TuCham({
    p,
    bai,
    tc,
    url,
    onDoi,
    tieuDe,
}: {
    p: PhanTuDo;
    bai: BaiThi;
    tc: TuChamTT;
    url: string | null;
    onDoi: (tc: TuChamTT) => void;
    tieuDe: RefObject<HTMLHeadingElement | null>;
}) {
    const { y, mau } = p;
    const viet = p.skill === 'write';
    const chu = bai.tl[p.id]?.text?.trim() ?? '';
    return (
        <TamGiay rong coChan giua={false}>
            <h2 ref={tieuDe} tabIndex={-1} lang="de" className="font-display text-[1.3rem] leading-tight font-extrabold tracking-[-0.02em] outline-none">
                {`${TEN_PHAN_THI[p.skill]} · ${p.teil ?? p.ten}`}
            </h2>
            <div className="mt-3.5 grid gap-3.5">
                <div className="grid gap-3.5 min-[60rem]:grid-cols-2 min-[60rem]:gap-5">
                    <div>
                        <h3 className={`${NHAN_O} mb-2`}>{t(viet ? 'thi.cham.baiCuaBan' : 'thi.cham.banGhiCuaBan')}</h3>
                        {viet ? (
                            <p lang="de" className={`${KHUNG_BAI} border-line`}>
                                {chu || t('thi.cham.chuaViet')}
                            </p>
                        ) : (
                            <NgheBanGhi url={url} giay={bai.ghi[p.id] ?? 0} />
                        )}
                    </div>
                    {mau && (
                        <div>
                            <h3 className={`${NHAN_O} mb-2`}>{t('tuChamDe.baiMau')}</h3>
                            <p lang="de" className={`${KHUNG_BAI} border-success-ink bg-gp-meo-nen`}>
                                {mau}
                            </p>
                        </div>
                    )}
                </div>
                <h3 className={NHAN_O}>{y.length > 0 ? t(viet ? 'thi.cham.yViet' : 'thi.cham.yNoi') : t('tuChamDe.daLamHoi')}</h3>
                <div className="grid gap-1.5 min-[60rem]:grid-cols-2">
                    {tc.y.map((co, k) => (
                        <button
                            key={k}
                            type="button"
                            aria-pressed={co}
                            onClick={() => onDoi({ ...tc, y: tc.y.map((v, i) => (i === k ? !v : v)) })}
                            className={`grid min-h-12 grid-cols-[28px_minmax(0,1fr)] items-center gap-2.5 rounded-[10px] border-[1.5px] py-2 pr-3 pl-2.5 text-left font-semibold transition-colors duration-150 ${co ? 'border-success-ink bg-gp-meo-nen' : 'border-line'}`}
                        >
                            <i className={`grid size-7 place-items-center rounded-[7px] border-[1.5px] ${co ? 'border-success-ink bg-success-ink text-sheet' : 'border-line-strong'}`}>
                                <Check size={18} strokeWidth={3} aria-hidden="true" className={co ? '' : 'opacity-0'} />
                            </i>
                            {y.length > 0 ? <span lang="de">{y[k]}</span> : <span>{t('tuChamDe.daLam')}</span>}
                        </button>
                    ))}
                </div>
                <h3 id={`thi-nn-${p.id}`} className={NHAN_O}>
                    {t('thi.cham.tiengDuc')}
                </h3>
                <div role="radiogroup" aria-labelledby={`thi-nn-${p.id}`} className="grid auto-cols-fr grid-flow-col gap-[3px] rounded-md bg-sunken p-[3px]">
                    {MUC.map((m) => (
                        <button
                            key={m}
                            type="button"
                            role="radio"
                            aria-checked={tc.nn === m}
                            onClick={() => onDoi({ ...tc, nn: m })}
                            className={`min-h-11 rounded-[9px] px-1.5 py-1 text-center text-label leading-tight font-bold transition-colors duration-150 ${tc.nn === m ? 'bg-sheet text-ink shadow-sheet' : 'text-ink-2'}`}
                        >
                            {t(CHU_MUC[m])}
                        </button>
                    ))}
                </div>
            </div>
        </TamGiay>
    );
}

/** Thanh dưới của bước tự chấm: điểm xem trước của phần này và nút sang bước sau. diem: điểm xem trước tính sẵn (đề viết lại câu). */
export function ChanTuCham({ p, tc, diem, cuoi, dangGui, onTiep }: { p: PhanThi; tc: TuChamTT; diem?: number; cuoi: boolean; dangGui: boolean; onTiep: () => void }) {
    return (
        <>
            <p className="grid text-[0.8125rem] leading-[1.15] font-semibold text-on-box-2">
                <span>{t('thi.cham.diemPhan')}</span>
                <b data-diem-xem className="font-display text-[1.35rem] font-extrabold text-on-box tabular-nums">{`${so(diem ?? diemXemTruoc(p, tc))}/${so(p.diem)}`}</b>
            </p>
            <button type="button" onClick={onTiep} disabled={dangGui} className={NUT_THI_CHINH}>
                {cuoi ? t('deLuyen.xemKetQua') : t('thi.tiep')}
                <ArrowRight size={20} aria-hidden="true" />
            </button>
        </>
    );
}

/** Ô tự chấm lúc đầu: chưa ý nào, mức giữa. */
export const tuChamMoi = (p: PhanThi): TuChamTT => ({ y: Array<boolean>(soOTuCham(p)).fill(false), nn: 1 });

/**
 * Bảng trả lời của một phần thi (trong phiếu): lưới số câu và chữ đã chọn theo từng Teil, ô trống viền đứt; Viết, Nói mỗi Teil một
 * dòng trạng thái. Bấm một ô thì tới câu đó.
 */
export function BangTraLoi({ de, bai, mo, onToi, onNop }: { de: DeThi; bai: BaiThi; mo: number; onToi: (pi: number, cau?: number) => void; onNop: () => void }) {
    const ten = t(`deLuyen.kyNang.${de.moDun[mo].skill}`);
    return (
        <div>
            {de.moDun[mo].phan.map((pi) => {
                const p = de.phan[pi];
                const tl = bai.tl[p.id] ?? {};
                if (p.skill === 'read' || p.skill === 'listen') {
                    return (
                        <section key={p.id}>
                            <h3 lang="de" className="mt-3.5 mb-2 text-label font-bold text-ink-2">
                                {tenTeil(p)}
                            </h3>
                            <ol className="grid grid-cols-[repeat(auto-fill,minmax(48px,1fr))] gap-1.5">
                                {p.cau.map((c) => {
                                    const chon = tl[c.id];
                                    const kyHieu = chon ? c.kyHieu[c.o.indexOf(chon)] : '';
                                    return (
                                        <li key={c.id}>
                                            {/* Nhãn chứa đúng chữ đang thấy (số câu rồi ký hiệu), nên giữa hai chữ có một dấu cách */}
                                            <button
                                                type="button"
                                                onClick={() => onToi(pi, c.id)}
                                                aria-label={chon ? t('thi.phieu.cauCo', { n: c.so, kyHieu, chon }) : t('thi.phieu.cauTrong', { n: c.so })}
                                                className={`grid w-full justify-items-center rounded-[9px] border-[1.5px] pt-1 pb-1.5 ${chon ? 'border-tim bg-tim-tint' : 'border-dashed border-line-strong'}`}
                                            >
                                                <small className="text-[0.75rem] font-semibold text-ink-2 tabular-nums">{c.so}</small>{' '}
                                                <b className={`font-display text-[1.1rem] leading-tight ${chon ? 'font-extrabold' : 'font-semibold text-ink-2'}`}>{chon ? kyHieu : '–'}</b>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ol>
                        </section>
                    );
                }
                const trangThai =
                    p.skill === 'write'
                        ? p.kieu === 'form'
                            ? t('thi.phieu.soO', { x: so(p.o.filter((o) => (tl[o.id] ?? '').trim() !== '').length), n: so(p.o.length) })
                            : p.kieu === 'rewrite'
                              ? t('thi.phieu.soCauViet', { x: so(p.cau.filter((c) => (tl[c.id] ?? '').trim() !== '').length), n: so(p.cau.length) })
                              : t('thi.phieu.soTu', { n: so(demTu(tl.text ?? '')) })
                        : (bai.ghi[p.id] ?? 0) > 0
                          ? t('thi.noi.daGhi', { x: phutGiay(bai.ghi[p.id]) })
                          : daLamPhan(bai, p)
                            ? t('thi.phieu.daNoi')
                            : t('thi.phieu.chuaGhi');
                return (
                    <button key={p.id} type="button" onClick={() => onToi(pi)} className="mt-1.5 flex min-h-12 w-full items-center justify-between gap-3 rounded-[10px] border-[1.5px] border-line px-3.5 text-left font-semibold first:mt-3.5">
                        <span lang="de" className="min-w-0">
                            {tenTeil(p)}
                        </span>
                        <em className="shrink-0 text-label text-ink-2 tabular-nums not-italic">{trangThai}</em>
                    </button>
                );
            })}
            <button type="button" onClick={onNop} className={`${NUT_GIAY_MUC} mt-[18px] w-full`}>
                {t('thi.nopPhan', { ten })}
            </button>
        </div>
    );
}
