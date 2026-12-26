// Bài tập theo Lernbuch (viewExercises, viewPlural): ô luyện nhanh, bài theo cấp (cấp › chương › bài ngữ pháp › bộ),
// tab Ôn tập (Từ vựng, Ngữ pháp theo chương, chọn cách chấm), trang Số nhiều.
import { ArrowRight, MessageSquareText, PencilLine, RefreshCcw, Shuffle, Table2, Tally5, type LucideIcon } from 'lucide-react';
import { useId, useMemo, useState, type ReactNode } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { DauKhoa } from '../../components/Goi';
import { Choice } from '../../components/Choice';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { ChonCapXem } from '../../components/thuVien/ChonCapXem';
import { DauThuVien } from '../../components/thuVien/DauThuVien';
import { coTabAi } from '../../lib/ai';
import { docCachCham, ghiCachCham, type BoBai, type CachCham, type Chuong, type DanhSachBaiTap } from '../../lib/baiTap';
import { cacCapCo, useCapXem, type DangHoc } from '../../lib/capXem';
import type { KyNang } from '../../lib/deLuyen';
import type { HomNayData } from '../../lib/hoc';
import { tenBai } from '../../lib/nguPhap';
import { truyVan } from '../../lib/noiDung';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { useTaiKhoan } from '../../state/taiKhoan';
import { so, t, type Khoa } from '../../i18n';
import { LOP_CHIP, NutLink, ThanhNho } from './chung';
import { OKyNang, OThiThu } from './OKyNang';

const tenChuong = (c: Chuong) => (c.no === 9 || c.no === 0 ? c.name : t('nguPhap.chuong', { so: c.no, ten: c.name }));

type BaiCua = DanhSachBaiTap['lessons'][number];

const tong = (ds: BoBai[]) => ({ n: ds.reduce((a, s) => a + s.count, 0), done: ds.reduce((a, s) => a + s.done, 0) });

/** Đường làm một bộ: bộ có nhóm (Ôn tập, bài theo chương) làm cả bộ theo thứ tự, chấm theo cách đã chọn; còn lại 20 câu ngẫu nhiên. */
function duongBo(s: BoBai, cham: CachCham, ve: string): string {
    return `/bai-tap/lam${truyVan(s.group ? { bo: s.slug, n: s.count, 'thu-tu': 1, cham: cham === 'sheet' ? 'phieu' : null, ve } : { bo: s.slug, n: 20, ve })}`;
}

/** Phiên ngắn của bộ dài: n = cỡ phiên, không theo thứ tự (máy chủ lấy câu đang sai trước, rồi câu chưa làm). */
const duongPhien = (s: BoBai, n: number, ve: string) => `/bai-tap/lam${truyVan({ bo: s.slug, n, ve })}`;

function DongBo({ s, cham, ve }: { s: BoBai; cham: CachCham; ve: string }) {
    const tienDo = (
        <>
            <ThanhNho done={s.done} n={s.count} nhan={t('baiTap.tienDoBo', { done: so(s.done), n: so(s.count) })} />
            <span className="w-14 shrink-0 text-right text-label text-ink-2 tabular-nums">{`${so(s.done)}/${so(s.count)}`}</span>
            {s.weak > 0 && <span className="shrink-0 rounded-sm bg-danger-tint px-1.5 text-label font-semibold text-danger">{t('baiTap.sai', { n: so(s.weak) })}</span>}
        </>
    );
    const phien = s.session ?? 0;
    if (phien > 0 && s.count > phien) {
        return (
            <li className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 py-1.5">
                <span className="min-w-0 flex-1 break-words">
                    {s.title}
                    {s.locked && <DauKhoa className="ml-1.5" />}
                </span>
                {tienDo}
                <span className="flex shrink-0 gap-2">
                    <Link to={duongPhien(s, phien, ve)} className={LOP_CHIP(true)}>
                        <span>{t('baiTap.luyenPhien', { n: so(phien) })}</span>
                        <span className="sr-only">{`: ${s.title}`}</span>
                    </Link>
                    <Link to={duongBo(s, cham, ve)} className={LOP_CHIP(false)}>
                        <span>{t('baiTap.caBo', { n: so(s.count) })}</span>
                        <span className="sr-only">{`: ${s.title}`}</span>
                    </Link>
                </span>
            </li>
        );
    }
    return (
        <li>
            <Link to={duongBo(s, cham, ve)} className="flex min-h-11 items-center gap-3 py-1.5 hover:underline hover:underline-offset-2">
                <span className="min-w-0 flex-1 break-words">
                    {s.title}
                    {s.locked && <DauKhoa className="ml-1.5" />}
                </span>
                {tienDo}
            </Link>
        </li>
    );
}

function MucMo({ tieuDe, phu, ds, mo = false, children }: { tieuDe: ReactNode; phu: string; ds: BoBai[]; mo?: boolean; children: ReactNode }) {
    const { n, done } = tong(ds);
    return (
        <details open={mo} className="group border-b border-line">
            <summary className="flex min-h-12 cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 py-2 [&::-webkit-details-marker]:hidden">
                <ArrowRight size={16} aria-hidden="true" className="shrink-0 transition-transform duration-200 group-open:rotate-90" />
                <span className="min-w-0 flex-1 font-semibold">{tieuDe}</span>
                <ThanhNho done={done} n={n} nhan={t('baiTap.tienDoBo', { done: so(done), n: so(n) })} />
                <span className="text-label text-ink-2 tabular-nums">{phu}</span>
            </summary>
            <div className="pb-3 pl-6">{children}</div>
        </details>
    );
}

/** Số chương để xếp: "Ôn tập 2 · Bài 1 đến Bài 12" nằm sau Bài 12 (như Lernbuch). */
function soChuong(nhom: string): number {
    const on = nhom.match(/^Ôn tập \d+ · Bài 1 đến Bài (\d+)/);
    return on ? Number(on[1]) + 0.5 : Number(nhom.match(/\d+/)?.[0] ?? 0);
}

function PhanOnTap({ tieuDe, moTa, ds, cham, laTuVung }: { tieuDe: string; moTa: string; ds: BoBai[]; cham: CachCham; laTuVung: boolean }) {
    const chuong = useMemo(() => {
        const m = new Map<string, BoBai[]>();
        for (const s of ds) m.set(s.group ?? '', [...(m.get(s.group ?? '') ?? []), s]);
        return [...m].sort((a, b) => soChuong(a[0]) - soChuong(b[0]));
    }, [ds]);
    if (ds.length === 0) return null;
    const { n } = tong(ds);
    const ve = '/bai-tap/bo?tab=on-tap';
    return (
        <section aria-label={tieuDe} className="mt-6">
            <h2 className="flex flex-wrap items-baseline gap-x-3 border-b-2 border-ink pb-1">
                <span className="text-title font-extrabold">{tieuDe}</span>
                <span className="text-label text-ink-2">{moTa}</span>
                <span className="ml-auto text-label text-ink-2 tabular-nums">{t(laTuVung ? 'baiTap.soBaiCau' : 'baiTap.soChuongCau', { n: so(chuong.length), cau: so(n) })}</span>
            </h2>
            {chuong.map(([ten, cacBo]) => {
                const c = tong(cacBo);
                const cap = cacBo[0].level;
                return (
                    <MucMo
                        key={ten}
                        tieuDe={
                            <>
                                {ten}
                                {cap && <span className="ml-2 rounded-sm border border-line px-1 text-label font-normal">{cap}</span>}
                            </>
                        }
                        phu={t('baiTap.soBaiCau', { n: so(cacBo.length), cau: so(c.n) })}
                        ds={cacBo}
                    >
                        <ul>
                            {cacBo.map((s) => (
                                <DongBo key={s.slug} s={s} cham={cham} ve={ve} />
                            ))}
                        </ul>
                        <NutLink to={`/bai-tap/lam${truyVan({ bo: cacBo.map((s) => s.slug).join(','), n: Math.min(25, c.n), ve })}`} className="mt-2">
                            <Shuffle size={18} aria-hidden="true" />
                            {t('baiTap.tronChuong')}
                        </NutLink>
                    </MucMo>
                );
            })}
        </section>
    );
}

/** Cấp › chương (theo bài ngữ pháp của bộ) › bài › bộ; bộ không gắn bài hay bài không thuộc chương vào "Tổng hợp". capChon '' là mọi cấp. */
function TheoCap({ d, capChon, cham }: { d: DanhSachBaiTap; capChon: string; cham: CachCham }) {
    const nhom = useMemo(() => {
        const baiCua = new Map(d.lessons.map((b) => [b.slug, b]));
        const chuong = new Map(d.chapters.map((c) => [c.code, c]));
        const tenChon = capChon ? [capChon] : [];
        const theoCap = new Map<string, Map<string, Map<string, { bai: BaiCua | null; ds: BoBai[] }>>>();
        for (const s of d.sets) {
            if (s.slug.startsWith('dx-') && !s.lesson) continue;
            const bai = s.lesson ? (baiCua.get(s.lesson) ?? null) : null;
            const cap = bai?.level ?? s.level;
            if (!cap || (tenChon.length > 0 && !tenChon.some((l) => l === s.level || l === bai?.level))) continue;
            const ma = bai?.chapter && chuong.has(bai.chapter) ? bai.chapter : '';
            const cacChuong = theoCap.get(cap) ?? new Map<string, Map<string, { bai: BaiCua | null; ds: BoBai[] }>>();
            const cacBai = cacChuong.get(ma) ?? new Map<string, { bai: BaiCua | null; ds: BoBai[] }>();
            const x = cacBai.get(bai?.slug ?? '-') ?? { bai, ds: [] };
            x.ds.push(s);
            cacBai.set(bai?.slug ?? '-', x);
            cacChuong.set(ma, cacBai);
            theoCap.set(cap, cacChuong);
        }
        // Chương có bài mà chưa có bộ nào: hiện đúng chỗ theo thứ tự chương, không bấm được
        const trong = (d.empty_chapters ?? []).filter((c) => c.level !== null && (tenChon.length === 0 || tenChon.includes(c.level)));
        for (const c of trong) if (c.level !== null && !theoCap.has(c.level)) theoCap.set(c.level, new Map());
        return [...theoCap].sort((a, b) => a[0].localeCompare(b[0])).map(([cap, cacChuong]) => ({
            cap,
            chuong: [
                ...[...cacChuong].map(([ma, cacBai]) => ({
                    c: ma ? chuong.get(ma) : undefined,
                    bai: [...cacBai.values()].sort((a, b) => (a.bai?.slug ?? '').localeCompare(b.bai?.slug ?? '')),
                    trong: false,
                })),
                ...trong.filter((c) => c.level === cap && !cacChuong.has(c.code)).map((c) => ({ c, bai: [] as { bai: BaiCua | null; ds: BoBai[] }[], trong: true })),
            ].sort((a, b) => (a.c?.no ?? 99) - (b.c?.no ?? 99)),
        }));
    }, [d, capChon]);

    if (nhom.length === 0) return <p className="mt-6 text-ink-2">{t('baiTap.khongCoBo')}</p>;
    return (
        <>
            {nhom.map(({ cap, chuong }) => {
                const ds = chuong.flatMap((c) => c.bai.flatMap((b) => b.ds));
                return (
                    <section key={cap} aria-label={cap} className="mt-6">
                        <h2 className="flex items-baseline gap-3 border-b-2 border-ink pb-1">
                            <span className="text-title font-extrabold">{cap}</span>
                            <span className="text-label text-ink-2 tabular-nums">{t('baiTap.soBaiCau', { n: so(ds.length), cau: so(tong(ds).n) })}</span>
                        </h2>
                        {chuong.map(({ c, bai, trong }) => {
                            if (trong && c)
                                return (
                                    <div key={c.code} className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 border-b border-line py-2 pl-6 text-ink-2">
                                        <span className="min-w-0 flex-1 font-semibold">{tenChuong(c)}</span>
                                        <span className="text-label">{t('baiTap.dangSoan')}</span>
                                    </div>
                                );
                            const cua = bai.flatMap((b) => b.ds);
                            return (
                                <MucMo
                                    key={c?.code ?? 'tong-hop'}
                                    tieuDe={c ? tenChuong(c) : t('baiTap.tongHop')}
                                    phu={t('baiTap.soBaiCau', { n: so(cua.length), cau: so(tong(cua).n) })}
                                    ds={cua}
                                >
                                    {bai.map(({ bai: b, ds: cacBo }) => {
                                        const ten = b ? tenBai(b) : null;
                                        return (
                                            <div key={b?.slug ?? '-'} className="mt-2 first:mt-0">
                                                {b && ten && (
                                                    <Link to={`/ngu-phap/${b.slug}`} className="inline-flex min-h-11 flex-wrap items-baseline gap-x-2 font-bold hover:underline hover:underline-offset-2">
                                                        {ten.phu ?? (ten.duc ? <span lang="de">{ten.chinh}</span> : ten.chinh)}
                                                        {ten.phu && (
                                                            <span lang={ten.duc ? 'de' : undefined} className="text-label font-normal text-ink-2">
                                                                {ten.chinh}
                                                            </span>
                                                        )}
                                                    </Link>
                                                )}
                                                <ul>
                                                    {cacBo.map((s) => (
                                                        <DongBo key={s.slug} s={s} cham={cham} ve="/bai-tap/bo" />
                                                    ))}
                                                </ul>
                                            </div>
                                        );
                                    })}
                                </MucMo>
                            );
                        })}
                    </section>
                );
            })}
        </>
    );
}

/**
 * Số cột của hàng Luyện nhanh theo số ô: bốn ô nằm trọn một hàng, cả ở điện thoại (người dùng 27/12/2026); máy rất hẹp thì cột rộng
 * theo tên. Có thêm Số nhiều là năm ô thì một hàng khi đủ chỗ. Câu sai không tính ở đây: nó là một dòng riêng bên dưới.
 */
const COT_NHANH: Record<number, string> = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4 max-[359px]:grid-cols-[repeat(4,auto)]', 5: 'grid-cols-3 sm:grid-cols-5' };
const O_NHANH = 'flex h-full items-center justify-center rounded-md text-center text-label leading-tight font-semibold transition-colors duration-200 hover:bg-tim-tint';

type OCuaKyNang = { skill: KyNang; to: string; anh: string; duc: string; khoa: Khoa };

/**
 * Kỹ năng (giao diện L, đợt 19; trước là Luyện tập): bốn ô kỹ năng, ô thi thử, hàng Luyện nhanh, hai liên kết tra lại.
 * Danh sách bộ bài tập ở /bai-tap/bo. Đường dẫn cũ có tab hay cap thì chuyển sang /bai-tap/bo giữ nguyên tham số.
 */
export function BaiTap() {
    const coAi = coTabAi(useTaiKhoan().toi?.ai);
    const idNhanh = useId();
    useTitle(t('khung.luyenTap'));
    const [params] = useSearchParams();
    const { duLieu } = useApi<{ data: DanhSachBaiTap }>('/bai-tap');
    // Gợi ý kỹ năng nên luyện đã có sẵn ở Hôm nay; lỗi hay không có thì thôi, không báo
    const { duLieu: homNay } = useApi<{ data: HomNayData }>('/hom-nay');
    if (params.has('tab') || params.has('cap')) return <Navigate to={`/bai-tap/bo?${params.toString()}`} replace />;

    const d = duLieu?.data;
    const coBo = (d?.sets.length ?? 0) > 0;
    const coSoNhieu = d?.sets.some((s) => s.section === 'plural') ?? false;
    const sai = d ? d.sets.reduce((a, s) => a + s.weak, 0) : 0;
    const nen = homNay?.data?.skill_tip?.skill;

    const o: OCuaKyNang[] = [
        { skill: 'listen', to: '/nghe', anh: 'lt-nghe', duc: 'Hören', khoa: 'luyenTapL.nghe' },
        { skill: 'read', to: '/doc', anh: 'lt-doc', duc: 'Lesen', khoa: 'luyenTapL.doc' },
        ...(coAi
            ? ([
                  { skill: 'write', to: '/viet', anh: 'lt-viet', duc: 'Schreiben', khoa: 'luyenTapL.viet' },
                  { skill: 'speak', to: '/noi', anh: 'lt-noi', duc: 'Sprechen', khoa: 'luyenTapL.noi' },
              ] satisfies OCuaKyNang[])
            : []),
    ];
    const nhanh: { to: string; Icon: LucideIcon; ten: string }[] = [
        ...(coBo ? [{ to: `/bai-tap/lam${truyVan({ n: 15 })}`, Icon: Shuffle, ten: t('luyenTapL.tronCau') }] : []),
        { to: '/bai-tap/dien-cau', Icon: PencilLine, ten: t('luyenTapL.dienCau') },
        { to: '/bai-tap/chia-dong-tu', Icon: Table2, ten: t('luyenTapL.dongTu') },
        ...(coSoNhieu ? [{ to: '/so-nhieu', Icon: Tally5, ten: t('luyenTapL.soNhieu') }] : []),
        ...(coAi ? [{ to: '/bai-tap/viet-cau', Icon: MessageSquareText, ten: t('luyenTapL.vietCau') }] : []),
    ];
    const lopTra = 'inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-4 hover:decoration-2';

    return (
        <Sheet className="px-5 py-5 md:px-8 md:py-7">
            <h1 className="font-display text-headline font-extrabold">{t('khung.luyenTap')}</h1>
            <nav aria-label={t('baiTap.cachLuyen')}>
                <ul className={`mt-5 grid grid-cols-2 gap-x-3 gap-y-4 md:gap-4 ${o.length > 2 ? 'md:grid-cols-4' : ''}`}>
                    {o.map((x, i) => (
                        <li key={x.to}>
                            <OKyNang to={x.to} anh={x.anh} duc={x.duc} ten={t(x.khoa)} nenLuyen={x.skill === nen} goc={(i % 2 === 0 ? -1.2 : 1.2) / (o.length > 2 ? 1 : 2)} rong={o.length <= 2} />
                        </li>
                    ))}
                </ul>
                <div className="mt-7 grid gap-6 lg:grid-cols-[1.1fr_1fr]">
                    <OThiThu />
                    <div className="flex flex-col">
                        <h2 id={idNhanh} className="mb-2 text-label font-semibold text-ink-2">
                            {t('luyenTapL.luyenNhanh')}
                        </h2>
                        <ul aria-labelledby={idNhanh} data-luyen-nhanh className={`grid flex-1 gap-2 ${COT_NHANH[nhanh.length] ?? 'grid-cols-3'}`}>
                            {nhanh.map((x) => (
                                <li key={x.to}>
                                    <Link to={x.to} className={`${O_NHANH} min-h-[76px] flex-col gap-1.5 bg-sunken p-1`}>
                                        <x.Icon size={22} aria-hidden="true" className="text-ink-2" />
                                        {x.ten}
                                    </Link>
                                </li>
                            ))}
                            {sai > 0 && (
                                <li className="col-span-full">
                                    <Link to={`/bai-tap/lam${truyVan({ on: 1, n: 15 })}`} aria-label={t('luyenTapL.cauSaiNhan', { n: so(sai) })} className={`${O_NHANH} min-h-12 gap-2 bg-danger-tint px-3`}>
                                        <RefreshCcw size={20} aria-hidden="true" className="text-pen" />
                                        {t('luyenTapL.cauSai')} · {so(sai)}
                                    </Link>
                                </li>
                            )}
                        </ul>
                    </div>
                </div>
                <p data-tra-lai className="mt-5 flex flex-wrap items-center gap-x-4 text-label text-ink-2">
                    {t('luyenTapL.traLai')}
                    <Link to="/ngu-phap" className={lopTra}>
                        {t('luyenTapL.nguPhap')}
                    </Link>
                    {coBo && (
                        <Link to="/bai-tap/bo" className={lopTra}>
                            {t('luyenTapL.baiTapChuong')}
                        </Link>
                    )}
                </p>
            </nav>
        </Sheet>
    );
}

/** Bài tập (đợt 11, /bai-tap/bo): các bộ bài của một trình độ (đợt 27i: mở sẵn trình độ đang học), hay phần Ôn tập của mọi cấp. */
export function BaiTapBo() {
    useTitle(t('luyenTapL.baiTap'));
    const [params, setParams] = useSearchParams();
    const onTap = params.get('tab') === 'on-tap';
    const [cham, setCham] = useState<CachCham>(docCachCham);
    const { duLieu, loi, taiLai } = useApi<{ data: DanhSachBaiTap; meta?: { current?: DangHoc | null } }>('/bai-tap');
    const d = duLieu?.data;
    const dangHoc = duLieu?.meta?.current;
    const cacCap = d ? cacCapCo([...d.sets, ...(d.empty_chapters ?? [])]) : [];
    const [cap, datCap] = useCapXem(cacCap, dangHoc);

    const chonCham = (c: CachCham) => {
        setCham(c);
        ghiCachCham(c);
    };
    const tk = d ? tong(d.sets) : null;

    return (
        <Sheet className="px-5 py-5 md:px-8 md:py-7">
            <DauThuVien ten={t('luyenTapL.baiTap')}>
                {!onTap && <ChonCapXem cac={cacCap} cap={cap} onChon={datCap} dangHoc={dangHoc?.level} dem={(c) => t('thuVien.soBai', { n: d?.sets.filter((s) => s.level === c).length ?? 0 })} />}
            </DauThuVien>
            <div className="mt-3 flex items-center gap-3">
                <button type="button" aria-pressed={onTap} onClick={() => setParams(onTap ? {} : { tab: 'on-tap' }, { replace: true })} className={LOP_CHIP(onTap)}>
                    {t('baiTap.onTap')}
                </button>
                {tk && tk.n > 0 && <p className="ml-auto text-label font-semibold text-ink-2 tabular-nums">{t('baiTap.daThuoc', { done: so(tk.done), tong: so(tk.n) })}</p>}
            </div>
            {onTap && (
                <div className="mt-3">
                    <Choice
                        legend={t('baiTap.cachCham')}
                        hideLegend
                        name="cach-cham"
                        value={cham}
                        options={[
                            { value: 'instant', label: t('baiTap.chamNgay') },
                            { value: 'sheet', label: t('baiTap.chamPhieu') },
                        ]}
                        onChange={chonCham}
                    />
                </div>
            )}

            {!d ? (
                loi ? <LoiTai loi={loi} taiLai={taiLai} /> : <DangTai />
            ) : d.sets.length === 0 ? (
                <p className="mt-6 text-ink-2">{t('baiTap.chuaCo')}</p>
            ) : onTap ? (
                <>
                    <p className="mt-4 text-ink-2">{t('baiTap.onTapGhiChu')}</p>
                    <PhanOnTap tieuDe={t('baiTap.phanTuVung')} moTa={t('baiTap.phanTuVungMoTa')} ds={d.sets.filter((s) => s.slug.startsWith('dx-v'))} cham={cham} laTuVung />
                    <PhanOnTap tieuDe={t('baiTap.phanNguPhap')} moTa={t('baiTap.phanNguPhapMoTa')} ds={d.sets.filter((s) => s.slug.startsWith('dx-g'))} cham={cham} laTuVung={false} />
                </>
            ) : (
                <TheoCap d={d} capChon={cap} cham={cham} />
            )}
        </Sheet>
    );
}

/** Số nhiều (Lernbuch viewPlural): mỗi quy tắc một bộ, kèm tiến độ; ôn trộn tất cả. */
export function SoNhieu() {
    useTitle(t('baiTap.soNhieu'));
    const { duLieu, loi, taiLai } = useApi<{ data: DanhSachBaiTap }>('/bai-tap');
    const ds = duLieu ? duLieu.data.sets.filter((s) => s.section === 'plural') : null;
    const tk = ds ? tong(ds) : null;
    const lyThuyet = ds?.find((s) => s.lesson)?.lesson ?? null;

    return (
        <Sheet className="px-5 py-5 md:px-8 md:py-7">
            <DauThuVien ten={t('baiTap.soNhieu')} />
            <div className="mt-3 flex flex-wrap items-center gap-3">
                {ds && ds.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                        {lyThuyet && <NutLink to={`/ngu-phap/${lyThuyet}`}>{t('soNhieu.baiLyThuyet')}</NutLink>}
                        <NutLink to={`/bai-tap/lam${truyVan({ bo: ds.map((s) => s.slug).join(','), n: 25, ve: '/so-nhieu' })}`} chinh>
                            {t('soNhieu.onTron')}
                        </NutLink>
                    </div>
                )}
            </div>
            {!ds || !tk ? (
                loi ? <LoiTai loi={loi} taiLai={taiLai} /> : <DangTai />
            ) : ds.length === 0 ? (
                <p className="mt-6 text-ink-2">{t('soNhieu.chuaCo')}</p>
            ) : (
                <>
                    <p className="mt-1 text-ink-2 tabular-nums">{t('soNhieu.moTa', { done: so(tk.done), tong: so(tk.n) })}</p>
                    <ul className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {ds.map((s) => (
                            <li key={s.slug}>
                                <Link
                                    to={`/bai-tap/lam${truyVan({ bo: s.slug, n: 20, ve: '/so-nhieu' })}`}
                                    className="flex h-full flex-col gap-1 rounded-md border border-line p-3 transition-colors duration-200 hover:border-line-strong hover:bg-sunken"
                                >
                                    <span className="font-bold">{s.title.replace(/^Số nhiều:\s*/, '')}</span>
                                    {s.note && <span className="text-label text-ink-2">{s.note.replace(/^Việc cần làm: viết dạng số nhiều của danh từ\.\s*/, '')}</span>}
                                    <span className="mt-auto flex items-center gap-2 pt-1 text-label text-ink-2 tabular-nums">
                                        <ThanhNho done={s.done} n={s.count} nhan={t('baiTap.tienDoBo', { done: so(s.done), n: so(s.count) })} />
                                        {t('soNhieu.soTu', { done: so(s.done), n: so(s.count) })}
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </Sheet>
    );
}
