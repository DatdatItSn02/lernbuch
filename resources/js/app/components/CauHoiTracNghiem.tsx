import { ArrowDown, ArrowUp } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { LoiApi } from '../lib/api';
import type { CauHoiDoc, DiemDoc, KetQuaCauDoc, TraLoiDoc } from '../lib/doc';
import type { Khoa } from '../i18n';
import { so, t } from '../i18n';
import { CauBamDuoc } from './CauBamDuoc';

const LE = 'px-5 md:px-8';
const NUT_VIEN =
    'inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken disabled:opacity-60';
const NUT_CHINH =
    'inline-flex min-h-11 items-center rounded-md bg-tim px-4 font-semibold text-on-tim transition-colors duration-200 hover:bg-tim-strong disabled:opacity-60';

const la404 = (x: unknown) => x instanceof LoiApi && x.trangThai === 404;

export type KetQuaTracNghiem = {
    correct: number;
    total: number;
    results: KetQuaCauDoc[];
    exam?: { recorded: boolean };
};

/** Nhãn ba đáp án của câu Đúng / Sai / Không có trong bài. */
const NHAN_TFN: Record<string, Khoa> = { richtig: 'doc.tfnDung', falsch: 'doc.tfnSai', nicht: 'doc.tfnKhongCo' };
const CHO_TRONG = '___';
const NUT_NHO =
    'inline-flex size-11 shrink-0 items-center justify-center rounded-md border border-line-strong transition-colors duration-200 hover:bg-sunken disabled:opacity-40';

/**
 * Câu hỏi trắc nghiệm chấm ở máy chủ (bài đọc G5 tuần 5, nghe hiểu G5 tuần 8): radio, Nộp, kết quả từng câu kèm câu chứng
 * minh, Làm lại. Máy chủ trả 404 (bài vừa bị gỡ) thì gọi khiGo.
 */
export function CauHoiTracNghiem({
    cauHoi,
    lanTruoc,
    nop: guiDi,
    khiGo,
    khiNop,
    khiXemDanChung,
    khiLamLai,
}: {
    cauHoi: CauHoiDoc[];
    lanTruoc: DiemDoc | null;
    nop: (answers: TraLoiDoc[]) => Promise<KetQuaTracNghiem>;
    khiGo: () => void;
    khiNop: (kq: KetQuaTracNghiem) => void;
    /** Đức–Anh đợt 4: có thì cạnh mỗi câu chứng minh có nút "Xem trong bài" (bài đọc). */
    khiXemDanChung?: (cau: string) => void;
    khiLamLai?: () => void;
}) {
    const id = useId();
    const [chon, setChon] = useState<Record<number, string>>({});
    // Câu sắp xếp: thứ tự đang xếp (chưa động tới thì là options)
    const [thuTu, setThuTu] = useState<Record<number, string[]>>({});
    // Câu ghép: vế phải đã chọn cho từng vế trái (theo vị trí)
    const [ghep, setGhep] = useState<Record<number, Record<number, string>>>({});
    const [ketQua, setKetQua] = useState<KetQuaTracNghiem | null>(null);
    const [dangNop, setDangNop] = useState(false);
    const [loiNop, setLoiNop] = useState<string | null>(null);
    const capCua = (q: CauHoiDoc) => (q.left ?? []).map((_, i) => ghep[q.id]?.[i] ?? '');
    const ghepDu = (q: CauHoiDoc) => {
        const ds = capCua(q);
        return ds.every((v) => v !== '') && new Set(ds).size === ds.length;
    };
    const ghepTrung = (q: CauHoiDoc) => {
        const ds = capCua(q).filter((v) => v !== '');
        return new Set(ds).size !== ds.length;
    };
    const daTraLoi = (q: CauHoiDoc) =>
        q.type === 'order' ? true : q.type === 'match' ? ghepDu(q) : q.type === 'gap' ? (chon[q.id] ?? '').trim() !== '' : chon[q.id] !== undefined;
    const conLai = cauHoi.filter((q) => !daTraLoi(q)).length;
    const du = conLai === 0;
    const dauTuVung = cauHoi.findIndex((q) => q.kind === 'vocab');
    const thuTuCua = (q: CauHoiDoc) => thuTu[q.id] ?? q.options;
    const doiCho = (q: CauHoiDoc, i: number, j: number) =>
        setThuTu((cu) => {
            const ds = [...(cu[q.id] ?? q.options)];
            [ds[i], ds[j]] = [ds[j], ds[i]];
            return { ...cu, [q.id]: ds };
        });
    const theoCau = new Map(ketQua?.results.map((r) => [r.question_id, r]) ?? []);

    const nop = async (e: FormEvent) => {
        e.preventDefault();
        if (!du || dangNop) return;
        setDangNop(true);
        setLoiNop(null);
        try {
            const kq = await guiDi(
                cauHoi.map(
                    (q): TraLoiDoc =>
                        q.type === 'order'
                            ? { question_id: q.id, order: thuTuCua(q) }
                            : q.type === 'match'
                              ? { question_id: q.id, pairs: capCua(q) }
                              : { question_id: q.id, choice: chon[q.id] },
                ),
            );
            setKetQua(kq);
            khiNop(kq);
        } catch (x) {
            if (la404(x)) khiGo();
            else setLoiNop(t('doc.nopLoi'));
        } finally {
            setDangNop(false);
        }
    };

    const lamLai = () => {
        setChon({});
        setThuTu({});
        setGhep({});
        setKetQua(null);
        khiLamLai?.();
        setLoiNop(null);
    };

    return (
        <section aria-labelledby={`${id}-ch`} className={`border-t border-line ${LE} py-5`}>
            <h2 id={`${id}-ch`} className="text-title font-bold">
                {t('doc.cauHoi')}
            </h2>
            {lanTruoc && !ketQua && <p className="mt-1 text-ink-2 tabular-nums">{t('doc.lanTruoc', { x: so(lanTruoc.correct), n: so(lanTruoc.total) })}</p>}
            <form onSubmit={(e) => void nop(e)} className="mt-3 divide-y divide-line border-y border-line">
                {cauHoi.map((q, i) => {
                    const kq = theoCau.get(q.id);
                    return (
                        <fieldset key={q.id} className="pb-4">
                            {i === dauTuVung && (
                                <div className="pt-4">
                                    <h3 className="font-bold">{t('doc.tuVungTieuDe')}</h3>
                                    <p className="text-label text-ink-2">{t('doc.tuVungHuongDan')}</p>
                                </div>
                            )}
                            <legend lang="de" className="float-left w-full px-1 pt-4 font-semibold">
                                {so(i + 1)}. {q.type === 'gap' ? q.question.split(CHO_TRONG)[0] : q.question}
                                {q.type === 'gap' && (
                                    <>
                                        <label htmlFor={`${id}-g${q.id}`} className="sr-only" lang="vi">
                                            {t('doc.oDien')}
                                        </label>
                                        <input
                                            id={`${id}-g${q.id}`}
                                            value={chon[q.id] ?? ''}
                                            onChange={(e) => setChon((cu) => ({ ...cu, [q.id]: e.target.value }))}
                                            readOnly={ketQua !== null}
                                            lang="de"
                                            autoCapitalize="off"
                                            autoCorrect="off"
                                            autoComplete="off"
                                            spellCheck={false}
                                            maxLength={200}
                                            className="mx-1 inline-block min-h-11 w-40 max-w-full rounded-md border border-line-strong bg-paper px-2 font-normal read-only:bg-sunken"
                                        />
                                        {q.question.split(CHO_TRONG).slice(1).join(CHO_TRONG)}
                                    </>
                                )}
                            </legend>
                            <div className="clear-left mt-1 space-y-1">
                                {q.type === 'order' ? (
                                    <ol className="space-y-1">
                                        {thuTuCua(q).map((cau, vi, ds) => (
                                            <li key={cau} className="flex items-center gap-2 rounded-md px-2 py-1">
                                                <span className="w-6 shrink-0 text-ink-2 tabular-nums">{so(vi + 1)}.</span>
                                                <span lang="de" className="min-w-0 flex-1 break-words">
                                                    {cau}
                                                </span>
                                                <button type="button" className={NUT_NHO} disabled={ketQua !== null || vi === 0} onClick={() => doiCho(q, vi, vi - 1)} aria-label={t('doc.duaLen', { cau })}>
                                                    <ArrowUp size={18} aria-hidden="true" />
                                                </button>
                                                <button
                                                    type="button"
                                                    className={NUT_NHO}
                                                    disabled={ketQua !== null || vi === ds.length - 1}
                                                    onClick={() => doiCho(q, vi, vi + 1)}
                                                    aria-label={t('doc.duaXuong', { cau })}
                                                >
                                                    <ArrowDown size={18} aria-hidden="true" />
                                                </button>
                                            </li>
                                        ))}
                                    </ol>
                                ) : q.type === 'match' ? (
                                    <div className="space-y-2 px-1">
                                        {(q.left ?? []).map((trai, vi) => (
                                            <label key={trai} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                                <span lang="de" className="min-w-24 font-semibold">
                                                    {trai}
                                                </span>
                                                <select
                                                    value={ghep[q.id]?.[vi] ?? ''}
                                                    disabled={ketQua !== null}
                                                    onChange={(e) => setGhep((cu) => ({ ...cu, [q.id]: { ...(cu[q.id] ?? {}), [vi]: e.target.value } }))}
                                                    lang="de"
                                                    className="min-h-11 max-w-full min-w-0 flex-1 rounded-md border border-line-strong bg-paper px-2 disabled:bg-sunken"
                                                >
                                                    <option value="" lang="vi">
                                                        {t('doc.ghepChon')}
                                                    </option>
                                                    {q.options.map((o) => (
                                                        <option key={o} value={o}>
                                                            {o}
                                                        </option>
                                                    ))}
                                                </select>
                                            </label>
                                        ))}
                                        {ghepTrung(q) && !ketQua && <p className="text-label text-danger-ink">{t('doc.ghepTrung')}</p>}
                                    </div>
                                ) : q.type === 'gap' ? null : (
                                    q.options.map((o) => (
                                        <label key={o} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 hover:bg-sunken has-disabled:cursor-default">
                                            <input
                                                type="radio"
                                                name={`${id}-q${q.id}`}
                                                value={o}
                                                checked={chon[q.id] === o}
                                                disabled={ketQua !== null}
                                                onChange={() => setChon((cu) => ({ ...cu, [q.id]: o }))}
                                                className="size-5 accent-tim"
                                            />
                                            {q.type === 'tfn' ? <span>{t(NHAN_TFN[o] ?? 'doc.tfnKhongCo')}</span> : <span lang={q.opt_lang ?? 'de'}>{o}</span>}
                                        </label>
                                    ))
                                )}
                            </div>
                            {kq && (
                                <div className="mt-3 border-t border-line pt-3">
                                    <p className={`font-bold ${kq.correct ? 'text-success-ink' : 'text-danger-ink'}`}>{kq.correct ? t('doc.dung') : t('doc.chuaDung')}</p>
                                    {kq.type === 'match' ? (
                                        <div>
                                            <p>{t('doc.capDung')}</p>
                                            <ul className="pl-1" lang="de">
                                                {(kq.pairs ?? []).map(([a, b], vi) => (
                                                    <li key={a}>
                                                        {a} → {b}
                                                        {kq.evidences?.[vi] && <NutDanChung cau={kq.evidences[vi]} xem={khiXemDanChung} />}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    ) : kq.type === 'order' ? (
                                        <div>
                                            <p>{t('doc.thuTuDung')}</p>
                                            <ol className="list-decimal pl-6" lang="de">
                                                {(kq.items ?? []).map((c, vi) => (
                                                    <li key={c}>
                                                        {c}
                                                        {kq.evidences?.[vi] && <NutDanChung cau={kq.evidences[vi]} xem={khiXemDanChung} />}
                                                    </li>
                                                ))}
                                            </ol>
                                        </div>
                                    ) : (
                                        <p>
                                            {t('doc.dapAn')} {kq.type === 'tfn' ? <span>{t(NHAN_TFN[kq.answer] ?? 'doc.tfnKhongCo')}</span> : <span lang="de">{kq.answer}</span>}
                                        </p>
                                    )}
                                    {kq.note && (
                                        <p className="mt-1">
                                            <span className="text-label text-ink-2">{t('doc.ghiChu')} </span>
                                            <span lang="en">{kq.note}</span>
                                        </p>
                                    )}
                                    {kq.evidence && (
                                        <div className="mt-1">
                                            <span className="text-label text-ink-2">{t('doc.trongBai')}</span>
                                            <div lang="de">
                                                <CauBamDuoc cau={kq.evidence} />
                                            </div>
                                            <NutDanChung cau={kq.evidence} xem={khiXemDanChung} />
                                        </div>
                                    )}
                                </div>
                            )}
                        </fieldset>
                    );
                })}
                <p role="status" className="font-bold tabular-nums empty:hidden">
                    {ketQua ? t('doc.ketQua', { x: so(ketQua.correct), n: so(ketQua.total) }) : ''}
                </p>
                {loiNop && (
                    <p role="alert" className="text-danger-ink">
                        {loiNop}
                    </p>
                )}
                {ketQua ? (
                    <button type="button" onClick={lamLai} className={NUT_VIEN}>
                        {t('doc.lamLai')}
                    </button>
                ) : (
                    <div className="flex flex-wrap items-center gap-3">
                        <button type="submit" disabled={!du || dangNop} className={NUT_CHINH}>
                            {t('doc.nop')}
                        </button>
                        {conLai > 0 && <span className="text-label text-ink-2 tabular-nums">{t('doc.conLai', { n: so(conLai) })}</span>}
                    </div>
                )}
            </form>
        </section>
    );
}

/** Nút "Xem trong bài" cạnh một câu chứng minh; không có hàm xem (nghe hiểu) thì không vẽ. */
function NutDanChung({ cau, xem }: { cau: string; xem?: (cau: string) => void }) {
    if (!xem) return null;
    return (
        <button type="button" onClick={() => xem(cau)} className="ml-2 inline-flex min-h-11 items-center text-label font-semibold text-ink underline underline-offset-2" lang="vi">
            {t('doc.xemTrongBai')}
        </button>
    );
}
