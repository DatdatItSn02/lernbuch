// Giao diện L, đợt 27g (docs/viec-giao-dien-l-dot-27.md mục 7.1; bản mẫu design/mau/dot-27/chu-de.html): trang Chủ đề mỗi lúc chỉ hiện
// một chương, mở sẵn chương đang học. Trình độ khác, nhóm khác, chương khác đều cách một cử chỉ.
import { Check, ChevronLeft, ChevronRight, ListChecks, Shapes } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { biaChuDeVua } from '../lib/bia';
import { capCuaNhom, chuDeTiep, demMuc, moSan, mucMacDinh, nhanMuc, timMuc } from '../lib/cayChuDe';
import { demThe, tachTen, truyVan, type CayChuDe, type NhomChuDe } from '../lib/noiDung';
import { rung } from '../lib/rung';
import { so, t } from '../i18n';
import { BiaLon } from './chuDe/BiaLon';
import { DaiChuong } from './chuDe/DaiChuong';
import { DanhSachChuong } from './chuDe/DanhSachChuong';
import { DongChuDe } from './chuDe/DongChuDe';
import { KhungXuong, Xuong } from './KhungXuong';
import { Phieu, useDongPhieu } from './Phieu';
import { NutCap, PhieuTrinhDo } from './PhieuTrinhDo';
import { TaiVeMay } from './TaiVeMay';
import { ThanhDoan } from './ThanhDoan';

/** Ngừng đổi chương chừng này thì mới ghi lên địa chỉ (Safari giới hạn số lần đổi địa chỉ, mà vuốt nhanh thì qua nhiều chương). */
export const CHO_GHI_DUONG_MS = 250;
/** Nhiều chủ đề hơn chừng này thì dòng thấp lại, và máy tính xếp hai cột. */
const NHIEU = 6;

const HANG_DAU = 'flex min-h-11 items-center justify-between gap-2.5';
const HAI_COT = 'min-[56rem]:mt-4.5 min-[56rem]:grid min-[56rem]:grid-cols-[22.5rem_minmax(0,1fr)] min-[56rem]:items-start min-[56rem]:gap-9';

/** dau: phần bên trái của hàng đầu (công tắc Từ vựng | Giao tiếp). */
export function CayChuDeView({ cay, dau }: { cay: CayChuDe; dau?: ReactNode }) {
    const [params, setParams] = useSearchParams();
    const { state } = useLocation();
    const [moPhieu, setMoPhieu] = useState(false);
    const nut = useRef<HTMLButtonElement>(null);

    const san = moSan(cay);
    const theoDuong = timMuc(cay, params.get('muc'));
    const nhom = theoDuong?.nhom ?? cay.groups.find((g) => g.slug === params.get('nhom')) ?? san?.nhom;
    if (!nhom || !san) return <div className={HANG_DAU}>{dau}</div>;
    const viTri = theoDuong?.i ?? (nhom === san.nhom ? san.i : mucMacDinh(nhom));

    const chonNhom = (g: NhomChuDe) => {
        rung('chon');
        // Về nhóm mở sẵn thì bỏ tham số: lần sau vào lại vẫn theo lộ trình
        setParams(g === san.nhom ? {} : { nhom: g.slug }, { replace: true, state });
    };
    const theoCap = cay.groups.filter((g) => capCuaNhom(g) !== null);
    const theoChuDe = cay.groups.filter((g) => capCuaNhom(g) === null);
    const cap = capCuaNhom(nhom);
    const tenNhom = tachTen(nhom.name, '·')[0];

    return (
        <>
            {(dau || cay.groups.length > 1) && (
                <div className={HANG_DAU}>
                    {dau ?? <span />}
                    {cay.groups.length > 1 && (
                        <NutCap ref={nut} onClick={() => setMoPhieu(true)} aria-label={t('chuDeL.doiNhom', { ten: tenNhom })} className="min-w-0 bg-sheet">
                            {/* Tên nhóm dài không đủ chỗ ở máy hẹp thì chỉ còn hình; tên vẫn là tên đọc của nút */}
                            {cap === null && <Shapes size={18} aria-hidden="true" className="hidden shrink-0 max-[24rem]:block" />}
                            <span lang={cap === null ? 'de' : undefined} className={cap === null ? 'truncate max-[24rem]:hidden' : ''}>
                                {tenNhom}
                            </span>
                        </NutCap>
                    )}
                </div>
            )}
            <MotNhom key={nhom.slug} nhom={nhom} viTri={viTri} bo={cay.collection.code} />
            {moPhieu && (
                <PhieuTrinhDo
                    tieuDe={t(theoCap.length > 0 ? 'chuDeL.trinhDo' : 'chuDeL.nhom')}
                    cac={theoCap.map((g) => {
                        const khoa = g.parents.every((p) => p.topics.every((cd) => cd.locked));
                        return { cap: capCuaNhom(g) ?? 0, khoa, phu: g.slug === cay.current?.group ? t('khoaHoc.dangHocCap') : khoa ? 'Premium' : demThe(cay.collection.code, g.card_count) };
                    })}
                    chon={cap}
                    onChon={(c) => {
                        const g = theoCap.find((x) => capCuaNhom(x) === c);
                        if (g) chonNhom(g);
                    }}
                    onDong={() => setMoPhieu(false)}
                    nut={nut}
                >
                    {theoChuDe.length > 0 && <NhomTheoChuDe ds={theoChuDe} nay={nhom} bo={cay.collection.code} coTieuDe={theoCap.length > 0} onChon={chonNhom} />}
                </PhieuTrinhDo>
            )}
        </>
    );
}

/** Các nhóm không theo cấp trong phiếu trình độ ("Wortschatz nach Themen", "Wörter mit Präpositionen"). */
function NhomTheoChuDe({ ds, nay, bo, coTieuDe, onChon }: { ds: NhomChuDe[]; nay: NhomChuDe; bo: string; coTieuDe: boolean; onChon: (g: NhomChuDe) => void }) {
    const dong = useDongPhieu();
    return (
        <>
            {coTieuDe && <h3 className="mt-5 text-label font-semibold text-ink-2">{t('chuDeL.theoChuDe')}</h3>}
            <ul className={`-mx-2 grid gap-1 ${coTieuDe ? 'mt-1' : ''}`}>
                {ds.map((g) => {
                    const [ten, sau] = tachTen(g.name, '·');
                    const chon = g === nay;
                    return (
                        <li key={g.slug}>
                            <button
                                type="button"
                                aria-pressed={chon}
                                onClick={() => {
                                    onChon(g);
                                    dong();
                                }}
                                className={`lb-hang flex min-h-13 w-full items-center gap-3 rounded-md px-3 text-left font-bold ${chon ? 'bg-tim-tint' : 'hover:bg-sunken'}`}
                            >
                                <span lang={sau ? 'de' : undefined} title={sau ?? undefined} className="min-w-0 flex-1 break-words">
                                    {ten}
                                </span>
                                <span className="shrink-0 text-label font-semibold text-ink-2 tabular-nums">{demThe(bo, g.card_count)}</span>
                                {chon && <Check size={20} strokeWidth={2.6} aria-hidden="true" className="shrink-0" />}
                            </button>
                        </li>
                    );
                })}
            </ul>
        </>
    );
}

/** Một nhóm: dải bìa (điện thoại) hay danh sách chương (máy tính), rồi chương đang chọn. viTri: chương theo địa chỉ hay mở sẵn. */
function MotNhom({ nhom, viTri, bo }: { nhom: NhomChuDe; viTri: number; bo: string }) {
    const [params, setParams] = useSearchParams();
    const { pathname, state } = useLocation();
    const [k, setK] = useState(viTri);
    const [doc, setDoc] = useState('');
    const [moDs, setMoDs] = useState(false);
    const nutDs = useRef<HTMLButtonElement>(null);
    // Địa chỉ đổi từ ngoài (nút lùi, bấm lại mục Chủ đề) thì theo địa chỉ; do chính trang này ghi thì thôi
    const [duong, setDuong] = useState({ viTri, ghi: viTri });
    if (duong.viTri !== viTri) {
        setDuong({ viTri, ghi: viTri });
        if (duong.ghi !== viTri) setK(viTri);
    }
    const muc = nhom.parents[k] ?? nhom.parents[0];
    const n = nhom.parents.length;
    const thamSo = { nhom: nhom.slug, muc: muc.slug };
    const tu = pathname + truyVan(thamSo);

    const ghiDuong = () => {
        if (k === viTri || params.get('muc') === muc.slug) return;
        setDuong((cu) => ({ ...cu, ghi: k }));
        setParams(thamSo, { replace: true, state });
    };
    const ghi = useRef(ghiDuong);
    useEffect(() => {
        ghi.current = ghiDuong;
    });
    useEffect(() => {
        const hen = setTimeout(() => ghi.current(), CHO_GHI_DUONG_MS);
        return () => clearTimeout(hen);
    }, [k]);

    const chon = (i: number) => {
        if (i === k || i < 0 || i >= n) return;
        rung('cham');
        setK(i);
        setDoc(tachTen(nhom.parents[i].name, '·')[0]);
    };

    const [ten, sau] = tachTen(muc.name, '·');
    const { daHoc, tong } = demMuc(muc);
    const nhieu = muc.topics.length > NHIEU;
    const laChuong = capCuaNhom(nhom) !== null;
    const laCau = bo === 'comm';
    const tiep = chuDeTiep(muc);
    const nut = 'grid size-11 shrink-0 place-items-center rounded-md text-ink-2 transition-colors duration-200 hover:bg-sunken hover:text-ink disabled:pointer-events-none disabled:opacity-30 min-[56rem]:hidden';

    return (
        <div className={HAI_COT} data-nhom={nhom.slug}>
            {n > 1 && (
                <aside aria-label={t(laChuong ? 'chuDeL.tatCa' : 'chuDeL.tatCaMuc')} data-cuon className="sticky top-20 hidden max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-lg border border-line bg-sheet p-2 shadow-sheet min-[56rem]:block">
                    <DanhSachChuong nhom={nhom} k={k} onChon={chon} laCau={laCau} />
                </aside>
            )}
            {/* Mở một chủ đề khi địa chỉ chưa kịp ghi chương vừa vuốt tới: ghi ngay, để nút lùi về đúng chương này */}
            <section className={`min-w-0 ${n > 1 ? '' : 'min-[56rem]:col-span-2'}`} onClickCapture={(e) => (e.target as Element).closest('a') && ghiDuong()}>
                {n > 1 && <DaiChuong nhom={nhom} k={k} onChon={chon} />}
                <div key={`bia-${muc.slug}`} className={`lb-doi relative aspect-video overflow-hidden rounded-lg shadow-sheet min-[56rem]:aspect-[11/5] min-[56rem]:max-w-[35rem] ${n > 1 ? 'max-[56rem]:hidden' : 'max-[56rem]:mx-auto max-[56rem]:mt-3 max-[56rem]:w-[60vw]'}`}>
                    <BiaLon b={biaChuDeVua(muc.slug)} nhan={nhanMuc(muc.slug, k)} sizes="(min-width: 56rem) 35rem, 100vw" uuTien />
                </div>
                {n > 1 && (
                    <ThanhDoan
                        xong={nhom.parents.map((p) => {
                            const d = demMuc(p);
                            return d.tong > 0 && d.daHoc >= d.tong;
                        })}
                        chon={k}
                        cao="h-[5px]"
                        nhan={t(laChuong ? 'chuDeL.chuongTren' : 'chuDeL.mucTren', { i: so(k + 1), n: so(n) })}
                        className="mt-2 min-[56rem]:mt-4 min-[56rem]:max-w-[35rem]"
                    />
                )}
                <p aria-live="polite" className="sr-only">
                    {doc}
                </p>
                <div key={muc.slug} className={nhieu ? '' : 'min-[56rem]:max-w-[35rem]'}>
                    <div className="lb-doi mt-3.5 flex items-baseline justify-between gap-3">
                        <h2 lang={sau ? 'de' : undefined} title={sau ?? undefined} className="min-w-0 text-headline leading-tight font-bold break-words min-[56rem]:text-[calc(2rem*var(--type-scale))]">
                            {ten}
                        </h2>
                        <span aria-hidden="true" className="shrink-0 text-label font-bold text-ink-2 tabular-nums">
                            {t(laCau ? 'chuDeL.vongCau' : 'chuDeL.vong', { x: so(daHoc), n: so(tong) })}
                        </span>
                        <span className="sr-only">{t(laCau ? 'chuDeL.daHocCauSr' : 'chuDeL.daHocSr', { x: so(daHoc), n: so(tong) })}</span>
                    </div>
                    <ul className={`lb-doi mt-3 grid gap-1.5 [animation-delay:40ms] ${nhieu ? 'md:grid-cols-2' : ''}`}>
                        {muc.topics.map((cd, i) => (
                            <DongChuDe key={cd.slug} cd={cd} chu={muc.topics.length > 26 ? String(i + 1) : String.fromCharCode(65 + i)} tiep={cd === tiep} thap={nhieu} tu={tu} laCau={laCau} />
                        ))}
                    </ul>
                    <div className="lb-doi mt-2 flex flex-wrap items-center justify-end gap-1 [animation-delay:80ms]">
                        {n > 1 && (
                            <>
                                <button
                                    ref={nutDs}
                                    type="button"
                                    aria-haspopup="dialog"
                                    onClick={() => setMoDs(true)}
                                    className="-ml-2 mr-auto inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-label font-bold transition-colors duration-200 hover:bg-sunken min-[56rem]:hidden"
                                >
                                    <ListChecks size={20} aria-hidden="true" />
                                    {t(laChuong ? 'chuDeL.tatCa' : 'chuDeL.tatCaMuc')}
                                </button>
                                <button type="button" disabled={k === 0} onClick={() => chon(k - 1)} aria-label={t(laChuong ? 'chuDeL.truoc' : 'chuDeL.mucTruoc')} className={nut}>
                                    <ChevronLeft size={22} aria-hidden="true" />
                                </button>
                                <button type="button" disabled={k === n - 1} onClick={() => chon(k + 1)} aria-label={t(laChuong ? 'chuDeL.sau' : 'chuDeL.mucSau')} className={nut}>
                                    <ChevronRight size={22} aria-hidden="true" />
                                </button>
                            </>
                        )}
                        <TaiVeMay slugs={muc.topics.map((cd) => cd.slug)} gon />
                    </div>
                </div>
            </section>
            {moDs && (
                <Phieu tieuDe={t(laChuong ? 'chuDeL.tatCa' : 'chuDeL.tatCaMuc')} onDong={() => setMoDs(false)} nut={nutDs}>
                    <TrongPhieu nhom={nhom} k={k} onChon={chon} laCau={laCau} />
                </Phieu>
            )}
        </div>
    );
}

function TrongPhieu({ onChon, ...con }: { nhom: NhomChuDe; k: number; laCau: boolean; onChon: (k: number) => void }) {
    const dong = useDongPhieu();
    return (
        <div className="-mx-3">
            <DanhSachChuong
                {...con}
                onChon={(i) => {
                    onChon(i);
                    dong();
                }}
            />
        </div>
    );
}

/** Khung chờ đúng hình của trang. */
export function XuongCayChuDe({ dau }: { dau?: ReactNode }) {
    return (
        <>
            <div className={HANG_DAU}>
                {dau ?? <span />}
                <Xuong className="h-11 w-17" />
            </div>
            <KhungXuong className={HAI_COT}>
                <div className="hidden min-[56rem]:block">
                    <Xuong className="h-[30rem] rounded-lg" />
                </div>
                <div>
                    <Xuong className="mx-auto mt-3.5 aspect-video w-[60vw] max-w-[23rem] rounded-[16px] min-[56rem]:mx-0 min-[56rem]:mt-0 min-[56rem]:aspect-[11/5] min-[56rem]:w-full min-[56rem]:max-w-[35rem]" />
                    <Xuong className="mt-4 h-1.5 max-w-[35rem]" />
                    <Xuong className="mt-4 h-8 w-48" />
                    {[0, 1, 2].map((i) => (
                        <Xuong key={i} className="mt-2 h-[3.875rem] max-w-[35rem]" />
                    ))}
                </div>
            </KhungXuong>
        </>
    );
}
