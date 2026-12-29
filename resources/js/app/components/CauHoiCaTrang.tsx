// Câu hỏi bài đọc, nghe hiểu trên máy tính (29/12, người dùng: "câu hỏi có thể hiển thị nhiều câu trong một màn hình"): mọi câu nằm trong một
// khung cuộn riêng, chọn là chấm ngay (kiem-cau), làm hết thì tự gửi một lần để lưu điểm (tra-loi). Điện thoại vẫn từng câu (CauHoiTungCau).
import { ArrowDown, ArrowUp, Check, RotateCcw, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { LoiApi } from '../lib/api';
import { chuLuaChon } from '../lib/baiTap';
import { O_GO_DUC } from '../lib/banPhim';
import { NHAN_TFN, type CauHoiDoc, type KetQuaCauDoc, type TraLoiDoc } from '../lib/doc';
import { rung } from '../lib/rung';
import { so, t } from '../i18n';
import { GiaiThichCau, VachDoan, type KetQuaTracNghiem, type PropsCauHoi } from './CauHoiTungCau';

type Cham = { tl: TraLoiDoc; kq: KetQuaCauDoc };
const la404 = (x: unknown) => x instanceof LoiApi && x.trangThai === 404;
const NUT_KIEM = 'inline-flex min-h-11 items-center justify-center rounded-md bg-tim px-4 font-bold text-on-tim transition-colors duration-200 hover:bg-tim-strong disabled:bg-sunken disabled:text-ink-2';
const NUT_NHO = 'grid size-11 shrink-0 place-items-center rounded-sm border border-line-strong transition-colors duration-200 hover:bg-sunken disabled:opacity-40';

export function CauHoiCaTrang({ cauHoi, lanTruoc, kiem, nop, khiGo, khiNop, khiXemDanChung, khiLamLai, sauKetQua }: Omit<PropsCauHoi, 'moSan' | 'kin'>) {
    const [cham, setCham] = useState<Record<number, Cham>>({});
    const [ketQua, setKetQua] = useState<KetQuaTracNghiem | null>(null);
    const [loi, setLoi] = useState<string | null>(null);
    const [lan, setLan] = useState(0);
    const dangNop = useRef(false);
    const dau = useRef<HTMLHeadingElement>(null);
    const daLam = cauHoi.filter((q) => cham[q.id]).length;
    const dung = cauHoi.filter((q) => cham[q.id]?.kq.correct).length;
    const het = daLam === cauHoi.length;

    const kiemCau = async (tl: TraLoiDoc) => {
        setLoi(null);
        try {
            const kq = await kiem(tl);
            rung(kq.correct ? 'dung' : 'sai');
            setCham((cu) => ({ ...cu, [tl.question_id]: { tl, kq } }));
        } catch (x) {
            if (la404(x)) khiGo();
            else setLoi(t('doc.nopLoi'));
        }
    };

    const gui = async () => {
        if (dangNop.current) return;
        dangNop.current = true;
        setLoi(null);
        try {
            const r = await nop(cauHoi.map((q) => cham[q.id].tl));
            setKetQua(r);
            khiNop(r);
            dau.current?.focus();
        } catch (x) {
            if (la404(x)) khiGo();
            else setLoi(t('doc.nopLoi'));
        } finally {
            dangNop.current = false;
        }
    };
    // Trả lời câu cuối thì gửi để lưu điểm; gửi hỏng thì có nút gửi lại
    const guiMoi = useRef(gui);
    useEffect(() => {
        guiMoi.current = gui;
    });
    useEffect(() => {
        if (het && !ketQua) void guiMoi.current();
    }, [het, ketQua]);

    const lamLai = () => {
        setCham({});
        setKetQua(null);
        setLoi(null);
        setLan((n) => n + 1);
        khiLamLai?.();
    };

    return (
        <section aria-label={t('doc.cauHoi')} data-cau-hoi-ca-trang className="flex max-h-full min-h-0 flex-col self-start overflow-hidden rounded-lg border border-line bg-sheet shadow-sheet">
            <div className="flex shrink-0 items-center gap-3 border-b border-line px-5 py-4">
                <h2 ref={dau} tabIndex={-1} className="shrink-0 font-display text-title font-extrabold tabular-nums outline-none">
                    {ketQua ? (
                        <>
                            {so(ketQua.correct)}/{so(ketQua.total)} <span className="text-label">{t('doc.cauDung')}</span>
                        </>
                    ) : (
                        <>
                            {t('doc.cauHoi')} <span className="text-label font-bold text-ink-2">{t('doc.daLam', { x: so(daLam), n: so(cauHoi.length) })}</span>
                        </>
                    )}
                </h2>
                <VachDoan cau={cauHoi} daCham={cauHoi.map((q) => cham[q.id]?.kq)} vt={-1} />
                {ketQua && (
                    <button type="button" onClick={lamLai} className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-md border border-line-strong px-3.5 text-label font-bold transition-colors duration-200 hover:bg-sunken">
                        <RotateCcw size={17} aria-hidden="true" />
                        {t('doc.lamLai')}
                    </button>
                )}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                {!ketQua && daLam === 0 && lanTruoc && <p className="px-5 pt-3 text-label text-ink-2 tabular-nums">{t('doc.lanTruoc', { x: so(lanTruoc.correct), n: so(lanTruoc.total) })}</p>}
                {loi && (
                    <p role="alert" className="flex flex-wrap items-center gap-3 px-5 pt-3 text-danger-ink">
                        {loi}
                        {het && !ketQua && (
                            <button type="button" onClick={() => void gui()} className={NUT_KIEM}>
                                {t('doc.guiLai')}
                            </button>
                        )}
                    </p>
                )}
                <p role="status" className="sr-only">
                    {daLam > 0 && t('doc.dungTren', { x: so(dung), n: so(daLam) })}
                </p>
                <ol key={lan} className="divide-y divide-line px-5">
                    {cauHoi.map((q, i) => (
                        <MotCau key={q.id} q={q} thu={i + 1} cham={cham[q.id]} kiem={kiemCau} xem={khiXemDanChung} />
                    ))}
                </ol>
                {ketQua && sauKetQua && <div className="border-t border-line px-5 pb-6">{sauKetQua}</div>}
            </div>
        </section>
    );
}

function MotCau({ q, thu, cham, kiem, xem }: { q: CauHoiDoc; thu: number; cham?: Cham; kiem: (tl: TraLoiDoc) => Promise<void>; xem?: (cau: string) => void }) {
    const id = useId();
    const [dang, setDang] = useState(false);
    const [chon, setChon] = useState('');
    const [thuTu, setThuTu] = useState<string[]>(q.options);
    const [ghep, setGhep] = useState<Record<number, string>>({});
    const kq = cham?.kq;
    const cap = (q.left ?? []).map((_, i) => ghep[i] ?? '');
    const gui = async (tl: TraLoiDoc) => {
        if (dang || kq) return;
        setDang(true);
        await kiem(tl);
        setDang(false);
    };
    const nut = (chu: ReactNode, duoc: boolean, tl: () => TraLoiDoc) =>
        !kq && (
            <button type="button" disabled={!duoc || dang} onClick={() => void gui(tl())} className={`${NUT_KIEM} mt-2`}>
                {chu}
            </button>
        );
    const mau = !kq ? 'bg-sunken' : kq.correct ? 'bg-success-ink text-paper' : 'bg-pen text-paper';

    return (
        <li data-cau={q.id} className="py-4">
            <div className="flex items-start gap-3">
                <span aria-hidden="true" className={`grid size-7 shrink-0 place-items-center rounded-[8px] text-label font-extrabold tabular-nums ${mau}`}>
                    {!kq ? thu : kq.correct ? <Check size={16} strokeWidth={3} /> : <X size={16} strokeWidth={3} />}
                </span>
                <div className="min-w-0 flex-1">
                    <h3 id={`${id}-h`} lang="de" className="pt-0.5 leading-snug font-bold break-words">
                        {q.type === 'gap' ? q.question.split(/_{3,}/).join('___') : q.question}
                    </h3>
                    {kq && <span className="sr-only">{t(kq.correct ? 'doc.dung' : 'doc.chuaDung')}</span>}
                    {q.type === 'gap' ? (
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                if (chon.trim() !== '') void gui({ question_id: q.id, choice: chon });
                            }}
                            className="mt-2.5 flex gap-2"
                        >
                            <input
                                aria-label={t('doc.oDien')}
                                aria-describedby={`${id}-h`}
                                value={chon}
                                onChange={(e) => setChon(e.target.value)}
                                readOnly={!!kq}
                                {...O_GO_DUC}
                                maxLength={200}
                                className="min-h-11 min-w-0 flex-1 rounded-md border border-line-strong bg-paper px-3 read-only:bg-sunken"
                            />
                            {!kq && (
                                <button type="submit" disabled={chon.trim() === '' || dang} className={NUT_KIEM}>
                                    {t('luyen.kiemTra')}
                                </button>
                            )}
                        </form>
                    ) : q.type === 'order' ? (
                        <>
                            <ol aria-labelledby={`${id}-h`} className="mt-2">
                                {thuTu.map((cau, i) => {
                                    const doi = (j: number) => {
                                        const ds = [...thuTu];
                                        [ds[i], ds[j]] = [ds[j], ds[i]];
                                        setThuTu(ds);
                                    };
                                    return (
                                        <li key={cau} className="flex items-center gap-2 py-1">
                                            <span lang="de" className="min-w-0 flex-1 text-label leading-snug font-semibold break-words">
                                                {so(i + 1)}. {cau}
                                            </span>
                                            <button type="button" className={NUT_NHO} disabled={!!kq || i === 0} onClick={() => doi(i - 1)} aria-label={t('doc.duaLen', { cau })}>
                                                <ArrowUp size={16} aria-hidden="true" />
                                            </button>
                                            <button type="button" className={NUT_NHO} disabled={!!kq || i === thuTu.length - 1} onClick={() => doi(i + 1)} aria-label={t('doc.duaXuong', { cau })}>
                                                <ArrowDown size={16} aria-hidden="true" />
                                            </button>
                                        </li>
                                    );
                                })}
                            </ol>
                            {nut(t('luyen.kiemTra'), true, () => ({ question_id: q.id, order: thuTu }))}
                        </>
                    ) : q.type === 'match' ? (
                        <>
                            <div role="group" aria-labelledby={`${id}-h`} className="mt-2 grid gap-2">
                                {(q.left ?? []).map((trai, i) => (
                                    <label key={trai} className="grid grid-cols-2 items-center gap-2">
                                        <span lang="de" className="text-label leading-snug font-semibold break-words">
                                            {trai}
                                        </span>
                                        <select
                                            value={ghep[i] ?? ''}
                                            disabled={!!kq}
                                            onChange={(e) => setGhep((cu) => ({ ...cu, [i]: e.target.value }))}
                                            lang="de"
                                            className="min-h-11 w-full min-w-0 rounded-md border border-line-strong bg-paper px-2 disabled:bg-sunken"
                                        >
                                            <option value="">{t('doc.ghepChon')}</option>
                                            {q.options.map((o) => (
                                                <option key={o} value={o} disabled={cap.some((v, j) => v === o && j !== i)}>
                                                    {o}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                ))}
                            </div>
                            {nut(t('luyen.kiemTra'), cap.every((v) => v !== ''), () => ({ question_id: q.id, pairs: cap }))}
                        </>
                    ) : (
                        <CacLuaChon q={q} chon={chon} kq={kq} nhan={`${id}-h`} khoa={dang} onChon={(o) => {
                            setChon(o);
                            void gui({ question_id: q.id, choice: o });
                        }} />
                    )}
                    {kq && !(kq.correct && !kq.note) && (
                        <div className="lb-doi text-label [&>div]:mt-2.5">
                            <GiaiThichCau kq={kq} xem={xem} />
                        </div>
                    )}
                </div>
            </div>
        </li>
    );
}

/** Ba đáp án Đúng, Sai, Không có trong bài nằm một hàng; lựa chọn ngắn thì hai cột, dài thì mỗi lựa chọn một dòng. */
function CacLuaChon({ q, chon, kq, nhan, khoa, onChon }: { q: CauHoiDoc; chon: string; kq?: KetQuaCauDoc; nhan: string; khoa: boolean; onChon: (o: string) => void }) {
    const chu = (o: string) => (q.type === 'tfn' ? t(NHAN_TFN[o] ?? 'doc.tfnKhongCo') : chuLuaChon(q, o));
    const cot = q.type === 'tfn' ? 'grid-cols-3' : q.options.every((o) => chu(o).length <= 22) ? 'grid-cols-2' : '';
    return (
        <div role="group" aria-labelledby={nhan} className={`mt-2.5 grid gap-1.5 ${cot}`}>
            {q.options.map((o) => {
                const loai = kq ? (o === kq.answer ? 'dung' : o === chon ? 'sai' : 'thuong') : o === chon ? 'chon' : 'thuong';
                return (
                    <button
                        key={o}
                        type="button"
                        data-lc={loai}
                        aria-pressed={chon === o}
                        disabled={!!kq || khoa}
                        onClick={() => onChon(o)}
                        className={`flex min-h-11 items-center gap-2 rounded-md border-[1.5px] px-3 py-1.5 text-left text-label leading-snug font-semibold transition-colors duration-200 disabled:cursor-default ${
                            { dung: 'border-success-ink bg-gp-meo-nen', sai: 'border-pen bg-pen-tint', chon: 'border-ink bg-tim-tint', thuong: `border-line bg-paper ${kq ? 'text-ink-2' : 'hover:border-line-strong hover:bg-tim-tint'}` }[loai]
                        }`}
                    >
                        <span lang={q.type === 'tfn' || q.options_text ? undefined : (q.opt_lang ?? 'de')} className="min-w-0 flex-1 break-words">
                            {chu(o)}
                        </span>
                        {loai === 'dung' && <Check size={16} strokeWidth={3} aria-hidden="true" className="shrink-0 text-success-ink" />}
                        {loai === 'sai' && <X size={16} strokeWidth={3} aria-hidden="true" className="shrink-0 text-danger-ink" />}
                    </button>
                );
            })}
        </div>
    );
}
