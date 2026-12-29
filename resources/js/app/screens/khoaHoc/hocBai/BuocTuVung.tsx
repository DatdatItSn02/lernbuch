import { ArrowLeft, ArrowRight, Check, List, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AudioButton } from '../../../components/AudioButton';
import { Kbd } from '../../../components/Kbd';
import { Phieu, useDongPhieu } from '../../../components/Phieu';
import { DangTai } from '../../../components/TaiNoiDung';
import { ChuMd } from '../../../components/VanBanMd';
import { chuDoc, maoTu, type TuCuaBai } from '../../../lib/hocBai';
import type { TheCuaBai } from '../../../lib/khoaHoc';
import { rung } from '../../../lib/rung';
import { tiengDich } from '../../../lib/soanMd';
import { useApi } from '../../../lib/useApi';
import { useNghe } from '../../../lib/useNghe';
import { so, t } from '../../../i18n';
import { BuocTheTu } from './BuocTheTu';

const MAU_MAO = { der: 'text-der', die: 'text-die', das: 'text-das' } as const;
/** Nút của thẻ: nền mực, vì nút màu mơ của màn là nút sang bước kế. */
const NUT_THE = 'inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-md px-4 font-bold transition-colors duration-200';
const NUT_VUONG = 'grid size-12 shrink-0 place-items-center rounded-md border border-line-strong bg-sheet transition-colors duration-200 hover:bg-sunken disabled:opacity-35';

/**
 * Bước từ vựng. Lộ trình học đợt 3b: khối có chủ đề thì dùng thẻ thật của bài (chấm thẻ chưa học vào hàng ôn);
 * không có chủ đề, API lỗi hay chủ đề chưa có thẻ thì lật thẻ từ bảng như đợt 2 (không ghi gì).
 */
export function BuocTuVung({
    tuVung,
    topic,
    chuong,
    phan,
    daCham,
    onCham,
}: {
    tuVung: { tu: TuCuaBai[] };
    topic?: { slug: string; name: string };
    chuong: string;
    phan: string;
    daCham: ReadonlySet<number>;
    onCham: (id: number) => void;
}) {
    if (!topic) return <TheTuBang tu={tuVung.tu} />;
    return <TheTheoChuDe tu={tuVung.tu} chuong={chuong} phan={phan} daCham={daCham} onCham={onCham} />;
}

function TheTheoChuDe({ tu, chuong, phan, daCham, onCham }: { tu: TuCuaBai[]; chuong: string; phan: string; daCham: ReadonlySet<number>; onCham: (id: number) => void }) {
    const { duLieu, loi } = useApi<TheCuaBai>(`/khoa-hoc/${chuong}/${phan}/the`);
    if (!duLieu && !loi) return <DangTai />;
    const cards = duLieu?.data.cards ?? [];
    if (cards.length === 0) return <TheTuBang tu={tu} />;
    return <BuocTheTu cards={cards} tu={tu} daCham={daCham} onCham={onCham} />;
}

/** Chế độ bảng (đợt 2): thẻ lật từng từ của bảng; Nhớ rồi, Chưa nhớ chỉ đếm trên màn. */
function TheTuBang({ tu }: { tu: TuCuaBai[] }) {
    return (
        <HangThe
            ds={tu}
            khoa={(_, i) => i}
            matTruoc={(x) => <TuBang de={x.de} />}
            matSau={(x) => (
                <>
                    <span lang={tiengDich(x.nghia)} className="block text-title font-bold">
                        <ChuMd chu={x.nghia} />
                    </span>
                    {x.ghiChu && (
                        <span className="mt-2 block text-ink-2">
                            <ChuMd chu={x.ghiChu} />
                        </span>
                    )}
                </>
            )}
            nghe={(x) => <AudioButton text={chuDoc(x.de)} iconOnly />}
            o={(x) => ({ tu: <TuBang de={x.de} nho />, nghia: <ChuMd chu={x.nghia} />, lang: tiengDich(x.nghia), doc: chuDoc(x.de) })}
        />
    );
}

export type OTuCuaBai = { tu: ReactNode; nghia: ReactNode; lang?: string; doc: string; url?: string | null; anh?: ReactNode };

/**
 * Hàng thẻ lật dùng chung cho hai chế độ. Làm lại 30/12 (người dùng: "bên tay phải quá nhiều chữ", "để người học tự bấm qua"): mỗi lúc một
 * thẻ giữa màn, danh sách mọi từ nằm trong phiếu. Người học tự sang thẻ bằng nút trái, phải; Space lật ra sau rồi lật lại phía trước; Enter
 * không bao giờ sang thẻ mới (sang thẻ xong tiêu điểm về chính tấm thẻ). Hết vòng thì học lại riêng những từ chưa nhớ.
 */
export function HangThe<T>({
    ds,
    khoa,
    anh,
    matTruoc,
    matSau,
    nghe,
    o,
    dongPhu,
    onTraLoi,
    hetThem,
}: {
    ds: T[];
    khoa: (x: T, i: number) => number;
    /** Ảnh của thẻ; thẻ không có ảnh thì null. */
    anh?: (x: T) => ReactNode;
    matTruoc: (x: T) => ReactNode;
    matSau: (x: T) => ReactNode;
    nghe: (x: T) => ReactNode;
    o: (x: T) => OTuCuaBai;
    dongPhu?: (x: T) => ReactNode;
    onTraLoi?: (x: T, nho: boolean, lucHien: number) => void;
    hetThem?: ReactNode;
}) {
    const tatCa = () => ds.map((_, i) => i);
    const [vong, datVong] = useState<number[]>(tatCa);
    const [vt, datVt] = useState(0);
    const [tl, datTl] = useState<Record<number, boolean>>({});
    const [lat, datLat] = useState(false);
    const [moDs, datMoDs] = useState(false);
    const nutDs = useRef<HTMLButtonElement>(null);
    const oThe = useRef<HTMLButtonElement>(null);
    const nay = vt < vong.length ? vong[vt] : null;
    const the = nay !== null ? ds[nay] : null;
    const soNho = Object.values(tl).filter(Boolean).length;
    const chuaNho = vong.filter((i) => tl[i] === false);
    // Lúc thẻ đang hiện bắt đầu hiện (để tính thời gian một lượt chấm)
    const lucHien = useRef(0);
    const daDi = useRef(false);
    useEffect(() => {
        lucHien.current = Date.now();
        // Tiêu điểm về tấm thẻ: Space hay Enter bấm tiếp chỉ lật thẻ, không sang từ mới
        if (daDi.current) oThe.current?.focus({ preventScroll: true });
    }, [vong, vt]);

    const den = (i: number, moi = vong) => {
        daDi.current = true;
        datVong(moi);
        datVt(Math.max(0, Math.min(moi.length, i)));
        datLat(false);
    };
    const latThe = () => {
        datLat((x) => !x);
        oThe.current?.focus({ preventScroll: true });
    };
    const traLoi = (nho: boolean) => {
        if (the === null || nay === null) return;
        rung(nho ? 'dung' : 'cham');
        onTraLoi?.(the, nho, lucHien.current);
        datTl((x) => ({ ...x, [nay]: nho }));
        den(vt + 1);
    };

    const phim = (e: KeyboardEvent) => {
        if (moDs || the === null || e.ctrlKey || e.metaKey || e.altKey) return;
        const o = e.target instanceof HTMLElement ? e.target : null;
        if (o?.closest('input, textarea, select, [role="dialog"]')) return;
        if (e.key === ' ') {
            // Nút khác đang có tiêu điểm (người dùng bàn phím) thì để trình duyệt bấm chính nút đó
            if (o?.closest('button, a, summary')) return;
            e.preventDefault();
            latThe();
        } else if (e.key === 'ArrowLeft' && vt > 0) den(vt - 1);
        else if (e.key === 'ArrowRight') den(vt + 1);
        else if (lat && (e.key === '1' || e.key === '2')) traLoi(e.key === '2');
    };
    const phimMoi = useRef(phim);
    useEffect(() => {
        phimMoi.current = phim;
    });
    useEffect(() => {
        const nghePhim = (e: KeyboardEvent) => phimMoi.current(e);
        window.addEventListener('keydown', nghePhim);
        return () => window.removeEventListener('keydown', nghePhim);
    }, []);

    const hinh = the !== null ? anh?.(the) : null;
    const daCo = nay !== null ? tl[nay] : undefined;

    return (
        <div data-hang-the>
            <div className="flex items-center gap-4">
                <span className="shrink-0 font-semibold tabular-nums">{t('hocBai.theThu', { i: so(Math.min(vt + 1, vong.length)), n: so(vong.length) })}</span>
                <span aria-hidden="true" className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-sm bg-line">
                    <span className="block h-full rounded-sm bg-nhan-strong transition-[width] duration-300" style={{ width: `${(Math.min(vt, vong.length) / Math.max(1, vong.length)) * 100}%` }} />
                </span>
                <button ref={nutDs} type="button" aria-haspopup="dialog" onClick={() => datMoDs(true)} className="-mr-2 inline-flex min-h-11 shrink-0 items-center gap-2 rounded-md px-2 text-label font-bold transition-colors duration-200 hover:bg-sunken">
                    <List size={18} aria-hidden="true" />
                    {t('hocBai.xemBang')}
                </button>
            </div>
            {the !== null ? (
                <>
                    <div className="relative mt-2">
                        <button
                            ref={oThe}
                            key={khoa(the, nay ?? 0)}
                            type="button"
                            aria-pressed={lat}
                            onClick={latThe}
                            className={`lb-doi flex min-h-88 w-full flex-col overflow-hidden rounded-lg border border-line bg-sheet text-center shadow-sheet transition-shadow duration-200 hover:shadow-raised lg:min-h-80 ${hinh ? 'lg:grid lg:grid-cols-2' : ''}`}
                        >
                            {hinh}
                            <span className="flex w-full flex-1 flex-col items-center justify-center px-5 pt-12 pb-6">
                                {matTruoc(the)}
                                {lat && (
                                    <span className="lb-reveal mt-4 block w-full border-t border-line pt-4">{matSau(the)}</span>
                                )}
                            </span>
                        </button>
                        <span className="absolute top-2 right-2">{nghe(the)}</span>
                    </div>
                    <div className="mt-3 flex gap-2">
                        <button type="button" disabled={vt === 0} onClick={() => den(vt - 1)} aria-label={t('hocBai.theTruoc')} className={NUT_VUONG}>
                            <ArrowLeft size={20} aria-hidden="true" />
                        </button>
                        {lat ? (
                            <>
                                <button type="button" aria-keyshortcuts="1" onClick={() => traLoi(false)} className={`${NUT_THE} border ${daCo === false ? 'border-ink bg-sunken' : 'border-line-strong bg-sheet hover:bg-sunken'}`}>
                                    {t('hocBai.chuaNho')} <span aria-hidden="true"><Kbd>1</Kbd></span>
                                </button>
                                <button type="button" aria-keyshortcuts="2" onClick={() => traLoi(true)} className={`${NUT_THE} bg-tim text-on-tim hover:bg-tim-strong`}>
                                    {daCo === true && <Check size={18} strokeWidth={3} aria-hidden="true" />}
                                    {t('hocBai.nhoRoi')} <span aria-hidden="true"><Kbd>2</Kbd></span>
                                </button>
                            </>
                        ) : (
                            <button type="button" aria-keyshortcuts="Space" onClick={latThe} className={`${NUT_THE} bg-tim text-on-tim hover:bg-tim-strong`}>
                                {t('hocBai.hienNghia')} <span aria-hidden="true"><Kbd>{t('phim.space')}</Kbd></span>
                            </button>
                        )}
                        <button type="button" onClick={() => den(vt + 1)} aria-label={t('hocBai.theSau')} className={NUT_VUONG}>
                            <ArrowRight size={20} aria-hidden="true" />
                        </button>
                    </div>
                    {dongPhu && <p className="mt-2 text-center text-label text-ink-2">{dongPhu(the)}</p>}
                </>
            ) : (
                <div className="lb-doi mt-2 grid min-h-72 place-content-center justify-items-center rounded-lg border border-line bg-sheet p-6 text-center shadow-sheet">
                    <p className="font-display text-headline font-bold">{t('hocBai.daNho', { k: so(soNho) })}</p>
                    <p className="mt-1 text-ink-2">{t('hocBai.hetThe', { n: so(ds.length) })}</p>
                    {hetThem}
                    <div className="mt-5 flex flex-wrap justify-center gap-2">
                        {chuaNho.length > 0 && (
                            <button type="button" onClick={() => den(0, chuaNho)} className={`${NUT_THE} flex-none! bg-tim text-on-tim hover:bg-tim-strong`}>
                                {t('hocBai.hocLaiChuaNho', { k: so(chuaNho.length) })}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => {
                                datTl({});
                                den(0, tatCa());
                            }}
                            className={`${NUT_THE} flex-none! border border-line-strong bg-sheet hover:bg-sunken`}
                        >
                            <RotateCcw size={18} aria-hidden="true" />
                            {t('hocBai.xemLai')}
                        </button>
                    </div>
                </div>
            )}
            {moDs && (
                <Phieu tieuDe={t('hocBai.cacTu')} onDong={() => datMoDs(false)} nut={nutDs} className="md:max-w-[46rem]!">
                    <DanhSachTu ds={ds} khoa={khoa} o={o} nay={nay} tl={tl} onChon={(i) => den(i, tatCa())} />
                </Phieu>
            )}
        </div>
    );
}

/** Mọi từ của bài trong phiếu: bấm một dòng là nghe từ đó và về đúng thẻ của nó. */
function DanhSachTu<T>({ ds, khoa, o, nay, tl, onChon }: { ds: T[]; khoa: (x: T, i: number) => number; o: (x: T) => OTuCuaBai; nay: number | null; tl: Record<number, boolean>; onChon: (i: number) => void }) {
    const dong = useDongPhieu();
    const { phat } = useNghe();
    return (
        <ul aria-label={t('hocBai.cacTu')} className="grid gap-x-6 md:grid-cols-2" data-o-tu-bai>
            {ds.map((x, i) => {
                const v = o(x);
                return (
                    <li key={khoa(x, i)} className="border-b border-line">
                        <button
                            type="button"
                            aria-current={i === nay ? 'true' : undefined}
                            onClick={() => {
                                void phat(v.doc, { url: v.url ?? null });
                                onChon(i);
                                dong();
                            }}
                            className={`flex min-h-13 w-full items-center gap-3 rounded-sm px-2 py-1.5 text-left transition-colors duration-200 hover:bg-sunken ${i === nay ? 'bg-tim-tint' : ''}`}
                        >
                            {v.anh}
                            <span className="min-w-0 flex-1 leading-tight">
                                <span className="block font-bold break-words">{v.tu}</span>
                                <span lang={v.lang} className="mt-0.5 line-clamp-1 text-label text-ink-2">
                                    {v.nghia}
                                </span>
                            </span>
                            {tl[i] === true && (
                                <span className="shrink-0 text-success-ink">
                                    <Check size={18} strokeWidth={3} aria-hidden="true" />
                                    <span className="sr-only">{t('hocBai.nhoRoi')}</span>
                                </span>
                            )}
                        </button>
                    </li>
                );
            })}
        </ul>
    );
}

function TuBang({ de, nho = false }: { de: string; nho?: boolean }) {
    const { mao, con } = maoTu(de);
    return (
        <span lang="de" className={nho ? undefined : 'block text-[2rem] leading-tight font-bold break-words'}>
            {mao && <span className={MAU_MAO[mao]}>{mao} </span>}
            <ChuMd chu={con} />
        </span>
    );
}
