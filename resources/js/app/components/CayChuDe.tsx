// Giao diện L, đợt 27g (docs/viec-giao-dien-l-dot-27.md mục 7.1; bản mẫu design/mau/dot-27/chu-de.html): trang Chủ đề mỗi lúc chỉ hiện
// một chương, mở sẵn chương đang học. Trình độ khác, nhóm khác, chương khác đều cách một cử chỉ.
import { Check, ChevronDown, Shapes } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { capCuaNhom, chuDeTiep, moSan, mucMacDinh, mucXem, timMuc } from '../lib/cayChuDe';
import { MAN_RONG, useKhopMan } from '../lib/khopMan';
import { demThe, tachTen, type CayChuDe, type NhomChuDe } from '../lib/noiDung';
import { rung } from '../lib/rung';
import { so, t } from '../i18n';
import { DongChuDe } from './chuDe/DongChuDe';
import { XemChuong, XuongXemChuong } from './chuDe/XemChuong';
import { Xuong } from './KhungXuong';
import { useDongPhieu } from './Phieu';
import { NutCap, PhieuTrinhDo } from './PhieuTrinhDo';
import { TaiVeMay } from './TaiVeMay';

/** Nhiều chủ đề hơn chừng này thì dòng thấp lại, và máy tính xếp hai cột. */
const NHIEU = 6;
/** Nhiều hơn chừng này (28/12, "Alltag und Themen" có 27): máy tính xếp ba cột hết bề ngang; điện thoại hiện trước chừng này dòng. */
const RAT_NHIEU = 12;
const SAN_DIEN_THOAI = 8;

const HANG_DAU = 'flex min-h-11 items-center justify-between gap-2.5';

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

/** Một nhóm: từng chương với các chủ đề nhỏ của nó. viTri: chương theo địa chỉ hay mở sẵn. */
function MotNhom({ nhom, viTri, bo }: { nhom: NhomChuDe; viTri: number; bo: string }) {
    const laCau = bo === 'comm';
    const nhieu = (k: number) => nhom.parents[k].topics.length > NHIEU;
    return (
        <XemChuong
            ds={nhom.parents.map(mucXem)}
            viTri={viTri}
            laChuong={capCuaNhom(nhom) !== null}
            thamSo={(muc) => ({ nhom: nhom.slug, muc })}
            dem={(m) => ({ chu: t(laCau ? 'chuDeL.vongCau' : 'chuDeL.vong', { x: so(m.daHoc), n: so(m.tong) }), doc: t(laCau ? 'chuDeL.daHocCauSr' : 'chuDeL.daHocSr', { x: so(m.daHoc), n: so(m.tong) }) })}
            rong={nhieu}
            day={(k) => nhom.parents[k].topics.length > RAT_NHIEU}
            cuoi={(k) => <TaiVeMay slugs={nhom.parents[k].topics.map((cd) => cd.slug)} gon />}
        >
            {(k, tu) => <CacChuDe key={k} chuong={nhom.parents[k]} tu={tu} laCau={laCau} />}
        </XemChuong>
    );
}

/** Các chủ đề nhỏ của một chương. Rất nhiều thì điện thoại hiện vài dòng đầu (luôn có dòng nên học lúc này) và nút xem hết. */
function CacChuDe({ chuong, tu, laCau }: { chuong: NhomChuDe['parents'][number]; tu: string; laCau: boolean }) {
    const manRong = useKhopMan(MAN_RONG);
    const [het, setHet] = useState(false);
    const { topics } = chuong;
    const n = topics.length;
    const tiep = chuDeTiep(chuong);
    const dau = Math.max(SAN_DIEN_THOAI, topics.findIndex((cd) => cd === tiep) + 3);
    const gap = n > RAT_NHIEU && !manRong && !het && dau < n;
    const cot = n > RAT_NHIEU ? 'md:grid-cols-2 min-[56rem]:grid-cols-3' : n > NHIEU ? 'md:grid-cols-2' : '';
    return (
        <>
            <ul className={`grid gap-1.5 ${cot}`}>
                {(gap ? topics.slice(0, dau) : topics).map((cd, i) => (
                    <DongChuDe key={cd.slug} cd={cd} chu={n > 26 ? String(i + 1) : String.fromCharCode(65 + i)} tiep={cd === tiep} thap={n > NHIEU} gon={n > RAT_NHIEU} tu={tu} laCau={laCau} />
                ))}
            </ul>
            {gap && (
                <button type="button" onClick={() => setHet(true)} className="mt-2 inline-flex min-h-12 w-full items-center justify-center gap-1.5 rounded-md border border-line-strong font-bold transition-colors duration-200 hover:bg-sunken">
                    {t('homNay.xemHet', { n: so(n) })}
                    <ChevronDown size={20} aria-hidden="true" />
                </button>
            )}
        </>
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
            <XuongXemChuong />
        </>
    );
}
