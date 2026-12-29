import { Check, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AudioButton } from '../../../components/AudioButton';
import { DangTai } from '../../../components/TaiNoiDung';
import { ChuMd } from '../../../components/VanBanMd';
import { chuDoc, maoTu, type TuCuaBai } from '../../../lib/hocBai';
import type { TheCuaBai } from '../../../lib/khoaHoc';
import { MAN_HOC, useKhopMan } from '../../../lib/khopMan';
import { rung } from '../../../lib/rung';
import { tiengDich } from '../../../lib/soanMd';
import { useApi } from '../../../lib/useApi';
import { useNghe } from '../../../lib/useNghe';
import { so, t } from '../../../i18n';
import { BuocTheTu } from './BuocTheTu';

const MAU_MAO = { der: 'text-der', die: 'text-die', das: 'text-das' } as const;
/** Nút của thẻ: nền mực, vì nút màu mơ của màn là nút sang bước kế. */
const NUT_THE = 'inline-flex min-h-13 items-center justify-center gap-2 rounded-md px-4 font-bold transition-colors duration-200';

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

/** Chế độ bảng (đợt 2): thẻ lật từng từ của bảng, "Chưa nhớ" đưa thẻ về cuối hàng, "Nhớ rồi" tăng đếm (chỉ trên màn). */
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
            nghe={(x) => <AudioButton text={chuDoc(x.de)} />}
            o={(x) => ({ tu: <TuBang de={x.de} nho />, nghia: <ChuMd chu={x.nghia} />, lang: tiengDich(x.nghia), doc: chuDoc(x.de) })}
        />
    );
}

export type OTuCuaBai = { tu: ReactNode; nghia: ReactNode; lang?: string; doc: string; url?: string | null; anh?: ReactNode };

/**
 * Hàng thẻ lật dùng chung cho hai chế độ. Làm lại 29/12: thẻ lớn (có ảnh thì ảnh chiếm phần trên) bên trái, mọi từ của bài thành ô bên phải;
 * bấm một ô là nghe từ đó và đưa thẻ của nó lên. Điện thoại: các ô nằm dưới thẻ, sau một nút. onTraLoi gọi trước khi thẻ rời hàng.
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
    anh?: (x: T, lat: boolean) => ReactNode;
    matTruoc: (x: T) => ReactNode;
    matSau: (x: T) => ReactNode;
    nghe: (x: T) => ReactNode;
    o: (x: T) => OTuCuaBai;
    dongPhu?: (x: T) => ReactNode;
    onTraLoi?: (x: T, nho: boolean, lucHien: number) => void;
    hetThem?: ReactNode;
}) {
    const dau = () => ds.map((_, i) => i);
    const [hang, datHang] = useState<number[]>(dau);
    const [daNho, datDaNho] = useState<ReadonlySet<number>>(() => new Set());
    const [lat, datLat] = useState(false);
    const [moO, datMoO] = useState(false);
    const rong = useKhopMan(MAN_HOC);
    const { phat } = useNghe();
    const nay = hang.length > 0 ? hang[0] : null;
    const the = nay !== null ? ds[nay] : null;
    // Lúc thẻ đang hiện bắt đầu hiện (để tính thời gian một lượt chấm)
    const lucHien = useRef(0);
    useEffect(() => {
        lucHien.current = Date.now();
    }, [hang]);

    const sang = (moi: number[]) => {
        datHang(moi);
        datLat(false);
    };
    const traLoi = (nho: boolean) => {
        if (the === null || nay === null) return;
        rung(nho ? 'dung' : 'cham');
        onTraLoi?.(the, nho, lucHien.current);
        if (nho) datDaNho((s) => new Set(s).add(nay));
        sang(nho ? hang.slice(1) : [...hang.slice(1), nay]);
    };
    const xemLai = () => {
        datDaNho(new Set());
        sang(dau());
    };
    /** Bấm một ô: thẻ của từ đó lên đầu hàng (kể cả từ đã nhớ) và đọc từ. */
    const len = (i: number) => {
        const x = o(ds[i]);
        void phat(x.doc, { url: x.url ?? null });
        if (i !== nay) sang([i, ...hang.filter((k) => k !== i)]);
    };

    const cacO = (
        <ul aria-label={t('hocBai.cacTu')} className="grid grid-cols-2 gap-2 xl:grid-cols-3" data-o-tu-bai>
            {ds.map((x, i) => {
                const v = o(x);
                const xong = daNho.has(i);
                return (
                    <li key={khoa(x, i)}>
                        <button
                            type="button"
                            aria-current={i === nay ? 'true' : undefined}
                            onClick={() => len(i)}
                            className={`lb-hang flex h-full min-h-14 w-full items-center gap-2.5 rounded-md border bg-sheet py-1.5 pr-2 pl-3 text-left transition-colors duration-200 ${
                                i === nay ? 'border-ink shadow-raised' : xong ? 'border-transparent bg-gp-meo-nen' : 'border-line hover:border-line-strong'
                            }`}
                        >
                            <span className="min-w-0 flex-1">
                                <span className="block leading-tight font-bold break-words hyphens-auto">{v.tu}</span>
                                <span lang={v.lang} className="mt-0.5 line-clamp-1 text-label text-ink-2">
                                    {v.nghia}
                                </span>
                            </span>
                            {xong ? (
                                <span className="grid size-6 shrink-0 place-items-center rounded-[7px] text-success-ink">
                                    <Check size={17} strokeWidth={3} aria-hidden="true" />
                                    <span className="sr-only">{t('hocBai.nhoRoi')}</span>
                                </span>
                            ) : (
                                v.anh
                            )}
                        </button>
                    </li>
                );
            })}
        </ul>
    );

    return (
        <div className="grid gap-6 lg:h-full lg:min-h-0 lg:grid-cols-[minmax(20rem,5fr)_minmax(0,7fr)] lg:gap-8">
            <div className="flex min-h-0 flex-col">
                <div className="flex items-center justify-between gap-3 text-label font-semibold text-ink-2">
                    <span>{the !== null ? t('hocBai.theThu', { i: so(ds.length - hang.length + 1), n: so(ds.length) }) : '\u00a0'}</span>
                    <span>{t('hocBai.daNho', { k: so(daNho.size) })}</span>
                </div>
                <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-sm bg-line">
                    <span className="block h-full rounded-sm bg-nhan-strong transition-[width] duration-400" style={{ width: `${(daNho.size / Math.max(1, ds.length)) * 100}%` }} />
                </div>
                {the !== null ? (
                    <>
                        <button
                            key={khoa(the, nay ?? 0)}
                            type="button"
                            aria-pressed={lat}
                            onClick={() => datLat((x) => !x)}
                            className="lb-doi mt-3 flex min-h-80 w-full flex-1 flex-col overflow-hidden rounded-lg border border-line bg-sheet text-center shadow-sheet transition-shadow duration-200 hover:shadow-raised"
                        >
                            {anh?.(the, lat)}
                            <span className="flex w-full flex-1 flex-col items-center justify-center px-5 py-5">
                                {matTruoc(the)}
                                {lat ? (
                                    <span className="lb-reveal block w-full">
                                        <span aria-hidden="true" className="mx-auto my-3.5 block h-0.5 w-10 rounded-pill bg-line" />
                                        {matSau(the)}
                                    </span>
                                ) : (
                                    <span className="mt-3 block text-label text-ink-2">{t('hocBai.chamDeXem')}</span>
                                )}
                            </span>
                        </button>
                        <div className="mt-3 grid grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)] gap-2 [&>span>button]:min-h-13">
                            {nghe(the)}
                            {lat ? (
                                <>
                                    <button type="button" onClick={() => traLoi(false)} className={`${NUT_THE} border border-line-strong bg-sheet hover:bg-sunken`}>
                                        {t('hocBai.chuaNho')}
                                    </button>
                                    <button type="button" onClick={() => traLoi(true)} className={`${NUT_THE} bg-tim text-on-tim hover:bg-tim-strong`}>
                                        {t('hocBai.nhoRoi')}
                                    </button>
                                </>
                            ) : (
                                <button type="button" onClick={() => datLat(true)} className={`${NUT_THE} col-span-2 bg-tim text-on-tim hover:bg-tim-strong`}>
                                    {t('hocBai.hienNghia')}
                                </button>
                            )}
                        </div>
                        {dongPhu && <p className="mt-2 text-center text-label text-ink-2">{dongPhu(the)}</p>}
                    </>
                ) : (
                    <div className="lb-doi mt-3 grid min-h-60 flex-1 place-content-center justify-items-center rounded-lg bg-gp-meo-nen p-6 text-center">
                        <span aria-hidden="true" className="lb-bat grid size-14 place-items-center rounded-lg bg-sheet text-success-ink">
                            <Check size={30} strokeWidth={3} />
                        </span>
                        <p className="mt-3 font-display text-title font-bold">{t('hocBai.hetThe', { n: so(ds.length) })}</p>
                        {hetThem}
                        <button type="button" onClick={xemLai} className={`${NUT_THE} mt-4 border border-line-strong bg-sheet hover:bg-sunken`}>
                            <RotateCcw size={18} aria-hidden="true" />
                            {t('hocBai.xemLai')}
                        </button>
                    </div>
                )}
            </div>
            {rong ? (
                <div className="-m-1 min-h-0 overflow-y-auto overscroll-contain p-1">{cacO}</div>
            ) : (
                <div>
                    <button type="button" aria-expanded={moO} onClick={() => datMoO((x) => !x)} className={`${NUT_THE} w-full border border-line-strong bg-sheet hover:bg-sunken`}>
                        {t('hocBai.xemBang')}
                    </button>
                    {moO && <div className="lb-doi mt-3">{cacO}</div>}
                </div>
            )}
        </div>
    );
}

function TuBang({ de, nho = false }: { de: string; nho?: boolean }) {
    const { mao, con } = maoTu(de);
    return (
        <span lang="de" className={nho ? undefined : 'block text-study-word font-bold break-words lg:text-[clamp(2.25rem,3.2vw,3.5rem)] lg:leading-tight'}>
            {mao && <span className={MAU_MAO[mao]}>{mao} </span>}
            <ChuMd chu={con} />
        </span>
    );
}
