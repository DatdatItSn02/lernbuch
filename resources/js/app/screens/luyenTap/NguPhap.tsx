// Ngữ pháp theo Lernbuch (viewGrammar, viewDoc): danh sách theo cấp và chương, tìm bài; trang bài có mục lục,
// nội dung theo khối, nút luyện tập bài này, bài trước và bài sau.
import { ArrowLeft, ArrowRight, Check, PencilLine, Search, Table2, Tally5 } from 'lucide-react';
import { useDeferredValue, useMemo, useState, type MouseEvent, type ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { DauKhoa } from '../../components/Goi';
import { HoiNguPhap } from '../../components/ai/HoiNguPhap';
import { DongChiCoTiengViet } from '../../components/ChiCoTiengViet';
import { TaiChuong } from '../../components/TaiChuong';
import { BannerTrang } from '../../components/OAnh';
import { LocChip } from '../../components/ThuVienL';
import { ThanhTienDoNho } from '../../components/ThanhTienDoNho';
import { bia } from '../../lib/bia';
import { KhoiNguPhap, cacPhan, mauCuaBai } from '../../components/KhoiNguPhap';
import { KhungXuong, Xuong } from '../../components/KhungXuong';
import { ChuGiaiMau } from '../../components/nguPhap/ChuGiaiMau';
import { OSo } from '../../components/nguPhap/TieuDeSo';
import { NutVe } from '../../components/NutVe';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import type { BaiNguPhap as BaiApi, BaiNguPhapTomTat, Chuong, DanhSachNguPhap } from '../../lib/baiTap';
import { kemVe, useDuongNay, useVe } from '../../lib/duongVe';
import { soChuong } from '../../lib/khoaHoc';
import { fold } from '../../lib/luyen';
import { chuMucLuc, chuTimBai, danhDauDaDoc, tenBai } from '../../lib/nguPhap';
import { tenCap, truyVan } from '../../lib/noiDung';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { giamChuyenDong, useStore } from '../../state/store';
import { useTaiKhoan } from '../../state/taiKhoan';
import { coTabAi } from '../../lib/ai';
import { so, t } from '../../i18n';
import { CAC_CAP, NutLink } from './chung';
import { NutBaoLoi } from '../../components/NutBaoLoi';

const TEN_CAP = CAC_CAP.map((c) => tenCap(c));
/** Đức–Anh đợt 2: bài nhập từ khoá học có tới C2; C1, C2 chỉ hiện khi có bài. */
const CAP_THEM = ['C1', 'C2'];

/** Bấm liên kết trong trang: cuộn mượt tới phần có id đó (giảm chuyển động thì nhảy thẳng). */
const nhayToi = (id: string) => (e: MouseEvent) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: giamChuyenDong() ? 'auto' : 'smooth', block: 'start' });
};

/** Tên chương như Lernbuch: "3. Động từ"; chương 9 (bổ trợ) chỉ có tên. */
const tenChuong = (c: Chuong) => (c.no === 9 || c.no === 0 ? c.name : t('nguPhap.chuong', { so: c.no, ten: c.name }));

/**
 * Đợt 12: dòng chương gọn: "K02 · Familie · Family" thành nhãn mã "K02", tên "Familie" (phần trước dấu " · " cuối),
 * bản dịch vào title. Chương không có mã thì như cũ.
 */
export function dongChuong(c: Chuong): { ma: string | null; ten: string; title: string | null } {
    const m = /^(K\d\d[A-Z]?) · (.+)$/.exec(c.name);
    if (!m) return { ma: null, ten: tenChuong(c), title: null };
    const i = m[2].lastIndexOf(' · ');
    return i > 0 ? { ma: m[1], ten: m[2].slice(0, i).trim(), title: m[2].slice(i + 3).trim() } : { ma: m[1], ten: m[2], title: null };
}

function DongBai({ b, doc = false }: { b: BaiNguPhapTomTat; doc?: boolean }) {
    const ten = tenBai(b);
    return (
        <li>
            <Link to={`/ngu-phap/${b.slug}`} className="flex min-h-11 items-baseline justify-between gap-4 py-2 hover:underline hover:underline-offset-2">
                <span className="min-w-0 break-words">
                    <span lang={ten.duc ? 'de' : undefined} className="font-semibold">
                        {ten.chinh}
                    </span>
                    {b.locked && <DauKhoa className="ml-1.5" />}
                    {ten.phu && <span className="text-ink-2">{` · ${ten.phu}`}</span>}
                </span>
                <span className="flex shrink-0 items-center gap-2 text-label text-ink-2 tabular-nums">
                    {doc && (
                        <span className="inline-flex items-center text-tim">
                            <Check size={18} aria-hidden="true" />
                            <span className="sr-only">{t('nguPhap.daDoc')}</span>
                        </span>
                    )}
                    {b.exercises > 0 && t('nguPhap.soCau', { n: so(b.exercises) })}
                </span>
            </Link>
        </li>
    );
}

function Mo({
    tieuDe,
    ma,
    title,
    phu,
    mo,
    dau,
    children,
}: {
    tieuDe: string;
    /** Mã chương (K02): nhãn nhỏ đứng trước tên. */
    ma?: string | null;
    title?: string | null;
    phu: ReactNode;
    mo: boolean;
    dau?: ReactNode;
    children: ReactNode;
}) {
    return (
        <details open={mo} className="group border-b border-line">
            <summary
                title={title ?? undefined}
                className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-2 font-semibold [&::-webkit-details-marker]:hidden"
            >
                <span className="flex min-w-0 items-center gap-2">
                    <ArrowRight size={16} aria-hidden="true" className="shrink-0 transition-transform duration-200 group-open:rotate-90" />
                    {ma && <span className="shrink-0 text-label font-semibold text-ink-2 tabular-nums">{ma}</span>}
                    <span lang={ma ? 'de' : undefined} className="min-w-0 break-words">
                        {tieuDe}
                    </span>
                </span>
                {phu}
            </summary>
            {dau && <div className="pl-6">{dau}</div>}
            <ul className="pb-3 pl-6">{children}</ul>
        </details>
    );
}

/** Bài của một chương: chương có nhóm con thì chia theo nhóm (theo thứ tự của chương), bài không nhóm hiện sau cùng. */
function BaiTrongChuong({ c, bai, daDoc }: { c: Chuong; bai: BaiNguPhapTomTat[]; daDoc: Set<string> }) {
    const nhomCon = c.subgroups ?? [];
    const dong = (b: BaiNguPhapTomTat) => <DongBai key={b.slug} b={b} doc={daDoc.has(b.slug)} />;
    if (nhomCon.length === 0) return <>{bai.map(dong)}</>;
    const ma = new Set(nhomCon.map((g) => g.code));
    return (
        <>
            {nhomCon.map((g) => {
                const cua = bai.filter((b) => b.subgroup === g.code);
                return (
                    cua.length > 0 && (
                        <li key={g.code} className="mt-2 first:mt-0">
                            <h3 className="pt-1 text-label font-bold text-ink-2">{g.name}</h3>
                            <ul>{cua.map(dong)}</ul>
                        </li>
                    )
                );
            })}
            {bai.filter((b) => !b.subgroup || !ma.has(b.subgroup)).map(dong)}
        </>
    );
}

/** Danh sách ngữ pháp: lọc một cấp (hoặc tất cả), tìm theo tên bài (cả tên Đức, không cần dấu). Bài không thuộc chương nào ở phần Tra cứu cuối trang. */
export function NguPhap() {
    useTitle(t('khung.nguPhap'));
    const [params, setParams] = useSearchParams();
    const [tim, setTim] = useState('');
    const timTre = useDeferredValue(tim);
    const { duLieu, loi, taiLai } = useApi<{ data: DanhSachNguPhap; meta?: { read?: string[] } }>('/ngu-phap');
    const cacCapCo = useMemo(() => [...TEN_CAP, ...CAP_THEM.filter((c) => duLieu?.data.lessons.some((b) => b.level === c))], [duLieu]);
    const capChon = [...TEN_CAP, ...CAP_THEM].includes(params.get('cap') ?? '') ? (params.get('cap') as string) : '';
    const daDoc = useMemo(() => new Set(duLieu?.meta?.read ?? []), [duLieu]);
    // Đợt 12: thanh nhỏ thay chữ "3 bài · Đã đọc 0/3" (chữ cũ thành tên cho trình đọc); đọc hết thì dấu tích
    const phuChuong = (bai: BaiNguPhapTomTat[]) => {
        const doc = bai.filter((b) => daDoc.has(b.slug)).length;
        const nhan = `${t('nguPhap.soBai', { n: so(bai.length) })} · ${t('nguPhap.daDocSo', { n: so(doc), tong: so(bai.length) })}`;
        return <ThanhTienDoNho x={doc} n={bai.length} nhan={nhan} hetThiDau />;
    };

    const nhom = useMemo(() => {
        if (!duLieu) return null;
        const { lessons, chapters } = duLieu.data;
        const f = fold(timTre);
        const khop = (b: BaiNguPhapTomTat) => !f || fold(chuTimBai(b)).includes(f);
        const chuong = new Map(chapters.map((c) => [c.code, c]));
        const trongChuong = (b: BaiNguPhapTomTat) => b.chapter !== null && chuong.has(b.chapter);
        const cacCap = cacCapCo.filter((c) => !capChon || c === capChon);
        const theoCap = cacCap.map((cap) => {
            const moi = lessons.filter((b) => b.level === cap && trongChuong(b) && khop(b));
            const cacChuong = chapters
                .filter((c) => c.level === cap)
                .map((c) => ({ c, bai: moi.filter((b) => b.chapter === c.code) }))
                .filter((x) => x.bai.length > 0);
            return { cap, soMoi: moi.length, cacChuong };
        });
        const traCuu = cacCap.map((cap) => ({ cap, bai: lessons.filter((b) => b.level === cap && !trongChuong(b) && khop(b)) })).filter((x) => x.bai.length > 0);
        return {
            theoCap: theoCap.filter((x) => x.cacChuong.length > 0),
            traCuu,
            soTraCuu: traCuu.reduce((n, x) => n + x.bai.length, 0),
            chuyenDe: capChon ? [] : lessons.filter((b) => b.level === null && khop(b)),
            tong: lessons.length,
        };
    }, [duLieu, timTre, capChon, cacCapCo]);

    return (
        <Sheet className="px-5 py-5 md:px-8 md:py-7">
            <BannerTrang bia={bia('lt-ngu-phap')} ten={t('khung.nguPhap')} ve="/bai-tap" tenVe={t('khung.luyenTap')} />
            <div className="mt-3">
                {/* Đợt 12: ba ô nhỏ kiểu "Luyện nhanh" của trang Luyện tập */}
                <ul data-o-nhanh className="grid grid-cols-3 gap-2 md:grid-cols-[repeat(3,150px)]">
                    {(
                        [
                            ['/dong-tu', Table2, t('nguPhap.bangDongTu')],
                            ['/so-nhieu', Tally5, t('nguPhap.soNhieu')],
                            ['/bai-tap/bo', PencilLine, t('nguPhap.baiTap')],
                        ] as const
                    ).map(([to, Icon, ten]) => (
                        <li key={to}>
                            <Link
                                to={to}
                                className="flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-md bg-sunken p-1.5 text-center text-label leading-tight font-semibold transition-colors duration-200 hover:bg-tim-tint"
                            >
                                <Icon size={22} aria-hidden="true" className="text-ink-2" />
                                {ten}
                            </Link>
                        </li>
                    ))}
                </ul>
                {nhom && nhom.soTraCuu > 0 && (
                    <a href="#tra-cuu" onClick={nhayToi('tra-cuu')} className="mt-2 inline-flex min-h-11 items-center text-label font-semibold text-ink-2 underline underline-offset-2 hover:text-ink">
                        {t('nguPhap.traCuuSo', { n: so(nhom.soTraCuu) })}
                    </a>
                )}
            </div>

            <div className="mt-4 flex flex-col gap-3">
                <LocChip
                    nhan={t('noiDung.locCap')}
                    tatCa={t('nguPhap.tatCaCap')}
                    cac={cacCapCo.map((c) => ({ gia: c, ten: c }))}
                    gia={capChon}
                    onDoi={(c) => setParams(new URLSearchParams(truyVan({ cap: c }).slice(1)), { replace: true })}
                    dang="tab"
                />
                <div className="relative md:w-72">
                    <Search size={18} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-2" />
                    <input
                        type="search"
                        value={tim}
                        onChange={(e) => setTim(e.target.value)}
                        aria-label={t('nguPhap.timBai')}
                        placeholder={t('nguPhap.timBai')}
                        className="min-h-11 w-full rounded-md border border-line-strong bg-paper pr-3 pl-9"
                    />
                </div>
            </div>

            {!nhom ? (
                loi ? <LoiTai loi={loi} taiLai={taiLai} /> : <DangTai />
            ) : nhom.tong === 0 ? (
                <p className="mt-6 text-ink-2">{t('nguPhap.chuaCo')}</p>
            ) : nhom.theoCap.length === 0 && nhom.traCuu.length === 0 && nhom.chuyenDe.length === 0 ? (
                <p role="status" className="mt-6 text-ink-2">
                    {t('nguPhap.khongKhop')}
                </p>
            ) : (
                <>
                    {nhom.theoCap.map((x) => (
                        <section key={x.cap} aria-labelledby={`cap-${x.cap}`} className="mt-7">
                            <h2 id={`cap-${x.cap}`} className="flex items-baseline gap-3 border-b border-line pb-1">
                                <span className="font-bold">{x.cap}</span>
                                <span className="text-label text-ink-2">{t('nguPhap.soDiem', { n: so(x.soMoi) })}</span>
                            </h2>
                            {x.cacChuong.map(({ c, bai }) => (
                                <Mo key={c.code} {...(({ ma, ten, title }) => ({ ma, title, tieuDe: ten }))(dongChuong(c))} phu={phuChuong(bai)} mo={!!timTre || x.cacChuong.length <= 3} dau={<TaiChuong code={c.code} />}>
                                    <BaiTrongChuong c={c} bai={bai} daDoc={daDoc} />
                                </Mo>
                            ))}
                        </section>
                    ))}
                    {nhom.chuyenDe.length > 0 && (
                        <section aria-labelledby="chuyen-de" className="mt-7">
                            <h2 id="chuyen-de" className="border-b border-line pb-1 text-label font-semibold text-ink-2">
                                {t('nguPhap.chuyenDe')}
                            </h2>
                            <ul>
                                {nhom.chuyenDe.map((b) => (
                                    <DongBai key={b.slug} b={b} doc={daDoc.has(b.slug)} />
                                ))}
                            </ul>
                        </section>
                    )}
                    {nhom.traCuu.length > 0 && (
                        <section aria-labelledby="tra-cuu" className="mt-7 scroll-mt-4">
                            <h2 id="tra-cuu" className="border-b border-line pb-1 text-label font-semibold text-ink-2">
                                {t('nguPhap.traCuu')}
                            </h2>
                            <p className="mt-2 text-ink-2">{t('nguPhap.traCuuMoTa')}</p>
                            {nhom.traCuu.map((x) => (
                                <Mo key={x.cap} tieuDe={x.cap} phu={phuChuong(x.bai)} mo={!!timTre}>
                                    {x.bai.map((b) => (
                                        <DongBai key={b.slug} b={b} doc={daDoc.has(b.slug)} />
                                    ))}
                                </Mo>
                            ))}
                        </section>
                    )}
                </>
            )}
        </Sheet>
    );
}

/** Tên và nhãn đầu bài: bài của khoá học lấy tên bài học ("Guten Tag!") thay cho chuỗi mọi điểm ngữ pháp, vì dải mục lục đã liệt kê các điểm. */
function dauBai(bai: BaiApi): { ten: string; duc: boolean; phu: string | null; nhan: string[] } {
    if (bai.course) {
        const n = soChuong(bai.course.chapter);
        const ma = /^K\d\d([A-Z])$/.exec(bai.course.lesson ?? '')?.[1];
        return {
            ten: bai.course.title_de,
            duc: true,
            phu: null,
            nhan: [bai.level, n ? t('khoaHoc.chuongSo', { n: so(n) }) : null, ma ? t('nguPhap.baiMa', { ma }) : null].filter((x): x is string => !!x),
        };
    }
    const ten = tenBai(bai);
    return { ten: ten.chinh, duc: ten.duc, phu: ten.phu, nhan: [bai.level, bai.chapter ? tenChuong(bai.chapter) : null].filter((x): x is string => !!x) };
}

/** Một bài ngữ pháp (giao diện L đợt 27): đầu bài gọn (tên, nhãn, chú giải màu, mục lục có số), nội dung có màu, việc luyện tập ở cuối bài. */
export function BaiNguPhap() {
    const { slug = '' } = useParams();
    const { settings } = useStore();
    const { toi } = useTaiKhoan();
    const coAi = coTabAi(toi?.ai);
    // Xem bản gốc tiếng Việt thay cho bản dịch máy (chỉ có nghĩa khi giao diện khác tiếng Việt); đổi bài thì về bản dịch
    const [goc, setGoc] = useState<{ slug: string; bat: boolean }>({ slug, bat: false });
    const xemGoc = goc.slug === slug && goc.bat;
    const { duLieu, loi, taiLai } = useApi<{ data: BaiApi }>(`/ngu-phap/${encodeURIComponent(slug)}${xemGoc ? '?goc=1' : ''}`);
    const bai = duLieu?.data.slug === slug ? duLieu.data : undefined;
    useTitle(bai?.title ?? t('khung.nguPhap'));
    const phan = useMemo(() => (bai ? cacPhan(bai.blocks) : []), [bai]);
    const mau = useMemo(() => (bai ? mauCuaBai(bai.blocks) : []), [bai]);
    const dau = bai ? dauBai(bai) : null;
    const ve = useVe();
    const duongNay = useDuongNay();

    return (
        <Sheet className="px-5 py-5 md:px-8 md:py-6">
            <div className="mx-auto max-w-[760px]">
                <NutVe macDinh="/ngu-phap" nhan={t('nguPhap.veDanhSach')} />
                {!bai || !dau ? (
                    loi ? (
                        loi.trangThai === 404 ? (
                            <p className="mt-6 font-semibold">{t('nguPhap.khongCoBai')}</p>
                        ) : (
                            <LoiTai loi={loi} taiLai={taiLai} />
                        )
                    ) : (
                        <XuongBai />
                    )
                ) : (
                    <>
                        <h1 lang={dau.duc ? 'de' : undefined} className="mt-1 text-headline leading-tight font-bold text-balance">
                            {dau.ten}
                        </h1>
                        {dau.phu && <p className="mt-0.5 text-ink-2">{dau.phu}</p>}
                        {dau.nhan.length > 0 && (
                            <ul className="mt-2.5 flex flex-wrap gap-1.5 text-label font-semibold">
                                {dau.nhan.map((x) => (
                                    <li key={x} className="rounded-[6px] bg-sunken px-2 py-1">
                                        {x}
                                    </li>
                                ))}
                            </ul>
                        )}
                        <ChuGiaiMau mau={mau} className="mt-3.5" />

                        {phan.length > 1 && (
                            <nav aria-label={t('nguPhap.mucLuc')} className="-mx-5 mt-4 overflow-x-auto overflow-y-hidden [scrollbar-width:none] md:mx-0 [&::-webkit-scrollbar]:hidden">
                                <ul lang={xemGoc ? 'vi' : undefined} className="flex w-max gap-1.5 px-5 md:w-auto md:flex-wrap md:px-0">
                                    {phan.map((p, i) => (
                                        <li key={p.id}>
                                            <a
                                                href={`#${p.id}`}
                                                lang={p.lang}
                                                onClick={nhayToi(p.id)}
                                                className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-line bg-sheet pr-3 pl-2.5 text-label font-semibold whitespace-nowrap transition-colors duration-200 hover:border-line-strong"
                                            >
                                                <OSo so={i + 1} className="size-5.5 rounded-[6px] bg-tim text-label text-on-tim" />
                                                {chuMucLuc(p.chu)}
                                            </a>
                                        </li>
                                    ))}
                                </ul>
                            </nav>
                        )}

                        <BanDichCuaBai translation={bai.translation ?? null} xemGoc={xemGoc} doi={() => setGoc({ slug, bat: !xemGoc })} />
                        <article lang={xemGoc ? 'vi' : undefined} className="mt-7 text-pretty">
                            {coAi && phan.length === 0 && <HoiNguPhap slug={bai.slug} phan={0} ten="" />}
                            <KhoiNguPhap
                                khoi={bai.blocks}
                                langs={settings.langs}
                                bocTieuDe={coAi ? (n, ten, tieuDe) => <HoiNguPhap slug={bai.slug} phan={n} ten={ten} tieuDe={tieuDe} /> : undefined}
                            />
                        </article>

                        <LuyenBai bai={bai} />
                        <div className="mt-4 flex flex-wrap items-center gap-x-4">
                            {!toi?.guest && <NutDaDoc key={bai.slug} slug={bai.slug} read={!!bai.read} />}
                            {bai.id !== undefined && <NutBaoLoi loai="grammar_lesson" ma={bai.id} />}
                        </div>

                        {bai.topics && bai.topics.length > 0 && (
                            <section aria-labelledby="tu-vung-lien-quan" className="mt-7">
                                <h2 id="tu-vung-lien-quan" className="font-bold">
                                    {t('nguPhap.tuVungLienQuan')}
                                </h2>
                                <ul className="mt-2 flex flex-wrap gap-2">
                                    {bai.topics.map((c) => (
                                        <li key={c.slug}>
                                            <NutLink to={`/chu-de/${c.slug}`} tu={duongNay}>{c.name}</NutLink>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        )}

                        <nav aria-label={t('nguPhap.chuyenBai')} className="mt-7 flex justify-between gap-3 border-t border-line pt-4">
                            {bai.prev ? (
                                <NutLink to={kemVe(`/ngu-phap/${bai.prev.slug}`, ve)}>
                                    <ArrowLeft size={18} aria-hidden="true" />
                                    {t('nguPhap.baiTruoc')}
                                </NutLink>
                            ) : (
                                <span />
                            )}
                            {bai.next && (
                                <NutLink to={kemVe(`/ngu-phap/${bai.next.slug}`, ve)}>
                                    {t('nguPhap.baiSau')}
                                    <ArrowRight size={18} aria-hidden="true" />
                                </NutLink>
                            )}
                        </nav>
                    </>
                )}
            </div>
        </Sheet>
    );
}

/** Việc chính sau khi đọc bài: khối tối cuối bài, một bộ thì một nút, nhiều bộ thì mỗi bộ một dòng. Bài chưa có bộ (trừ bài tra cứu) thì một dòng báo. */
function LuyenBai({ bai }: { bai: BaiApi }) {
    const duongNay = useDuongNay();
    const den = (s: { slug: string }) => `/bai-tap/lam${truyVan({ bo: s.slug, n: 20, ve: duongNay })}`;
    if (bai.sets.length === 0) {
        return bai.role !== undefined && bai.role !== 'reference' ? <p className="mt-9 rounded-[12px] bg-sunken px-4 py-3 text-ink-2">{t('nguPhap.chuaCoLuyen')}</p> : null;
    }
    const mot = bai.sets.length === 1 ? bai.sets[0] : null;
    return (
        <section aria-labelledby="luyen-bai" className="mt-9 rounded-lg bg-box p-4.5 text-on-box md:px-6 md:py-5">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                <h2 id="luyen-bai" className="text-title font-bold">
                    {mot ? t('nguPhap.luyenNCau', { n: mot.count }) : t('nguPhap.luyenBaiNay')}
                </h2>
                {mot && (
                    <Link to={den(mot)} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-nhan px-5 font-bold text-on-nhan hover:bg-nhan-strong max-sm:w-full">
                        {t('nguPhap.lamBaiTap')}
                        <ArrowRight size={20} aria-hidden="true" />
                    </Link>
                )}
            </div>
            {!mot && (
                <ul className="mt-3 space-y-2">
                    {bai.sets.map((s) => (
                        <li key={s.slug}>
                            <Link to={den(s)} className="flex min-h-12 items-center justify-between gap-3 rounded-md bg-nhan px-4 py-2 font-bold text-on-nhan hover:bg-nhan-strong">
                                <span className="min-w-0 break-words">{t('nguPhap.boCau', { ten: s.title, n: so(s.count) })}</span>
                                <ArrowRight size={20} aria-hidden="true" className="shrink-0" />
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

/** Đang tải: đúng hình của đầu bài, một tiêu đề, một bảng, một ô ghi chú. */
function XuongBai() {
    return (
        <KhungXuong className="mt-2">
            <Xuong className="h-8 w-2/3" />
            <Xuong className="mt-3 h-6 w-40" />
            <div className="mt-5 flex gap-1.5">
                <Xuong className="h-11 w-32" />
                <Xuong className="h-11 w-36" />
            </div>
            <Xuong className="mt-8 h-8 w-1/2" />
            <Xuong className="mt-4 h-52 rounded-[12px]" />
            <Xuong className="mt-4 h-20 rounded-[12px]" />
        </KhungXuong>
    );
}

/** Nút Đánh dấu đã đọc ở cuối bài (key theo slug: sang bài khác là nút mới): đổi ngay, lưu ở máy chủ; lưu hỏng thì trả về trạng thái cũ và báo. */
function NutDaDoc({ slug, read }: { slug: string; read: boolean }) {
    const [doc, setDoc] = useState(read);
    const [dangLuu, setDangLuu] = useState(false);
    const [loi, setLoi] = useState(false);

    const doi = async () => {
        const moi = !doc;
        setDoc(moi);
        setLoi(false);
        setDangLuu(true);
        try {
            const r = await danhDauDaDoc(slug, moi);
            // Mất mạng ('cho'): giữ trạng thái vừa bấm, hàng ghi sau gửi khi có mạng
            if (r !== 'cho') setDoc(r.data.read);
        } catch {
            setDoc(!moi);
            setLoi(true);
        } finally {
            setDangLuu(false);
        }
    };

    return (
        <div>
            <button
                type="button"
                aria-pressed={doc}
                disabled={dangLuu}
                onClick={() => void doi()}
                className="inline-flex min-h-12 items-center gap-2 rounded-md border border-line-strong px-5 font-semibold transition-colors duration-200 hover:bg-sunken disabled:opacity-60"
            >
                {doc && <Check size={18} aria-hidden="true" />}
                {doc ? t('nguPhap.boDanhDau') : t('nguPhap.danhDauDaDoc')}
            </button>
            {loi && (
                <p role="alert" className="mt-2 text-label font-semibold text-danger">
                    {t('nguPhap.luuDocLoi')}
                </p>
            )}
        </div>
    );
}

/** Dòng báo bản dịch máy của bài (kèm nút xem bản gốc hay xem lại bản dịch) và dòng báo phần còn chỉ có tiếng Việt. */
function BanDichCuaBai({ translation, xemGoc, doi }: { translation: { machine: number; missing: number } | null; xemGoc: boolean; doi: () => void }) {
    const coMay = xemGoc || (translation?.machine ?? 0) > 0;
    const thieu = !xemGoc && (translation?.missing ?? 0) > 0;
    if (!coMay && !thieu) return null;
    return (
        <div className="mt-3">
            {coMay && (
                <p className="flex flex-wrap items-center gap-x-2 text-label text-ink-2">
                    <span>{t(xemGoc ? 'nguPhap.dangXemBanGoc' : 'chung.dichMay')}</span>
                    <button
                        type="button"
                        onClick={doi}
                        className="inline-flex min-h-11 items-center rounded-md px-2 font-semibold text-ink underline decoration-ink-3 underline-offset-4 transition-colors duration-200 hover:bg-sunken"
                    >
                        {t(xemGoc ? 'nguPhap.xemBanDich' : 'nguPhap.xemBanGoc')}
                    </button>
                </p>
            )}
            {thieu && <DongChiCoTiengViet />}
        </div>
    );
}
