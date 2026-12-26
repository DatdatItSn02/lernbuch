import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { AudioButton } from '../../../components/AudioButton';
import { DangTai } from '../../../components/TaiNoiDung';
import { ChuMd, VanBanMd } from '../../../components/VanBanMd';
import { kemVe } from '../../../lib/duongVe';
import { chuDoc, maoTu, type TuCuaBai } from '../../../lib/hocBai';
import type { TheCuaBai } from '../../../lib/khoaHoc';
import { tiengDich } from '../../../lib/soanMd';
import { useApi } from '../../../lib/useApi';
import { so, t } from '../../../i18n';
import { LOP_NUT_PHU } from '../../luyenTap/chung';
import { BuocTheTu } from './BuocTheTu';

const MAU_MAO = { der: 'text-der', die: 'text-die', das: 'text-das' } as const;

type Chung = {
    body: string;
    topic?: { slug: string; name: string };
    /** Đường của bước này, để nút quay lại của trang chủ đề về đúng đây. */
    ve: string;
};

/**
 * Bước từ vựng. Lộ trình học đợt 3b: khối có chủ đề thì dùng thẻ thật của bài (chấm thẻ chưa học vào hàng ôn);
 * không có chủ đề, API lỗi hay chủ đề chưa có thẻ thì lật thẻ từ bảng như đợt 2 (không ghi gì).
 */
export function BuocTuVung({
    tuVung,
    body,
    topic,
    chuong,
    phan,
    daCham,
    onCham,
    ve,
}: Chung & {
    tuVung: { tu: TuCuaBai[] };
    chuong: string;
    phan: string;
    daCham: ReadonlySet<number>;
    onCham: (id: number) => void;
}) {
    if (!topic) return <TheTuBang tu={tuVung.tu} body={body} ve={ve} />;
    return <TheTheoChuDe tu={tuVung.tu} body={body} topic={topic} chuong={chuong} phan={phan} daCham={daCham} onCham={onCham} ve={ve} />;
}

function TheTheoChuDe({
    tu,
    chuong,
    phan,
    daCham,
    onCham,
    ...chung
}: Chung & { tu: TuCuaBai[]; chuong: string; phan: string; daCham: ReadonlySet<number>; onCham: (id: number) => void }) {
    const { duLieu, loi } = useApi<TheCuaBai>(`/khoa-hoc/${chuong}/${phan}/the`);
    if (!duLieu && !loi) return <DangTai />;
    const cards = duLieu?.data.cards ?? [];
    if (cards.length === 0) return <TheTuBang tu={tu} {...chung} />;
    return <BuocTheTu cards={cards} daCham={daCham} onCham={onCham} {...chung} />;
}

/** Chế độ bảng (đợt 2): thẻ lật từng từ của bảng, "Chưa nhớ" đưa thẻ về cuối hàng, "Nhớ rồi" tăng đếm (chỉ trên màn). */
function TheTuBang({ tu, body, topic, ve }: Chung & { tu: TuCuaBai[] }) {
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
            body={body}
            topic={topic}
            ve={ve}
        />
    );
}

/**
 * Hàng thẻ lật dùng chung cho hai chế độ: đếm "Thẻ i trên n", "Đã nhớ k", hết thẻ thì "Xem lại từ đầu", bảng từ trong details.
 * onTraLoi gọi trước khi thẻ rời hàng; dongPhu là dòng nhỏ dưới hàng đếm theo thẻ đang hiện.
 */
export function HangThe<T>({
    ds,
    khoa,
    matTruoc,
    matSau,
    nghe,
    dongPhu,
    onTraLoi,
    hetThem,
    body,
    topic,
    ve,
}: Chung & {
    ds: T[];
    khoa: (x: T, i: number) => number;
    matTruoc: (x: T) => ReactNode;
    matSau: (x: T) => ReactNode;
    nghe: (x: T) => ReactNode;
    dongPhu?: (x: T) => ReactNode;
    onTraLoi?: (x: T, nho: boolean, lucHien: number) => void;
    hetThem?: ReactNode;
}) {
    const dau = () => ds.map((_, i) => i);
    const [hang, datHang] = useState<number[]>(dau);
    const [daTraLoi, datDaTraLoi] = useState(0);
    const [daNho, datDaNho] = useState(0);
    const [lat, datLat] = useState(false);
    // Lúc thẻ đang hiện bắt đầu hiện (để tính thời gian một lượt chấm)
    const [lucHien, datLucHien] = useState(() => Date.now());
    const the = hang.length > 0 ? ds[hang[0]] : null;

    const traLoi = (nho: boolean) => {
        if (the !== null) onTraLoi?.(the, nho, lucHien);
        datHang((h) => (nho ? h.slice(1) : [...h.slice(1), h[0]]));
        datDaTraLoi((n) => n + 1);
        if (nho) datDaNho((n) => n + 1);
        datLat(false);
        datLucHien(Date.now());
    };
    const xemLai = () => {
        datHang(dau());
        datDaTraLoi(0);
        datDaNho(0);
        datLat(false);
        datLucHien(Date.now());
    };

    return (
        <div>
            <div className="flex justify-between gap-3 text-label font-semibold text-ink-2">
                <span>{the !== null ? t('hocBai.theThu', { i: so(daTraLoi + 1), n: so(daTraLoi + hang.length) }) : '\u00a0'}</span>
                <span>{t('hocBai.daNho', { k: so(daNho) })}</span>
            </div>
            {the !== null ? (
                <>
                    {dongPhu && <p className="mt-1 text-label text-ink-2">{dongPhu(the)}</p>}
                    <button
                        key={khoa(the, hang[0])}
                        type="button"
                        aria-pressed={lat}
                        onClick={() => datLat((x) => !x)}
                        className="mt-2 flex min-h-60 w-full flex-col items-center justify-center rounded-lg border border-line bg-sheet p-6 text-center shadow-sheet"
                    >
                        {matTruoc(the)}
                        {lat ? (
                            <>
                                <span aria-hidden="true" className="my-4 block h-0.5 w-10 rounded-pill bg-line" />
                                {matSau(the)}
                            </>
                        ) : (
                            <span className="mt-4 block text-label text-ink-2">{t('hocBai.chamDeXem')}</span>
                        )}
                    </button>
                    <div className="mt-3 flex flex-wrap items-center justify-center gap-2">{nghe(the)}</div>
                    {lat && (
                        <div className="mt-3 grid grid-cols-2 gap-2">
                            <button type="button" onClick={() => traLoi(false)} className={LOP_NUT_PHU}>
                                {t('hocBai.chuaNho')}
                            </button>
                            <button type="button" onClick={() => traLoi(true)} className={LOP_NUT_PHU}>
                                {t('hocBai.nhoRoi')}
                            </button>
                        </div>
                    )}
                </>
            ) : (
                <div className="mt-2 rounded-lg border border-line bg-sheet p-6 text-center">
                    <p className="font-semibold">{t('hocBai.hetThe', { n: so(ds.length) })}</p>
                    {hetThem}
                    <button type="button" onClick={xemLai} className={`${LOP_NUT_PHU} mt-3`}>
                        {t('hocBai.xemLai')}
                    </button>
                </div>
            )}
            <details className="mt-6">
                <summary className="min-h-11 cursor-pointer py-2 font-semibold">{t('hocBai.xemBang')}</summary>
                <VanBanMd chu={body} lang="de" className="mt-2" />
            </details>
            {topic && (
                <Link
                    to={kemVe(`/chu-de/${encodeURIComponent(topic.slug)}`, ve)}
                    state={{ tu: ve }}
                    className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2"
                >
                    {t('khoaHoc.hocTuCuaBai')}
                </Link>
            )}
        </div>
    );
}

function TuBang({ de }: { de: string }) {
    const { mao, con } = maoTu(de);
    return (
        <span lang="de" className="block text-study-word font-bold break-words">
            {mao && <span className={MAU_MAO[mao]}>{mao} </span>}
            <ChuMd chu={con} />
        </span>
    );
}
