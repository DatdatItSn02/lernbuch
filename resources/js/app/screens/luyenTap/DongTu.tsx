// Bảng động từ theo Lernbuch (viewVerbs): tìm nguyên mẫu hoặc nghĩa, lọc cấp, động từ tách; mỗi trang 80 động từ; bấm một động từ để
// xem câu ví dụ, ghi chú, mẫu giới từ và bảng chia. Đợt 27i: mở sẵn trình độ đang học, tìm thì tìm trong mọi cấp; mỗi dạng một màu
// nền suốt cột, tiền tố của động từ tách có màu ở mọi dạng; điện thoại xem đủ ba dạng mà không phải kéo ngang.
import { ChevronDown, PencilLine } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { CacTieng } from '../../components/KhoiNguPhap';
import { KhungXuong, Xuong } from '../../components/KhungXuong';
import { LinkThe } from '../../components/LinkThe';
import { NutBaoLoi } from '../../components/NutBaoLoi';
import { DongViDu, KhungViDu } from '../../components/nguPhap/DongViDu';
import { KhungVua } from '../../components/nguPhap/KhungVua';
import { LoiTai } from '../../components/TaiNoiDung';
import { ChonCapXem } from '../../components/thuVien/ChonCapXem';
import { DauThuVien } from '../../components/thuVien/DauThuVien';
import { OTim } from '../../components/thuVien/OTim';
import { KHUNG_THU_VIEN } from '../../components/thuVien/TrangThuVien';
import { api, LoiApi } from '../../lib/api';
import type { DongTuBang as DongTuApi } from '../../lib/baiTap';
import { docCapXem, MOI_CAP, soCuaCap, type DangHoc } from '../../lib/capXem';
import { tachTienTo } from '../../lib/dongTu';
import { dichCau } from '../../lib/luyen';
import { TEN_CAP, truyVan, type PhanTrang } from '../../lib/noiDung';
import { rung } from '../../lib/rung';
import { tiengDich } from '../../lib/soanMd';
import { useTitle } from '../../lib/useTitle';
import { useStore } from '../../state/store';
import { so, t } from '../../i18n';
import { LOP_CHIP } from './chung';

const CHO_TIM_MS = 220;
const NGOI = ['ich', 'du', 'er / sie / es', 'wir', 'ihr', 'sie / Sie'];

/** open: cấp máy chủ mở sẵn (trình độ đang học), null là mọi cấp. levels: số động từ của từng cấp có động từ. */
type Meta = PhanTrang & { open?: number | null; current?: DangHoc | null; levels?: { level: number; total: number }[] };
type Tai = { data: DongTuApi[]; meta: Meta };

/** Điện thoại: động từ và nghĩa ở hàng trên, ba dạng ở hàng dưới. Từ 56rem: một hàng năm cột. */
const LUOI = 'grid grid-cols-20 gap-x-1 gap-y-2 min-[56rem]:grid-cols-[minmax(0,11.5rem)_minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.35fr)] min-[56rem]:gap-x-2';
const O_DAU = 'col-span-9 min-[56rem]:col-span-1';
const O_NGHIA = 'col-span-11 min-[56rem]:col-span-1';
/** Ba dạng: chỗ trên lưới và màu nền suốt cột. Tên có gạch nối mềm để màn rất hẹp xuống hàng đúng chỗ. */
const DANG = [
    { khoa: 'form_er', ten: 'er / sie / es', lop: 'col-span-6 min-[56rem]:col-span-1 bg-sunken' },
    { khoa: 'preterite', ten: 'Präte\u00ADritum', lop: 'col-span-6 min-[56rem]:col-span-1 bg-gp-nho-nen' },
    { khoa: 'perfect', ten: 'Perfekt', lop: 'col-span-8 min-[56rem]:col-span-1 bg-gp-meo-nen' },
] as const;

export function DongTuBang() {
    useTitle(t('nguPhap.bangDongTu'));
    const [params, setParams] = useSearchParams();
    const { state } = useLocation();
    const q = (params.get('q') ?? '').trim();
    const hoi = docCapXem(params.get('cap'));
    const tach = params.get('tach') === '1';
    const [chu, setChu] = useState(q);
    const [trang, setTrang] = useState<Tai | null>(null);
    const [loi, setLoi] = useState<LoiApi | null>(null);
    const [loiThem, setLoiThem] = useState<LoiApi | null>(null);
    const [lan, setLan] = useState(0);
    const [dangThem, setDangThem] = useState(false);
    const [mo, setMo] = useState<string | null>(null);
    // Tìm thì tìm trong mọi cấp; chưa chọn cấp thì máy chủ mở trình độ đang học
    const capGui = q || hoi === '' ? null : hoi === null ? 'dang-hoc' : soCuaCap(hoi);
    const loc = truyVan({ q, cap: capGui, tach: tach ? 1 : null });

    const meta = trang?.meta;
    const san = meta?.open ? TEN_CAP[meta.open] : '';
    const cap = hoi ?? san;
    const cacCap = (meta?.levels ?? []).map((x) => TEN_CAP[x.level]);

    const doi = (moi: { q?: string; cap?: string; tach?: boolean }) => {
        const c = moi.cap ?? hoi;
        const p = { q: moi.q ?? q, cap: c === null || c === san ? null : c || MOI_CAP, tach: (moi.tach ?? tach) ? 1 : null };
        setParams(new URLSearchParams(truyVan(p).slice(1)), { replace: true, state });
    };

    useEffect(() => {
        if (chu.trim() === q) return;
        const hen = window.setTimeout(() => doi({ q: chu.trim() }), CHO_TIM_MS);
        return () => window.clearTimeout(hen);
        // chỉ chạy lại khi chữ gõ đổi
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [chu]);

    useEffect(() => {
        let bo = false;
        api.lay<Tai>(`/dong-tu${loc}`).then(
            (r) => {
                if (bo) return;
                setTrang(r);
                setLoi(null);
            },
            (e: unknown) => {
                if (bo) return;
                setTrang(null);
                setLoi(e instanceof LoiApi ? e : new LoiApi(0, 'mat_mang'));
            },
        );
        return () => {
            bo = true;
        };
    }, [loc, lan]);

    const hienThem = async () => {
        if (!trang) return;
        setDangThem(true);
        setLoiThem(null);
        try {
            const r = await api.lay<Tai>(`/dong-tu${truyVan({ q, cap: capGui, tach: tach ? 1 : null, trang: trang.meta.page + 1 })}`);
            setTrang((cu) => (cu ? { data: [...cu.data, ...r.data], meta: r.meta } : cu));
        } catch (e) {
            setLoiThem(e instanceof LoiApi ? e : new LoiApi(0, 'mat_mang'));
        } finally {
            setDangThem(false);
        }
    };

    const conLai = trang ? trang.meta.total - trang.data.length : 0;
    const dem = trang && t('dongTu.soDongTu', { n: so(trang.meta.total) });

    return (
        <div className={KHUNG_THU_VIEN}>
            <DauThuVien ten={t('nguPhap.bangDongTu')} ve="/ngu-phap" tenVe={t('khung.nguPhap')}>
                <OTim nhan={t('dongTu.tim')} value={chu} onChange={setChu} className="hidden w-72 min-[56rem]:block" />
                <ChonCapXem
                    cac={cacCap}
                    cap={cap}
                    onChon={(c) => {
                        rung('chon');
                        doi({ cap: c });
                    }}
                    dangHoc={meta?.current?.level}
                    dem={(c) => t('dongTu.soDongTu', { n: so(meta?.levels?.find((x) => x.level === soCuaCap(c))?.total ?? 0) })}
                    an={q !== ''}
                />
            </DauThuVien>
            <OTim nhan={t('dongTu.tim')} value={chu} onChange={setChu} className="mt-2 min-[56rem]:hidden" />
            <div className="mt-3 flex flex-wrap items-center gap-2 min-[56rem]:mt-4">
                <Link
                    to={`/bai-tap/chia-dong-tu${truyVan({ cap: cap === '' ? MOI_CAP : soCuaCap(cap), tach: tach ? 1 : null })}`}
                    className="inline-flex min-h-11 items-center gap-2 rounded-md bg-nhan px-4 font-bold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong"
                >
                    <PencilLine size={18} aria-hidden="true" className="shrink-0" />
                    {t('dongTu.luyenChia')}
                </Link>
                <button type="button" aria-pressed={tach} onClick={() => doi({ tach: !tach })} className={`${LOP_CHIP(tach)} min-h-11 leading-tight`}>
                    {t('dongTu.dongTuTach')}
                </button>
                {/* Điện thoại: số động từ chỉ hiện khi đang tìm hay lọc, lúc đó người học mới cần biết còn bao nhiêu */}
                {dem && (
                    <p role="status" className={`text-label font-semibold text-ink-2 tabular-nums md:ml-auto ${q || tach ? 'max-md:mt-1 max-md:basis-full' : 'max-md:sr-only'}`}>
                        {dem}
                    </p>
                )}
            </div>

            {!trang ? (
                loi ? (
                    <LoiTai loi={loi} taiLai={() => setLan((n) => n + 1)} />
                ) : (
                    <XuongBang />
                )
            ) : trang.data.length === 0 ? (
                <p className="mt-6 text-ink-2">{loc ? t('dongTu.khongCo') : t('dongTu.chuaCo')}</p>
            ) : (
                <>
                    <Bang ds={trang.data} mo={mo} onMo={setMo} hienCap={q !== '' || cap === ''} />
                    {loiThem && <LoiTai loi={loiThem} taiLai={() => void hienThem()} />}
                    {conLai > 0 && (
                        <button
                            type="button"
                            onClick={() => void hienThem()}
                            disabled={dangThem}
                            className="mt-3 flex min-h-12 w-full items-center justify-center rounded-md border-[1.5px] border-line-strong px-4 font-bold transition-colors duration-200 hover:bg-sunken disabled:opacity-60"
                        >
                            {t('dongTu.hienThem', { n: so(conLai) })}
                        </button>
                    )}
                </>
            )}
        </div>
    );
}

/** role ghi rõ vì các hàng xếp bằng lưới (display: grid làm một số trình duyệt quên đây là bảng). */
function Bang({ ds, mo, onMo, hienCap }: { ds: DongTuApi[]; mo: string | null; onMo: (tu: string | null) => void; hienCap: boolean }) {
    return (
        <table role="table" className="mt-3 block">
            <caption className="sr-only">{t('nguPhap.bangDongTu')}</caption>
            <thead role="rowgroup" className="sticky top-14 z-10 block bg-paper py-1.5 md:top-16">
                <tr role="row" className={`${LUOI} px-2.5 min-[56rem]:pr-10`}>
                    <th role="columnheader" scope="col" className="self-center text-left text-label font-bold text-ink-2 max-[56rem]:sr-only">
                        {t('dongTu.cotNguyenMau')}
                    </th>
                    <th role="columnheader" scope="col" className="self-center text-left text-label font-bold text-ink-2 max-[56rem]:sr-only">
                        {t('dongTu.cotNghia')}
                    </th>
                    {DANG.map((d) => (
                        <th key={d.khoa} role="columnheader" scope="col" lang="de" className={`${d.lop} rounded-sm px-2 py-1.5 text-left text-label leading-tight font-bold hyphens-auto max-[24rem]:px-1.5`}>
                            {d.ten}
                        </th>
                    ))}
                </tr>
            </thead>
            {ds.map((v) => (
                <DongDongTu key={v.infinitive} v={v} mo={mo === v.infinitive} onMo={() => onMo(mo === v.infinitive ? null : v.infinitive)} hienCap={hienCap} />
            ))}
        </table>
    );
}

function DongDongTu({ v, mo, onMo, hienCap }: { v: DongTuApi; mo: boolean; onMo: () => void; hienCap: boolean }) {
    const { settings } = useStore();
    const id = useId();
    const moDuoc = !!v.conjugation || !!v.form_du || !!v.example || !!v.note || (v.patterns ?? []).length > 0;
    const tienTo = v.is_separable ? (v.prefix ?? null) : null;
    const ten = (
        <>
            <ChuTach chu={v.infinitive} tienTo={tienTo} />
            {hienCap && v.level && <span className="ml-1.5 inline-block rounded-sm bg-tim-tint px-1.5 text-label font-bold tabular-nums">{v.level}</span>}
            {tienTo && <span className="sr-only">, {t('dongTu.tach')}</span>}
        </>
    );
    return (
        <tbody role="rowgroup" className="mt-1.5 block rounded-md border border-line bg-sheet transition-colors duration-200 hover:border-line-strong">
            <tr role="row" className={`${LUOI} relative px-2.5 pt-2 pb-2.5 min-[56rem]:min-h-13 min-[56rem]:items-center min-[56rem]:py-1.5 min-[56rem]:pr-10 ${mo ? '' : 'rounded-md has-[button:active]:bg-sunken'}`}>
                <th role="rowheader" scope="row" className={`${O_DAU} text-left leading-tight font-bold break-words hyphens-auto`}>
                    {moDuoc ? (
                        <button type="button" aria-expanded={mo} aria-controls={mo ? id : undefined} onClick={onMo} className="lb-yen block w-full text-left after:absolute after:inset-0 after:content-['']">
                            {ten}
                        </button>
                    ) : (
                        ten
                    )}
                    {moDuoc && (
                        <ChevronDown size={18} aria-hidden="true" className={`absolute top-2.5 right-2.5 text-ink-2 transition-transform duration-200 min-[56rem]:top-1/2 min-[56rem]:-mt-[9px] motion-reduce:transition-none ${mo ? 'rotate-180' : ''}`} />
                    )}
                </th>
                <td role="cell" className={`${O_NGHIA} pr-6 leading-tight min-[56rem]:pr-0`}>
                    <CacTieng o={v.meanings} langs={settings.langs} />
                </td>
                {DANG.map((d) => (
                    <td key={d.khoa} role="cell" className={`${d.lop} flex min-h-9 items-center rounded-sm px-2 py-1 leading-tight font-semibold break-words hyphens-auto max-[24rem]:px-1.5 max-[24rem]:text-label`}>
                        <span className="min-w-0">
                            <ChuTach chu={v[d.khoa]} tienTo={tienTo} />
                        </span>
                    </td>
                ))}
            </tr>
            {mo && (
                <tr role="row" id={id} className="block border-t border-line">
                    <td role="cell" colSpan={5} className="lb-doi block px-3 pt-3 pb-2 min-[56rem]:px-4">
                        <ChiTiet v={v} tienTo={tienTo} />
                    </td>
                </tr>
            )}
        </tbody>
    );
}

/** Chữ tiếng Đức, tiền tố của động từ tách có màu: ab|bauen, baut ab, hat ab|gebaut. Không có chữ thì một gạch. */
function ChuTach({ chu, tienTo }: { chu: string | null; tienTo: string | null }) {
    if (!chu) return <span aria-hidden="true">–</span>;
    return (
        <span lang="de">
            {tachTienTo(chu, tienTo).map((m, i) =>
                m.tienTo ? (
                    <span key={i} data-tien-to className="font-extrabold text-gp-verb">
                        {m.chu}
                    </span>
                ) : (
                    m.chu
                ),
            )}
        </span>
    );
}

/** Phần mở ra: câu ví dụ, dạng du, mẫu giới từ, ghi chú, bảng chia, rồi thẻ từ và báo lỗi. */
function ChiTiet({ v, tienTo }: { v: DongTuApi; tienTo: string | null }) {
    const c = v.conjugation;
    const mau = v.patterns ?? [];
    const viDu = v.example ?? (c?.example ? { de: c.example, en: null } : null);
    const { langs } = useStore().settings;
    const banDich = viDu ? dichCau({ translations: { ...(viDu.en ? { en: viDu.en } : {}), ...('vi' in viDu && viDu.vi ? { vi: viDu.vi } : {}) } }, langs) : null;
    const imp = (c?.imp ?? []).filter(Boolean);
    return (
        <div data-them-dong-tu className="grid gap-3">
            {viDu && (
                <KhungViDu>
                    <DongViDu chu={viDu.de} phu={banDich ? <span lang={banDich.tieng}>{banDich.chu}</span> : undefined}>
                        {viDu.de}
                    </DongViDu>
                </KhungViDu>
            )}
            {!c && v.form_du && (
                <p lang="de">
                    {`${NGOI[1]} `}
                    <b>
                        <ChuTach chu={v.form_du} tienTo={tienTo} />
                    </b>
                </p>
            )}
            {mau.length > 0 && (
                <ul aria-label={t('dongTu.mau')} className="grid gap-1.5">
                    {mau.map((m, i) => (
                        <li key={i} className="rounded-sm bg-gp-verb-nen px-3 py-2">
                            <b lang="de" className="text-gp-verb">
                                {m.pattern}
                            </b>
                            {m.meaning && <span lang={tiengDich(m.meaning)}>{` · ${m.meaning}`}</span>}
                            {m.example && (
                                <span lang="de" className="block">
                                    {m.example}
                                </span>
                            )}
                        </li>
                    ))}
                </ul>
            )}
            {v.note && (
                <p lang={tiengDich(v.note)} className="text-ink-2">
                    {v.note}
                </p>
            )}
            {c && (
                <KhungVua>
                    <table className="w-full border-collapse text-left" lang="de">
                        <caption className="sr-only">{t('dongTu.bangChia', { tu: v.infinitive })}</caption>
                        <thead>
                            <tr className="text-label">
                                <td className="px-3 py-2" />
                                {(
                                    [
                                        ['thiPres', 'bg-sunken'],
                                        ['thiPrat', 'bg-gp-nho-nen'],
                                        ['thiPerf', 'bg-gp-meo-nen'],
                                    ] as const
                                ).map(([k, nen]) => (
                                    <th key={k} scope="col" className={`py-2 font-bold ${nen}`}>
                                        {t(`dongTu.${k}`)}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {NGOI.map((ngoi, i) => (
                                <tr key={ngoi} className="border-t border-line">
                                    <th scope="row" className="py-1.5 font-normal text-ink-2">
                                        {ngoi}
                                    </th>
                                    <td data-nhan={t('dongTu.thiPres')} className="py-1.5 font-semibold">{c.pres?.[i]}</td>
                                    <td data-nhan={t('dongTu.thiPrat')} className="py-1.5 font-semibold">{c.prat?.[i]}</td>
                                    <td data-nhan={t('dongTu.thiPerf')} className="py-1.5 font-semibold">{c.perf?.[i]}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </KhungVua>
            )}
            {imp.length > 0 && (
                <p>
                    <span className="font-bold">{`${t('dongTu.imperativ')}: `}</span>
                    <span lang="de">{imp.join(' · ')}</span>
                </p>
            )}
            {(c?.more ?? []).map((x, i) => (
                <p key={i} lang="de">
                    {x}
                </p>
            ))}
            <div className="flex flex-wrap items-center gap-x-4">
                {v.card_id !== null && (
                    <LinkThe id={v.card_id} className="inline-flex min-h-11 items-center font-bold underline underline-offset-4 hover:decoration-2">
                        {t('dongTu.xemThe')}
                    </LinkThe>
                )}
                {v.id !== undefined && <NutBaoLoi loai="verb" ma={v.id} nhan={t('hoTro.baoLoiTu', { tu: v.infinitive })} />}
            </div>
        </div>
    );
}

function XuongBang() {
    return (
        <KhungXuong className="mt-3">
            <div className="grid gap-1.5">
                <Xuong className="h-9" />
                {[0, 1, 2, 3, 4, 5].map((i) => (
                    <Xuong key={i} className="h-23 min-[56rem]:h-13" />
                ))}
            </div>
        </KhungXuong>
    );
}
