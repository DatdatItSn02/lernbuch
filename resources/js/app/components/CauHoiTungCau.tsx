// Giao diện L, đợt 18c (docs/viec-giao-dien-l-dot-18.md mục 5, 12.4): câu hỏi bài đọc, nghe hiểu trả lời từng câu. Mỗi câu chấm
// ngay ở máy chủ (kiem-cau, không ghi gì), hết câu thì gửi đủ một lần (tra-loi) để lưu điểm.
import { ArrowDown, ArrowUp, Check, ChevronUp, X } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { DaiKetQua } from '../screens/hoc/chung';
import { LoiApi } from '../lib/api';
import { O_GO_DUC, useAnDieuHuong, useNutNhap } from '../lib/banPhim';
import type { CauHoiDoc, DiemDoc, KetQuaCauDoc, TraLoiDoc } from '../lib/doc';
import type { Khoa } from '../i18n';
import { so, t } from '../i18n';
import { CauBamDuoc } from './CauBamDuoc';
import { DuoiO } from './ThanhNhap';

export type KetQuaTracNghiem = {
    correct: number;
    total: number;
    results: KetQuaCauDoc[];
    exam?: { recorded: boolean };
};

const la404 = (x: unknown) => x instanceof LoiApi && x.trangThai === 404;

/** Nhãn ba đáp án của câu Đúng / Sai / Không có trong bài. */
const NHAN_TFN: Record<string, Khoa> = { richtig: 'doc.tfnDung', falsch: 'doc.tfnSai', nicht: 'doc.tfnKhongCo' };
const CHO_TRONG = '___';
const NUT_NHO =
    'inline-flex size-11 shrink-0 items-center justify-center rounded-md border border-line-strong transition-colors duration-200 hover:bg-sunken disabled:opacity-40';
const NUT_CHINH =
    'inline-flex min-h-12 w-full items-center justify-center rounded-md bg-nhan px-5 font-bold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong disabled:bg-sunken disabled:text-ink-2';
const NUT_VIEN =
    'inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken disabled:opacity-60';

type Props = {
    cauHoi: CauHoiDoc[];
    lanTruoc: DiemDoc | null;
    /** Chấm một câu, không ghi. */
    kiem: (tl: TraLoiDoc) => Promise<KetQuaCauDoc>;
    nop: (answers: TraLoiDoc[]) => Promise<KetQuaTracNghiem>;
    /** Máy chủ trả 404: bài vừa bị gỡ. */
    khiGo: () => void;
    khiNop: (kq: KetQuaTracNghiem) => void;
    /** Có thì cạnh mỗi câu chứng minh có nút "Xem trong bài" (bài đọc). */
    khiXemDanChung?: (cau: string) => void;
    khiLamLai?: () => void;
    /** Điện thoại: ngăn kéo mở sẵn (nghe hiểu); bài đọc thì thu gọn để đọc trước. */
    moSan?: boolean;
    /** Đang làm đề luyện: không chấm từng câu, không lộ đáp án tới khi nộp cả phần. */
    thi?: boolean;
    /** Phần sau kết quả: câu hỏi mở, link sang bài khác. */
    sauKetQua?: ReactNode;
};

export function CauHoiTungCau({ cauHoi, lanTruoc, kiem, nop, khiGo, khiNop, khiXemDanChung, khiLamLai, moSan = false, thi = false, sauKetQua }: Props) {
    const id = useId();
    const [mo, setMo] = useState(moSan);
    const [vt, setVt] = useState(0);
    const [chon, setChon] = useState('');
    const [thuTu, setThuTu] = useState<string[] | null>(null);
    const [ghep, setGhep] = useState<Record<number, string>>({});
    const [traLoi, setTraLoi] = useState<TraLoiDoc[]>([]);
    const [daCham, setDaCham] = useState<KetQuaCauDoc[]>([]);
    const [ketQua, setKetQua] = useState<KetQuaTracNghiem | null>(null);
    const [dang, setDang] = useState(false);
    const [loi, setLoi] = useState<string | null>(null);
    // Sang câu mới, ra kết quả, làm lại: đưa tiêu điểm về câu hỏi (người dùng bàn phím, trình đọc màn hình)
    const [lanSang, setLanSang] = useState(0);
    const nutTiep = useRef<HTMLButtonElement>(null);
    const dau = useRef<HTMLHeadingElement>(null);

    const q = cauHoi[vt];
    const kq = daCham[vt] as KetQuaCauDoc | undefined;
    const cuoi = vt === cauHoi.length - 1;
    const thu = thuTu ?? q.options;
    const cap = (q.left ?? []).map((_, i) => ghep[i] ?? '');
    const du = q.type === 'order' ? true : q.type === 'match' ? cap.every((v) => v !== '') : chon.trim() !== '';

    // Điện thoại: ngăn kéo nằm chỗ thanh điều hướng
    useAnDieuHuong(mo ? 'mo' : 'thu');
    useEffect(() => {
        if (kq && !ketQua) nutTiep.current?.focus();
    }, [kq, ketQua]);

    useLayoutEffect(() => {
        if (lanSang > 0) dau.current?.focus({ preventScroll: true });
    }, [lanSang]);

    const chay = async (viec: () => Promise<void>) => {
        if (dang) return;
        setDang(true);
        setLoi(null);
        try {
            await viec();
        } catch (x) {
            if (la404(x)) khiGo();
            else setLoi(t('doc.nopLoi'));
        } finally {
            setDang(false);
        }
    };

    const kiemTra = () => {
        if (!du || kq) return;
        const tl: TraLoiDoc = q.type === 'order' ? { question_id: q.id, order: thu } : q.type === 'match' ? { question_id: q.id, pairs: cap } : { question_id: q.id, choice: chon };
        if (thi) {
            const du = [...traLoi.slice(0, vt), tl];
            setTraLoi(du);
            tiep(du);
            return;
        }
        void chay(async () => {
            const r = await kiem(tl);
            delete document.documentElement.dataset.dangGo;
            setTraLoi((cu) => [...cu, tl]);
            setDaCham((cu) => [...cu, r]);
        });
    };
    const tiep = (ds = traLoi) => {
        if (!cuoi) {
            setChon('');
            setThuTu(null);
            setGhep({});
            setVt(vt + 1);
            setLanSang((n) => n + 1);
            return;
        }
        void chay(async () => {
            const r = await nop(ds);
            setKetQua(r);
            if (thi) setDaCham(cauHoi.map((c) => r.results.find((x) => x.question_id === c.id) as KetQuaCauDoc));
            khiNop(r);
            setLanSang((n) => n + 1);
        });
    };
    const lamLai = () => {
        setVt(0);
        setChon('');
        setThuTu(null);
        setGhep({});
        setTraLoi([]);
        setDaCham([]);
        setKetQua(null);
        setLoi(null);
        khiLamLai?.();
        setLanSang((n) => n + 1);
    };
    const nopForm = (e: FormEvent) => {
        e.preventDefault();
        kiemTra();
    };
    const nhanNut = t(!thi ? 'luyen.kiemTra' : loi ? 'doc.guiLai' : cuoi ? 'deLuyen.nopPhan' : 'nghe.cauTiep');
    useNutNhap(q.type === 'gap' && !kq ? { nhan: nhanNut, onClick: kiemTra, disabled: !du || dang } : null);

    const xem = khiXemDanChung;
    const nhanTren = ketQua ? t('doc.ketQuaNgan') : t('doc.cauThu', { i: so(vt + 1), n: so(cauHoi.length) });

    return (
        <section
            aria-label={t('doc.cauHoi')}
            data-ngan-keo
            className="fixed inset-x-0 bottom-0 z-20 flex max-h-[62dvh] flex-col rounded-t-lg border-t border-line bg-sheet shadow-[0_-14px_30px_-18px_oklch(22%_0.022_268/0.55)] md:sticky md:top-6 md:bottom-auto md:z-auto md:max-h-[calc(100dvh-3rem)] md:self-start md:rounded-lg md:border md:shadow-sheet"
        >
            <button
                type="button"
                onClick={() => setMo((m) => !m)}
                aria-expanded={mo}
                aria-controls={`${id}-than`}
                className="flex min-h-14 w-full shrink-0 items-center gap-3 px-5 text-left md:hidden"
            >
                <span className="font-display font-extrabold whitespace-nowrap tabular-nums">{nhanTren}</span>
                <VachDoan cau={cauHoi} daCham={daCham} vt={ketQua ? -1 : vt} thi={thi && !ketQua} />
                <ChevronUp size={22} aria-hidden="true" className={`shrink-0 transition-transform duration-300 ${mo ? 'rotate-180' : ''}`} />
                <span className="sr-only">{t(mo ? 'doc.thuCauHoi' : 'doc.moCauHoi')}</span>
            </button>
            <div className="hidden items-center gap-3 px-6 pt-5 md:flex" aria-hidden="true">
                <span className="font-display font-extrabold whitespace-nowrap tabular-nums">{nhanTren}</span>
                <VachDoan cau={cauHoi} daCham={daCham} vt={ketQua ? -1 : vt} thi={thi && !ketQua} />
            </div>
            <div id={`${id}-than`} className={`min-h-0 flex-1 flex-col ${mo ? 'flex' : 'hidden'} md:flex`}>
                {ketQua ? (
                    <div className="overflow-y-auto px-5 pb-6 md:px-6 md:pt-3">
                        <h2 ref={dau} tabIndex={-1} className="font-display font-extrabold outline-none">
                            <span className="block text-[3rem] leading-none tabular-nums">
                                {so(ketQua.correct)}/{so(ketQua.total)}
                            </span>{' '}
                            <span className="mt-1 block text-title">{t('doc.cauDung')}</span>
                        </h2>
                        <CauSai cauHoi={cauHoi} ketQua={ketQua.results} xem={xem} />
                        {!thi && (
                            <button type="button" onClick={lamLai} className={`${NUT_VIEN} mt-5`}>
                                {t('doc.lamLai')}
                            </button>
                        )}
                        {sauKetQua}
                    </div>
                ) : (
                    <>
                        <form id={`${id}-f`} onSubmit={nopForm} className="min-h-0 flex-1 overflow-y-auto px-5 pb-4 md:px-6 md:pt-3">
                            {vt === 0 && lanTruoc && !kq && <p className="mb-1 text-label text-ink-2 tabular-nums">{t('doc.lanTruoc', { x: so(lanTruoc.correct), n: so(lanTruoc.total) })}</p>}
                            {q.kind === 'vocab' && <p className="mb-1 text-label text-ink-2">{t('doc.tuVungHuongDan')}</p>}
                            <h2 ref={dau} id={`${id}-h`} tabIndex={-1} lang="de" className="font-display text-title leading-snug font-bold break-words outline-none md:text-[1.375rem]">
                                {q.type === 'gap' ? q.question.split(/_{3,}/).join(CHO_TRONG) : q.question}
                            </h2>
                            <div className="mt-3">
                                {q.type === 'gap' ? (
                                    <>
                                        <input
                                            id={`${id}-g`}
                                            aria-label={t('doc.oDien')}
                                            aria-describedby={`${id}-h`}
                                            value={chon}
                                            onChange={(e) => setChon(e.target.value)}
                                            readOnly={kq !== undefined}
                                            {...O_GO_DUC}
                                            enterKeyHint="done"
                                            maxLength={200}
                                            className="block min-h-12 w-full rounded-md border border-line-strong bg-paper px-3 read-only:bg-sunken"
                                        />
                                        <DuoiO oId={`${id}-g`} giaTri={chon} khoa={kq !== undefined} />
                                    </>
                                ) : q.type === 'order' ? (
                                    <ol aria-labelledby={`${id}-h`} className="space-y-1">
                                        {thu.map((cau, i) => {
                                            const doi = (j: number) => {
                                                const ds = [...thu];
                                                [ds[i], ds[j]] = [ds[j], ds[i]];
                                                setThuTu(ds);
                                            };
                                            return (
                                                <li key={cau} className="flex items-center gap-2 rounded-md py-1">
                                                    <span className="w-5 shrink-0 text-ink-2 tabular-nums">{so(i + 1)}.</span>
                                                    <span lang="de" className="min-w-0 flex-1 break-words">
                                                        {cau}
                                                    </span>
                                                    <button type="button" className={NUT_NHO} disabled={!!kq || i === 0} onClick={() => doi(i - 1)} aria-label={t('doc.duaLen', { cau })}>
                                                        <ArrowUp size={18} aria-hidden="true" />
                                                    </button>
                                                    <button type="button" className={NUT_NHO} disabled={!!kq || i === thu.length - 1} onClick={() => doi(i + 1)} aria-label={t('doc.duaXuong', { cau })}>
                                                        <ArrowDown size={18} aria-hidden="true" />
                                                    </button>
                                                </li>
                                            );
                                        })}
                                    </ol>
                                ) : q.type === 'match' ? (
                                    <div role="group" aria-labelledby={`${id}-h`} className="space-y-3">
                                        {(q.left ?? []).map((trai, i) => (
                                            <label key={trai} className="block">
                                                <span lang="de" className="font-semibold">
                                                    {trai}
                                                </span>
                                                <select
                                                    value={ghep[i] ?? ''}
                                                    disabled={!!kq}
                                                    onChange={(e) => setGhep((cu) => ({ ...cu, [i]: e.target.value }))}
                                                    lang="de"
                                                    className="mt-1 block min-h-11 w-full rounded-md border border-line-strong bg-paper px-2 disabled:bg-sunken"
                                                >
                                                    <option value="" lang="vi">
                                                        {t('doc.ghepChon')}
                                                    </option>
                                                    {q.options.map((o) => (
                                                        <option key={o} value={o} disabled={cap.some((v, j) => v === o && j !== i)}>
                                                            {o}
                                                        </option>
                                                    ))}
                                                </select>
                                            </label>
                                        ))}
                                    </div>
                                ) : (
                                    <LuaChon q={q} chon={chon} kq={kq} ten={`${id}-${q.id}`} nhan={`${id}-h`} onChon={setChon} />
                                )}
                            </div>
                            {kq && <GiaiThichCau kq={kq} xem={xem} />}
                        </form>
                        {loi && (
                            <p role="alert" className="px-5 pb-2 text-danger-ink md:px-6">
                                {loi}
                            </p>
                        )}
                        {kq ? (
                            <DaiKetQua tinh diem={kq.correct ? 2 : 0} chu={t(kq.correct ? 'doc.dung' : 'doc.chuaDung')} nutRef={nutTiep} onTiep={() => tiep()}>
                                {t(loi ? 'doc.guiLai' : cuoi ? 'doc.xemKetQua' : 'nghe.cauTiep')}
                            </DaiKetQua>
                        ) : (
                            <div data-an-khi-go className="shrink-0 px-5 pt-1 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-6 md:pb-6">
                                <button type="submit" form={`${id}-f`} disabled={!du || dang} className={NUT_CHINH}>
                                    {nhanNut}
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </section>
    );
}

/** Mỗi câu một đoạn: đúng, sai, đang làm, chưa làm. */
function VachDoan({ cau, daCham, vt, thi }: { cau: CauHoiDoc[]; daCham: KetQuaCauDoc[]; vt: number; thi: boolean }) {
    return (
        <span aria-hidden="true" data-vach className="flex min-w-0 flex-1 gap-1">
            {cau.map((q, i) => {
                const o = daCham[i] ? (daCham[i].correct ? 'dung' : 'sai') : i === vt ? 'nay' : thi && i < vt ? 'roi' : 'chua';
                return <span key={q.id} data-o={o} className={`h-1.5 min-w-0 flex-1 rounded-sm ${{ dung: 'bg-success-ink', sai: 'bg-pen', nay: 'bg-ink', roi: 'bg-ink-2', chua: 'bg-line-strong/50' }[o]}`} />;
            })}
        </span>
    );
}

/** Lựa chọn của câu chọn đáp án: radio thật, nhãn vuông A, B, C; chấm xong nhãn thành dấu đúng, sai. */
function LuaChon({ q, chon, kq, ten, nhan, onChon }: { q: CauHoiDoc; chon: string; kq?: KetQuaCauDoc; ten: string; nhan: string; onChon: (o: string) => void }) {
    return (
        <div role="radiogroup" aria-labelledby={nhan} className="space-y-2">
            {q.options.map((o, i) => {
                const loai = kq ? (o === kq.answer ? 'dung' : o === chon ? 'sai' : 'thuong') : o === chon ? 'chon' : 'thuong';
                const Icon = loai === 'dung' ? Check : loai === 'sai' ? X : null;
                return (
                    <label
                        key={o}
                        data-lc={loai}
                        className={`relative flex min-h-12 cursor-pointer items-center gap-3 rounded-md border-[1.5px] px-3 py-1.5 font-semibold transition-[border-color,background-color,translate] duration-200 has-disabled:cursor-default has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus motion-safe:not-has-disabled:hover:translate-x-[3px] ${
                            { dung: 'border-success-ink bg-success-ink/10', sai: 'border-pen bg-pen-tint', chon: 'border-ink bg-tim-tint', thuong: 'border-line bg-paper' }[loai]
                        }`}
                    >
                        <input type="radio" name={ten} value={o} checked={chon === o} disabled={!!kq} onChange={() => onChon(o)} className="sr-only" />
                        <span
                            aria-hidden="true"
                            className={`grid size-7 shrink-0 place-items-center rounded-sm text-label font-bold ${
                                { dung: 'bg-success-ink text-paper', sai: 'bg-pen text-paper', chon: 'bg-ink text-paper', thuong: 'bg-sunken text-ink' }[loai]
                            }`}
                        >
                            {Icon ? <Icon size={16} strokeWidth={3} /> : String.fromCharCode(65 + i)}
                        </span>
                        {q.type === 'tfn' ? <span>{t(NHAN_TFN[o] ?? 'doc.tfnKhongCo')}</span> : <span lang={q.opt_lang ?? 'de'}>{o}</span>}
                    </label>
                );
            })}
        </div>
    );
}

/** Sau khi chấm: đáp án (câu không có lựa chọn để tô), giải thích, câu chứng minh. */
function GiaiThichCau({ kq, xem, dapAn = false }: { kq: KetQuaCauDoc; xem?: (cau: string) => void; dapAn?: boolean }) {
    const chuDapAn = kq.type === 'tfn' ? <span>{t(NHAN_TFN[kq.answer] ?? 'doc.tfnKhongCo')}</span> : <span lang="de">{kq.answer}</span>;
    return (
        <div className="mt-4 space-y-2">
            {kq.type === 'match' ? (
                <div>
                    <p>{t('doc.capDung')}</p>
                    <ul className="pl-1" lang="de">
                        {(kq.pairs ?? []).map(([a, b], i) => (
                            <li key={a}>
                                {a} → {b}
                                {kq.evidences?.[i] && <NutDanChung cau={kq.evidences[i]} xem={xem} />}
                            </li>
                        ))}
                    </ul>
                </div>
            ) : kq.type === 'order' ? (
                <div>
                    <p>{t('doc.thuTuDung')}</p>
                    <ol className="list-decimal pl-6" lang="de">
                        {(kq.items ?? []).map((c, i) => (
                            <li key={c}>
                                {c}
                                {kq.evidences?.[i] && <NutDanChung cau={kq.evidences[i]} xem={xem} />}
                            </li>
                        ))}
                    </ol>
                </div>
            ) : (
                (dapAn || kq.type === 'gap') && (
                    <p>
                        {t('doc.dapAn')} {chuDapAn}
                    </p>
                )
            )}
            {kq.note && (
                <p>
                    <span className="text-label text-ink-2">{t('doc.ghiChu')} </span>
                    <span lang="en">{kq.note}</span>
                </p>
            )}
            {kq.evidence && (
                <div>
                    <span className="text-label text-ink-2">{t('doc.trongBai')}</span>
                    <div lang="de">
                        <CauBamDuoc cau={kq.evidence} />
                    </div>
                    <NutDanChung cau={kq.evidence} xem={xem} />
                </div>
            )}
        </div>
    );
}

/** Danh sách câu sai ở màn kết quả, kèm đáp án. */
function CauSai({ cauHoi, ketQua, xem }: { cauHoi: CauHoiDoc[]; ketQua: KetQuaCauDoc[]; xem?: (cau: string) => void }) {
    const theo = new Map(cauHoi.map((q) => [q.id, q]));
    const sai = ketQua.filter((r) => !r.correct);
    if (sai.length === 0) return null;
    return (
        <>
            <h3 className="mt-5 font-bold">{t('doc.cauSai')}</h3>
            <ul className="mt-1 divide-y divide-line border-y border-line">
                {sai.map((r) => (
                    <li key={r.question_id} className="py-3">
                        <p lang="de" className="font-semibold break-words">
                            {theo.get(r.question_id)?.question}
                        </p>
                        <GiaiThichCau kq={r} xem={xem} dapAn />
                    </li>
                ))}
            </ul>
        </>
    );
}

/** Nút "Xem trong bài" cạnh một câu chứng minh; không có hàm xem (nghe hiểu) thì không vẽ. */
function NutDanChung({ cau, xem }: { cau: string; xem?: (cau: string) => void }) {
    if (!xem) return null;
    return (
        <button type="button" onClick={() => xem(cau)} className="ml-2 inline-flex min-h-11 items-center text-label font-semibold text-ink underline underline-offset-2 first:ml-0" lang="vi">
            {t('doc.xemTrongBai')}
        </button>
    );
}
